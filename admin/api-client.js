(function(){
'use strict';
const cfg=window.AKNOVA_CONFIG||{};
const base=(cfg.apiBase||'').replace(/\/$/,'');
async function call(path,options={}){
 if(!base) throw new Error('Cloudflare API is not configured yet. Follow admin/README.md setup.');
 const res=await fetch(base+path,{...options,credentials:'include',headers:{'content-type':'application/json',...(options.headers||{})}});
 const data=await res.json().catch(()=>({}));
 if(!res.ok) throw new Error(data.error||'API request failed ('+res.status+')');
 return data;
}
window.AKNOVA_API={call};
window.supabase={createClient:function(){
 return {
  auth:{
   getSession:async()=>{try{const u=await call('/api/me');return {data:{session:{user:u}},error:null}}catch(e){return {data:{session:null},error:e}}},
   signOut:async()=>{window.location.href=(cfg.accessLogoutUrl||base+'/cdn-cgi/access/logout');return {error:null}}
  },
  from:function(table){
   let sort='created_at';
   const q={select:function(){return q},order:function(col){sort=col;return q},limit:async function(){try{return {data:await call('/api/'+table),error:null}}catch(error){return {data:null,error}}},insert:async function(row){try{return {data:await call('/api/'+table,{method:'POST',body:JSON.stringify(row)}),error:null}}catch(error){return {data:null,error}}}};
   return q;
  }
 };
}};
})();