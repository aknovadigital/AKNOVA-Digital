import { createRemoteJWKSet, jwtVerify } from "jose";

const TABLES = {
  clients: ["id","name","company","email","phone","address","notes","created_at"],
  projects: ["id","client_id","name","description","status","start_date","due_date","completed_date","quoted_amount","domain_cost","hosting_cost","other_cost","created_at"],
  payments: ["id","project_id","client_id","amount","payment_method","payment_date","transaction_reference","notes","receipt_number","created_at"],
  expenses: ["id","project_id","title","category","amount","expense_date","notes","created_at"],
  invoices: ["id","invoice_number","client_id","project_id","issue_date","due_date","description","subtotal","discount","total","status","notes","created_at"]
};
const ALLOWED = {
  clients: ["name","company","email","phone","address","notes"],
  projects: ["client_id","name","description","status","start_date","due_date","completed_date","quoted_amount","domain_cost","hosting_cost","other_cost"],
  payments: ["project_id","client_id","amount","payment_method","payment_date","transaction_reference","notes"],
  expenses: ["project_id","title","category","amount","expense_date","notes"],
  invoices: ["invoice_number","client_id","project_id","issue_date","due_date","description","subtotal","discount","total","status","notes"]
};
let jwks;
function json(data,status=200,origin="*") {
  return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":origin,"access-control-allow-credentials":"true","vary":"Origin","cache-control":"no-store"}});
}
async function identity(request,env) {
  const token=request.headers.get("cf-access-jwt-assertion");
  if(!token) throw new Error("Access authentication required");
  if(!jwks) jwks=createRemoteJWKSet(new URL(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
  const {payload}=await jwtVerify(token,jwks,{audience:env.ACCESS_AUD});
  const email=String(payload.email||"").toLowerCase();
  if(!email || email!==String(env.OWNER_EMAIL||"").toLowerCase()) throw new Error("This account is not authorised.");
  return {email,name:String(payload.name||"AKNOVA Owner")};
}
function corsOrigin(request,env) {
  const origin=request.headers.get("origin")||"";
  const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
  return allowed.includes(origin)?origin:"null";
}
export default {
 async fetch(request,env) {
  const origin=corsOrigin(request,env);
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":origin,"access-control-allow-credentials":"true","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"Content-Type","access-control-max-age":"86400","vary":"Origin"}});
  const url=new URL(request.url);
  if(url.pathname==="/" && request.method==="GET") return json({service:"AKNOVA Business API",status:"ready"},200,origin);\n  if(!url.pathname.startsWith("/api/")) return json({error:"Not found"},404,origin);
  try {
   const owner=await identity(request,env);
   if(url.pathname==="/api/me" && request.method==="GET") return json({email:owner.email,name:owner.name},200,origin);
   const table=url.pathname.slice(5);
   if(!TABLES[table]) return json({error:"Unknown resource"},404,origin);
   if(request.method==="GET") {
    const order=({clients:"created_at",projects:"created_at",payments:"payment_date",invoices:"issue_date",expenses:"expense_date"})[table];
    const {results}=await env.DB.prepare(`SELECT * FROM ${table} ORDER BY ${order} DESC LIMIT 500`).all();
    return json(results,200,origin);
   }
   if(request.method==="POST") {
    const body=await request.json();
    const keys=Object.keys(body).filter(k=>ALLOWED[table].includes(k));
    if(!keys.length) return json({error:"No valid fields supplied"},400,origin);
    if(table==="payments") {
      if(!(Number(body.amount)>0) || !["cash","upi","bank"].includes(body.payment_method)) return json({error:"Enter a positive amount and valid payment method."},400,origin);
      body.receipt_number=`AKN-R-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
      keys.push("receipt_number");
    }
    if(table==="invoices") {
      if(!body.invoice_number || !body.description) return json({error:"Invoice number and service description are required."},400,origin);
      body.total=Math.max(0,Number(body.subtotal||0)-Number(body.discount||0));
    }
    const id=crypto.randomUUID();
    const fields=["id",...keys];
    const values=[id,...keys.map(k=>body[k]??null)];
    const sql=`INSERT INTO ${table} (${fields.join(",")}) VALUES (${fields.map(()=>"?").join(",")})`;
    await env.DB.prepare(sql).bind(...values).run();
    const row=await env.DB.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(id).first();
    return json(row,201,origin);
   }
   return json({error:"Method not allowed"},405,origin);
  } catch(e) {
   const status=e.code==="ERR_JWT_EXPIRED"||e.code==="ERR_JWS_INVALID"||e.message.includes("Access")||e.message.includes("authorised")?401:500;
   return json({error:status===401?e.message:"Request could not be completed"},status,origin);
  }
 }
};
