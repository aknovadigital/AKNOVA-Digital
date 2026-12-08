(function(){
'use strict';
const cfg=window.AKNOVA_CONFIG||{};
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n||0));
const date=s=>s?new Date(s+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}):'—';
let db=null,user=null,page='overview',cache={clients:[],projects:[],payments:[],invoices:[],expenses:[]};
function toast(s){const el=$('toast');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function err(e){console.error(e);toast(e.message||'Something went wrong')}
async function init(){
 if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||!window.supabase){$('loginError').textContent='Setup required: add your AKNOVA Supabase URL and anon key in admin/config.js.';return}
 db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 const {data:{session}}=await db.auth.getSession();
 if(session)await enter(session.user);
 $('loginForm').addEventListener('submit',login);
 $('logoutBtn').addEventListener('click',logout);
 $('sideNav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)showPage(b.dataset.page)});
 $('pageContent').addEventListener('click',handleAction);
}
async function login(e){e.preventDefault();$('loginError').textContent='';const {data,error}=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});if(error){$('loginError').textContent=error.message;return}await enter(data.user)}
async function enter(u){
 const {data:profile,error}=await db.from('profiles').select('id,display_name,role').eq('id',u.id).maybeSingle();
 if(error||!profile||profile.role!=='owner'){await db.auth.signOut();$('loginError').textContent='This account is not authorised for the AKNOVA owner dashboard.';return}
 user=u;$('ownerEmail').textContent=u.email||'Owner';$('loginScreen').classList.add('hidden');$('app').classList.remove('hidden');await loadAll();showPage('overview');
}
async function logout(){await db.auth.signOut();user=null;$('app').classList.add('hidden');$('loginScreen').classList.remove('hidden')}
async function loadAll(){
 for(const t of ['clients','projects','payments','invoices','expenses']){
  const {data,error}=await db.from(t).select('*').order(t==='clients'||t==='projects'?'created_at':t==='payments'?'payment_date':t==='invoices'?'issue_date':'expense_date',{ascending:false}).limit(500);
  if(error){err(error);return}cache[t]=data||[];
 }
}
function pageHead(title,sub,action=''){return '<div class="welcome"><div><h2>'+title+'</h2><div class="muted" style="font-size:12px;margin-top:6px">'+sub+'</div></div>'+action+'</div>'}
function stat(label,value,note){return '<div class="stat"><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div><div class="stat-note">'+note+'</div></div>'}
function projectName(id){return cache.projects.find(x=>x.id===id)?.name||'—'}
function clientName(id){return cache.clients.find(x=>x.id===id)?.name||'—'}
function statusBadge(s){const cls=['completed','paid'].includes(s)?'green':['on_hold','partially_paid','lead'].includes(s)?'amber':'';return '<span class="badge '+cls+'">'+esc((s||'').replaceAll('_',' '))+'</span>'}
function table(headers,rows){return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'" class="empty">No records yet. Add your first record to get started.</td></tr>')+'</tbody></table></div>'}
function showPage(p){
 page=p;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===p));
 const titles={overview:'Overview',projects:'Projects',clients:'Clients',invoices:'Invoices',payments:'Payments & receipts',expenses:'Expenses',reports:'Reports'};
 $('pageTitle').textContent=titles[p]||'Overview';render();
}
function render(){
 const total=cache.projects.reduce((a,x)=>a+Number(x.quoted_amount||0),0),received=cache.payments.reduce((a,x)=>a+Number(x.amount||0),0),pending=Math.max(0,total-received),expenses=cache.expenses.reduce((a,x)=>a+Number(x.amount||0),0);
 let html='';
 if(page==='overview'){
  html=pageHead('Good to see you, AKNOVA.','Here is your business at a glance.','<button class="action-btn" data-action="add-project">＋ Add project</button>');
  html+='<div class="stats">'+stat('PROJECT VALUE',money(total),'Total quoted project value')+stat('PAYMENTS RECEIVED',money(received),'Recorded client collections')+stat('OUTSTANDING',money(pending),'Quoted value less recorded payments')+stat('RECORDED EXPENSES',money(expenses),'Project and business expenses')+'</div>';
  html+='<div class="panel"><div class="panel-head"><h3>Recent projects</h3><button class="light-btn" data-page-jump="projects">View all →</button></div>'+table(['Project','Client','Status','Project value'],cache.projects.slice(0,6).map(x=>'<tr><td><b>'+esc(x.name)+'</b></td><td>'+esc(clientName(x.client_id))+'</td><td>'+statusBadge(x.status)+'</td><td>'+money(x.quoted_amount)+'</td></tr>'))+'</div>';
  html+='<div class="panel"><div class="panel-head"><h3>Recent payments</h3><button class="light-btn" data-page-jump="payments">View all →</button></div>'+table(['Receipt','Project','Method','Date','Amount'],cache.payments.slice(0,5).map(x=>'<tr><td>'+esc(x.receipt_number)+'</td><td>'+esc(projectName(x.project_id))+'</td><td>'+esc(x.payment_method.toUpperCase())+'</td><td>'+date(x.payment_date)+'</td><td><b>'+money(x.amount)+'</b></td></tr>'))+'</div>';
 }else if(page==='projects'){
  html=pageHead('Projects','Track client work, quotations, costs and delivery.','<button class="action-btn" data-action="add-project">＋ Add project</button>');
  html+=table(['Project','Client','Status','Start date','Quoted amount','Received','Balance'],cache.projects.map(x=>{const paid=cache.payments.filter(p=>p.project_id===x.id).reduce((a,p)=>a+Number(p.amount),0);return '<tr><td><b>'+esc(x.name)+'</b></td><td>'+esc(clientName(x.client_id))+'</td><td>'+statusBadge(x.status)+'</td><td>'+date(x.start_date)+'</td><td>'+money(x.quoted_amount)+'</td><td>'+money(paid)+'</td><td>'+money(Math.max(0,Number(x.quoted_amount)-paid))+'</td></tr>'}));
 }else if(page==='clients'){
  html=pageHead('Clients','Keep client contact details and their project history together.','<button class="action-btn" data-action="add-client">＋ Add client</button>');
  html+=table(['Client','Company','Email','Phone','Projects'],cache.clients.map(x=>'<tr><td><b>'+esc(x.name)+'</b></td><td>'+esc(x.company||'—')+'</td><td>'+esc(x.email||'—')+'</td><td>'+esc(x.phone||'—')+'</td><td>'+cache.projects.filter(p=>p.client_id===x.id).length+'</td></tr>'));
 }else if(page==='payments'){
  html=pageHead('Payments & receipts','Record cash, UPI and bank payments. Every payment gets a receipt number.','<button class="action-btn" data-action="add-payment">＋ Record payment</button>');
  html+=table(['Receipt','Client','Project','Method','Date','Reference','Amount','Receipt'],cache.payments.map(x=>'<tr><td>'+esc(x.receipt_number)+'</td><td>'+esc(clientName(x.client_id))+'</td><td>'+esc(projectName(x.project_id))+'</td><td>'+esc(x.payment_method.toUpperCase())+'</td><td>'+date(x.payment_date)+'</td><td>'+esc(x.transaction_reference||'—')+'</td><td><b>'+money(x.amount)+'</b></td><td><button class="light-btn" data-action="receipt" data-id="'+x.id+'">Print</button></td></tr>'));
 }else if(page==='invoices'){
  html=pageHead('Invoices','Create and print professional non-GST invoices.','<button class="action-btn" data-action="add-invoice">＋ Create invoice</button>');
  html+=table(['Invoice no.','Client','Project','Issue date','Due date','Total','Status','Document'],cache.invoices.map(x=>'<tr><td><b>'+esc(x.invoice_number)+'</b></td><td>'+esc(clientName(x.client_id))+'</td><td>'+esc(projectName(x.project_id))+'</td><td>'+date(x.issue_date)+'</td><td>'+date(x.due_date)+'</td><td>'+money(x.total)+'</td><td>'+statusBadge(x.status)+'</td><td><button class="light-btn" data-action="invoice" data-id="'+x.id+'">Print</button></td></tr>'));
 }else if(page==='expenses'){
  html=pageHead('Expenses','Record domain, hosting, software and other business costs.','<button class="action-btn" data-action="add-expense">＋ Add expense</button>');
  html+=table(['Expense','Category','Project','Date','Amount'],cache.expenses.map(x=>'<tr><td><b>'+esc(x.title)+'</b></td><td>'+esc(x.category)+'</td><td>'+esc(projectName(x.project_id))+'</td><td>'+date(x.expense_date)+'</td><td>'+money(x.amount)+'</td></tr>'));
 }else if(page==='reports'){
  const byMethod=['cash','upi','bank'].map(m=>'<div class="report-row"><span>'+m.toUpperCase()+'</span><b>'+money(cache.payments.filter(x=>x.payment_method===m).reduce((a,x)=>a+Number(x.amount),0))+'</b></div>').join('');
  html=pageHead('Business reports','A quick view of your project finances and collections.');
  html+='<div class="report-grid"><div class="panel"><h3>Collections by payment method</h3>'+byMethod+'</div><div class="panel"><h3>Business summary</h3><div class="report-row"><span>Project value</span><b>'+money(total)+'</b></div><div class="report-row"><span>Received</span><b>'+money(received)+'</b></div><div class="report-row"><span>Outstanding</span><b>'+money(pending)+'</b></div><div class="report-row"><span>Expenses</span><b>'+money(expenses)+'</b></div><div class="report-row"><span>Net after recorded expenses</span><b>'+money(received-expenses)+'</b></div></div></div>';
 }
 $('pageContent').innerHTML=html;
}
function options(items,label){return '<option value="">Select '+label+'</option>'+items.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('')}
function openModal(title,fields,submitLabel,callback){
 $('modalRoot').innerHTML='<div class="modal-backdrop"><div class="modal"><div class="modal-head"><h2>'+title+'</h2><button class="close-btn" data-action="close-modal">×</button></div><form id="recordForm" class="modal-form">'+fields+'<div class="modal-actions full"><button type="button" class="light-btn" data-action="close-modal">Cancel</button><button class="action-btn" type="submit">'+submitLabel+'</button></div></form></div></div>';
 $('recordForm').addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());try{await callback(data);$('modalRoot').innerHTML='';await loadAll();render();toast('Saved successfully')}catch(ex){err(ex)}});
}
function field(label,name,type='text',required=false,full=false,extra=''){return '<label class="'+(full?'full':'')+'">'+label+'<input name="'+name+'" type="'+type+'" '+(required?'required':'')+' '+extra+'></label>'}
function selectField(label,name,opts,full=false){return '<label class="'+(full?'full':'')+'">'+label+'<select name="'+name+'">'+opts+'</select></label>'}
function addClient(){openModal('Add client',field('Client name','name','text',true)+field('Company','company')+field('Email','email','email')+field('Phone','phone')+field('Address','address','text',false,true)+field('Notes','notes','text',false,true),'Save client',async d=>{const {error}=await db.from('clients').insert(d);if(error)throw error})}
function addProject(){openModal('Add project',field('Project name','name','text',true,true)+selectField('Client','client_id',options(cache.clients,'client'))+selectField('Status','status','<option value="lead">Lead</option><option value="in_progress" selected>In progress</option><option value="on_hold">On hold</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>')+field('Start date','start_date','date')+field('Due date','due_date','date')+field('Quoted amount (₹)','quoted_amount','number',true,false,'min="0" step="0.01"')+field('Domain cost (₹)','domain_cost','number',false,false,'min="0" step="0.01"')+field('Hosting cost (₹)','hosting_cost','number',false,false,'min="0" step="0.01"')+field('Other cost (₹)','other_cost','number',false,false,'min="0" step="0.01"')+field('Description','description','text',false,true),'Save project',async d=>{['quoted_amount','domain_cost','hosting_cost','other_cost'].forEach(k=>d[k]=Number(d[k]||0));if(!d.client_id)d.client_id=null;const {error}=await db.from('projects').insert(d);if(error)throw error})}
function addPayment(){openModal('Record payment',selectField('Project','project_id',options(cache.projects,'project'))+field('Amount received (₹)','amount','number',true)+selectField('Payment method','payment_method','<option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank transfer</option>')+field('Payment date','payment_date','date',true,false,'value="'+new Date().toISOString().slice(0,10)+'"')+field('Transaction / UTR reference','transaction_reference')+field('Notes','notes','text',false,true),'Save payment & create receipt',async d=>{const p=cache.projects.find(x=>x.id===d.project_id);d.client_id=p?.client_id||null;d.amount=Number(d.amount);const {error}=await db.from('payments').insert(d);if(error)throw error})}
function addExpense(){openModal('Add expense',field('Expense title','title','text',true)+field('Category','category')+selectField('Project (optional)','project_id','<option value="">Business / general</option>'+options(cache.projects,'project'))+field('Amount (₹)','amount','number',true,false,'min="0" step="0.01"')+field('Expense date','expense_date','date',true,false,'value="'+new Date().toISOString().slice(0,10)+'"')+field('Notes','notes','text',false,true),'Save expense',async d=>{d.amount=Number(d.amount);if(!d.project_id)d.project_id=null;const {error}=await db.from('expenses').insert(d);if(error)throw error})}
function addInvoice(){const n='AKN-'+new Date().getFullYear()+'-'+String(cache.invoices.length+1).padStart(3,'0');openModal('Create invoice',field('Invoice number','invoice_number','text',true,false,'value="'+n+'"')+selectField('Client','client_id',options(cache.clients,'client'))+selectField('Project','project_id','<option value="">Not linked to a project</option>'+options(cache.projects,'project'))+field('Issue date','issue_date','date',true,false,'value="'+new Date().toISOString().slice(0,10)+'"')+field('Due date','due_date','date')+field('Description of services','description','text',true,true)+field('Subtotal (₹)','subtotal','number',true,false,'min="0" step="0.01"')+field('Discount (₹)','discount','number',false,false,'min="0" step="0.01" value="0"')+field('Notes','notes','text',false,true),'Save invoice',async d=>{d.subtotal=Number(d.subtotal);d.discount=Number(d.discount||0);d.total=Math.max(0,d.subtotal-d.discount);if(!d.client_id)d.client_id=null;if(!d.project_id)d.project_id=null;const {error}=await db.from('invoices').insert(d);if(error)throw error})}
function handleAction(e){
 const b=e.target.closest('[data-action],[data-page-jump]');if(!b)return;
 if(b.dataset.pageJump){showPage(b.dataset.pageJump);return}
 const a=b.dataset.action;
 if(a==='close-modal')$('modalRoot').innerHTML='';
 if(a==='add-client')addClient();if(a==='add-project')addProject();if(a==='add-payment')addPayment();if(a==='add-expense')addExpense();if(a==='add-invoice')addInvoice();
 if(a==='receipt'){const x=cache.payments.find(x=>x.id===b.dataset.id);if(x)printDoc('PAYMENT RECEIPT',x.receipt_number,x, true)}
 if(a==='invoice'){const x=cache.invoices.find(x=>x.id===b.dataset.id);if(x)printDoc('TAX INVOICE / INVOICE',x.invoice_number,x,false)}
}
function printDoc(title,no,x,isReceipt){
 const client=cache.clients.find(c=>c.id===x.client_id),project=cache.projects.find(p=>p.id===x.project_id);
 const amount=isReceipt?x.amount:x.total;
 const detail=isReceipt?'<tr><td>Payment mode</td><td>'+esc(x.payment_method.toUpperCase())+'</td></tr><tr><td>Transaction reference</td><td>'+esc(x.transaction_reference||'—')+'</td></tr>':'<tr><td>Service description</td><td>'+esc(x.description)+'</td></tr><tr><td>Subtotal</td><td>'+money(x.subtotal)+'</td></tr><tr><td>Discount</td><td>'+money(x.discount)+'</td></tr>';
 const w=window.open('','_blank');if(!w){toast('Allow pop-ups to print documents');return}
 w.document.write('<!doctype html><html><head><title>'+esc(no)+'</title><style>body{font:14px Arial;color:#17243a;margin:45px}header{display:flex;justify-content:space-between;border-bottom:3px solid #e4b44e;padding-bottom:18px}h1{font-size:24px;margin:0}small{color:#687588}.meta{margin:30px 0;line-height:1.8}table{width:100%;border-collapse:collapse;margin:25px 0}td{padding:13px;border-bottom:1px solid #ddd}td:last-child{text-align:right}.total{font-size:22px;font-weight:bold;text-align:right;margin-top:30px}.note{margin-top:70px;border-top:1px solid #ddd;padding-top:15px;color:#667}</style></head><body><header><div><h1>AKNOVA DIGITAL</h1><small>Surat, Gujarat, India · aknova.digital@gmail.com</small></div><div style="text-align:right"><b>'+title+'</b><br>'+esc(no)+'</div></header><div class="meta"><b>Bill to / Received from:</b><br>'+esc(client?.name||'Client')+(client?.company?'<br>'+esc(client.company):'')+'<br>'+esc(client?.email||'')+'<br><br><b>Project:</b> '+esc(project?.name||'—')+'<br><b>Date:</b> '+date(isReceipt?x.payment_date:x.issue_date)+'</div><table>'+detail+'</table><div class="total">'+(isReceipt?'Amount received: ':'Total: ')+money(amount)+'</div><p>'+ (isReceipt?'Payment received with thanks.':'This is a non-GST invoice. GST has not been charged.')+'</p><div class="note">Thank you for choosing AKNOVA Digital.</div><script>window.onload=()=>window.print()<\/script></body></html>');w.document.close();
}
init();
})();