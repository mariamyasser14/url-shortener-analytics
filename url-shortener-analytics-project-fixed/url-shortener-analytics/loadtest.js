import http from "k6/http";
import { check, sleep } from "k6";

// Run with:
// k6 run -e API_URL=https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com \
//   -e SHORT_CODE=YOUR_CODE loadtest.js
export const options = {
  vus: 5,
  duration: "30s",
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<2000"]
  }
};

export default function () {
  const api = __ENV.API_URL;
  const code = __ENV.SHORT_CODE;
  if (!api || !code) throw new Error("Set API_URL and SHORT_CODE environment variables.");
  const res = http.get(`${api}/r/${code}`, { redirects: 0 });
  check(res, {
    "short URL redirects or returns not found": (r) => r.status === 302 || r.status === 404
  });
  sleep(1);
}
