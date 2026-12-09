(() => {
  const cfg = window.APP_CONFIG || {};
  let token = sessionStorage.getItem("idToken");
  let mode = "login";
  const $ = (id) => document.getElementById(id);
  const authPanel = $("authPanel"), appPanel = $("appPanel");
  const api = async (path, options = {}) => {
    const headers = { "content-type": "application/json", ...(options.headers || {}) };
    if (token) headers.Authorization = token;
    const res = await fetch(cfg.apiUrl + path, { ...options, headers });
    if (res.status === 401) { logout(); throw new Error("Your session expired. Please sign in again."); }
    const data = res.status === 302 ? null : await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
    return data;
  };
  function message(id, text, success=false) { const el=$(id); el.textContent=text; el.className="message"+(success?" success":""); }
  function logout() { token=null; sessionStorage.removeItem("idToken"); authPanel.hidden=false; appPanel.hidden=true; $("userArea").innerHTML=""; }
  function setMode(next) { mode=next; $("loginTab").classList.toggle("active",mode==="login"); $("signupTab").classList.toggle("active",mode==="signup"); $("authSubmit").textContent=mode==="login"?"Sign in":"Create account"; $("password").autocomplete=mode==="login"?"current-password":"new-password"; message("authMessage",""); }
  $("loginTab").onclick=()=>setMode("login"); $("signupTab").onclick=()=>setMode("signup");
  $("authForm").onsubmit=async(e)=>{e.preventDefault();message("authMessage","Working...");try{
    const email=$("email").value.trim(), password=$("password").value;
    const target=`https://cognito-idp.${cfg.region}.amazonaws.com/`;
    const call=async(targetAction,body)=>{const r=await fetch(target,{method:"POST",headers:{"content-type":"application/x-amz-json-1.1","x-amz-target":`AWSCognitoIdentityProviderService.${targetAction}`},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.message||"Authentication failed");return d;};
    if(mode==="signup"){await call("SignUp",{ClientId:cfg.clientId,Username:email,Password:password,UserAttributes:[{Name:"email",Value:email}]});message("authMessage","Account created. Check your email for a verification code. Use the AWS Cognito console to confirm the user, then sign in.",true);return;}
    const d=await call("InitiateAuth",{AuthFlow:"USER_PASSWORD_AUTH",ClientId:cfg.clientId,AuthParameters:{USERNAME:email,PASSWORD:password}});
    if(d.ChallengeName){throw new Error("Additional sign-in challenge required. Contact your project administrator.");}
    token=d.AuthenticationResult.IdToken;sessionStorage.setItem("idToken",token);await showApp();
  }catch(err){message("authMessage",err.message);}};
  async function showApp(){authPanel.hidden=true;appPanel.hidden=false;$("userArea").innerHTML='<button class="secondary" id="logoutButton">Sign out</button>';$("logoutButton").onclick=logout;await refresh();}
  async function refresh(){try{const [overview,links]=await Promise.all([api("/analytics/overview"),api("/urls")]);$("totalUrls").textContent=overview.totalUrls;$("totalClicks").textContent=overview.totalClicks;$("topClicks").textContent=overview.topLinks?.[0]?.clicks||0;renderLinks(links.items||[]);}catch(e){message("shortenMessage",e.message);}}
  function renderLinks(items){const body=$("linksBody");body.innerHTML="";if(!items.length){body.innerHTML='<tr><td colspan="5">No links yet. Create your first short link above.</td></tr>';return;}
    for(const item of items){const tr=document.createElement("tr");const short=`${cfg.apiUrl}/r/${item.code}`;tr.innerHTML=`<td title="${escapeHtml(item.originalUrl)}">${escapeHtml(item.originalUrl)}</td><td><a href="${short}" target="_blank" rel="noopener">${short}</a></td><td>${item.clicks||0}</td><td>${new Date(item.createdAt).toLocaleDateString()}</td><td><button class="smallbtn" data-analytics="${item.linkId}">Analytics</button><button class="smallbtn" data-copy="${short}">Copy</button><button class="smallbtn danger" data-delete="${item.linkId}">Delete</button></td>`;body.appendChild(tr);}
    body.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.copy));
    body.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this short link?")){try{await api("/urls/"+b.dataset.delete,{method:"DELETE"});await refresh();}catch(e){alert(e.message);}}});
    body.querySelectorAll("[data-analytics]").forEach(b=>b.onclick=()=>showAnalytics(b.dataset.analytics));
  }
  async function showAnalytics(id){try{const d=await api("/analytics/"+id);const days=Object.entries(d.byDay||{}).sort((a,b)=>a[0].localeCompare(b[0]));const countries=Object.entries(d.byCountry||{}).sort((a,b)=>b[1]-a[1]);$("analyticsDetail").innerHTML=`<strong>${d.totalClicks} total clicks</strong><p>Daily clicks: ${days.map(([k,v])=>`${k}: ${v}`).join(" · ")||"No clicks yet"}</p><p>Countries: ${countries.map(([k,v])=>`${escapeHtml(k)} (${v})`).join(", ")||"Not available yet"}</p><p>Recent click events: ${(d.recentClicks||[]).length}</p>`;}catch(e){$("analyticsDetail").textContent=e.message;}}
  function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  $("shortenForm").onsubmit=async(e)=>{e.preventDefault();message("shortenMessage","Creating...");try{const d=await api("/urls",{method:"POST",body:JSON.stringify({originalUrl:$("longUrl").value.trim()})});message("shortenMessage",`Created: ${d.shortUrl}`,true);$("longUrl").value="";await refresh();}catch(err){message("shortenMessage",err.message);}};
  $("refreshButton").onclick=refresh;
  if(token){showApp().catch(logout);}
})();
