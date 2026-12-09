const crypto = require("crypto");
const {
  DynamoDBClient
} = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand,
  DeleteCommand, UpdateCommand
} = require("@aws-sdk/lib-dynamodb");

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const LINKS = process.env.LINKS_TABLE;
const CLICKS = process.env.CLICKS_TABLE;
const RATE = process.env.RATE_TABLE;
const LIMIT = Number(process.env.RATE_LIMIT_PER_MINUTE || 30);

const response = (statusCode, body, extra = {}) => ({
  statusCode,
  headers: { "content-type": "application/json", "access-control-allow-origin": "*", ...extra },
  body: JSON.stringify(body)
});
const userSub = (event) => event.requestContext?.authorizer?.jwt?.claims?.sub;
const emailOf = (event) => event.requestContext?.authorizer?.jwt?.claims?.email || "";
const path = (event) => event.rawPath || event.path || "";
const jsonBody = (event) => {
  try { return JSON.parse(event.body || "{}"); } catch { return null; }
};
const validHttpUrl = (value) => {
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol) && Boolean(u.hostname);
  } catch { return false; }
};

async function rateLimit(key) {
  const now = new Date();
  const minute = now.toISOString().slice(0, 16);
  const bucketKey = `${key}#${minute}`;
  const expiresAt = Math.floor(now.getTime() / 1000) + 120;
  const result = await ddb.send(new UpdateCommand({
    TableName: RATE, Key: { bucketKey },
    UpdateExpression: "SET expiresAt = :ttl ADD requestCount :inc",
    ExpressionAttributeValues: { ":inc": 1, ":ttl": expiresAt },
    ReturnValues: "UPDATED_NEW"
  }));
  return Number(result.Attributes.requestCount) <= LIMIT;
}

async function createUrl(event) {
  const sub = userSub(event);
  if (!sub) return response(401, { message: "Please sign in." });
  if (!(await rateLimit(`user#${sub}`))) return response(429, { message: "Rate limit exceeded. Try again in a minute." });
  const body = jsonBody(event);
  if (!body || !validHttpUrl(body.originalUrl)) return response(400, { message: "Enter a valid http or https URL." });
  const linkId = crypto.randomBytes(5).toString("hex");
  const code = crypto.randomBytes(4).toString("base64url").slice(0, 7);
  const createdAt = new Date().toISOString();
  await ddb.send(new PutCommand({
    TableName: LINKS,
    Item: { linkId, code, originalUrl: body.originalUrl, ownerSub: sub, ownerEmail: emailOf(event), createdAt, clicks: 0 },
    ConditionExpression: "attribute_not_exists(linkId)"
  }));
  const domain = event.headers?.host || "";
  const proto = event.headers?.["x-forwarded-proto"] || "https";
  const apiBase = `${proto}://${domain}`;
  return response(201, { linkId, code, originalUrl: body.originalUrl, shortUrl: `${apiBase}/r/${code}`, createdAt, clicks: 0 });
}

async function listUrls(event) {
  const sub = userSub(event);
  if (!sub) return response(401, { message: "Please sign in." });
  const result = await ddb.send(new QueryCommand({
    TableName: LINKS, IndexName: "OwnerCreatedIndex",
    KeyConditionExpression: "ownerSub = :owner",
    ExpressionAttributeValues: { ":owner": sub },
    ScanIndexForward: false
  }));
  return response(200, { items: result.Items || [] });
}

async function deleteUrl(event) {
  const sub = userSub(event);
  const id = event.pathParameters?.id;
  if (!sub || !id) return response(400, { message: "Missing URL id or authentication." });
  const existing = await ddb.send(new GetCommand({ TableName: LINKS, Key: { linkId: id } }));
  if (!existing.Item || existing.Item.ownerSub !== sub) return response(404, { message: "URL not found." });
  await ddb.send(new DeleteCommand({ TableName: LINKS, Key: { linkId: id } }));
  return response(200, { message: "URL deleted." });
}

async function redirect(event) {
  const code = event.pathParameters?.code;
  if (!code) return { statusCode: 400, body: "Missing short code." };
  const ip = event.requestContext?.http?.sourceIp || "unknown";
  if (!(await rateLimit(`redirect#${ip}`))) return { statusCode: 429, headers: { "content-type": "text/plain" }, body: "Too many requests. Try again shortly." };
  const lookup = await ddb.send(new QueryCommand({
    TableName: LINKS,
    IndexName: "CodeIndex",
    KeyConditionExpression: "#c = :code",
    ExpressionAttributeNames: { "#c": "code" },
    ExpressionAttributeValues: { ":code": code },
    Limit: 1
  }));
  const item = lookup.Items?.[0];
  if (!item) return { statusCode: 404, headers: { "content-type": "text/plain" }, body: "Short URL not found." };
  const clickedAt = new Date().toISOString() + "#" + crypto.randomUUID();
  const ua = event.headers?.["user-agent"] || "";
  const referer = event.headers?.referer || event.headers?.Referer || "Direct";
  const country = event.headers?.["cloudfront-viewer-country"] || "Unknown";
  await Promise.all([
    ddb.send(new PutCommand({ TableName: CLICKS, Item: { linkId: item.linkId, clickedAt, referer: referer.slice(0, 300), userAgent: ua.slice(0, 300), country } })),
    ddb.send(new UpdateCommand({ TableName: LINKS, Key: { linkId: item.linkId }, UpdateExpression: "ADD clicks :one", ExpressionAttributeValues: { ":one": 1 } }))
  ]);
  return { statusCode: 302, headers: { Location: item.originalUrl, "cache-control": "no-store" }, body: "" };
}

async function analyticsLink(event) {
  const sub = userSub(event);
  const id = event.pathParameters?.id;
  const link = await ddb.send(new GetCommand({ TableName: LINKS, Key: { linkId: id } }));
  if (!sub || !link.Item || link.Item.ownerSub !== sub) return response(404, { message: "URL not found." });
  const clicks = await ddb.send(new QueryCommand({
    TableName: CLICKS, KeyConditionExpression: "linkId = :id",
    ExpressionAttributeValues: { ":id": id }, ScanIndexForward: false, Limit: 500
  }));
  const items = clicks.Items || [];
  const byDay = {};
  const byCountry = {};
  for (const c of items) {
    const day = c.clickedAt.slice(0, 10);
    byDay[day] = (byDay[day] || 0) + 1;
    byCountry[c.country || "Unknown"] = (byCountry[c.country || "Unknown"] || 0) + 1;
  }
  return response(200, { link: link.Item, totalClicks: link.Item.clicks || items.length, recentClicks: items, byDay, byCountry });
}

async function analyticsOverview(event) {
  const sub = userSub(event);
  if (!sub) return response(401, { message: "Please sign in." });
  const urls = await ddb.send(new QueryCommand({
    TableName: LINKS, IndexName: "OwnerCreatedIndex",
    KeyConditionExpression: "ownerSub = :owner",
    ExpressionAttributeValues: { ":owner": sub }
  }));
  const items = urls.Items || [];
  const totalClicks = items.reduce((sum, item) => sum + (item.clicks || 0), 0);
  return response(200, {
    totalUrls: items.length, totalClicks,
    topLinks: items.slice().sort((a,b) => (b.clicks || 0) - (a.clicks || 0)).slice(0,5),
    urls: items
  });
}

module.exports = { createUrl, listUrls, deleteUrl, redirect, analyticsLink, analyticsOverview };
