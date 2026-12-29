import {fresh,validateState,parseMoney,parseShare,plan,setPlan,appendEvent,stateTotals,money,reportCsv,reportJson,backupJson} from './model.mjs';
const $=id=>document.getElementById(id),key='milestoneledger.v1';
let current=fresh(),draft=[],stale=false,storageBroken=false,pendingImport=null,voidTarget=null;
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const uid=()=>crypto.randomUUID();
const status=(m,error=false)=>{$('status').textContent=m;$('status').classList.toggle('error',error)};
function read(){const raw=localStorage.getItem(key);return raw?validateState(JSON.parse(raw)):fresh()}
try{current=read()}catch(e){storageBroken=true;status('Saved ledger could not be read. No data will be overwritten. Export raw recovery before starting a new app.',true)}
function persist(next){if(stale||storageBroken)throw new Error('Storage is unavailable or changed in another tab. Reload before writing.');if(read().rev!==current.rev){stale=true;throw new Error('Ledger changed in another tab. Reload before writing.');}const verified=validateState(next);localStorage.setItem(key,JSON.stringify(verified));current=verified}
window.addEventListener('storage',e=>{if(e.key===key){stale=true;status('Ledger changed in another tab. Reload to avoid overwriting it.',true);}});
function setDraft(milestones){draft=milestones.map(m=>({id:m.id,name:m.name,share:String(m.share/100)}));renderLines()}
function split(){setDraft([{id:uid(),name:'Advance',share:7000},{id:uid(),name:'Final delivery',share:3000}]);}
function renderLines(){
 const box=$('lines');box.replaceChildren();draft.forEach((m,i)=>{
  const row=el('div','','line');const label=el('input');label.value=m.name;label.maxLength=80;label.setAttribute('aria-label','Milestone '+(i+1)+' label');label.disabled=current.events.length>0;label.addEventListener('input',()=>m.name=label.value);
  const share=el('input');share.inputMode='decimal';share.value=m.share;share.setAttribute('aria-label','Milestone '+(i+1)+' percentage');share.disabled=current.events.length>0;share.addEventListener('input',()=>{m.share=share.value;sum()});
  const remove=el('button','×','remove');remove.type='button';remove.setAttribute('aria-label','Remove milestone '+(i+1));remove.disabled=draft.length<=1||current.events.length>0;remove.addEventListener('click',()=>{draft.splice(i,1);renderLines()});
  row.append(label,share,remove);box.append(row);
 });sum();
}
function sum(){try{const s=draft.map(m=>parseShare(m.share)).reduce((a,b)=>a+b,0);$('sum').textContent='Share total: '+(s/100).toFixed(2)+'%'+(s!==10000?' — must equal 100%.':'');}catch(e){$('sum').textContent='Enter valid percentage shares.';}}
function drawPlan(){if(current.project){$('name').value=current.project.name;$('fee').value=(current.project.total/100).toFixed(2);setDraft(current.project.milestones)}else{$('name').value='';$('fee').value='';split()}const locked=current.events.length>0;['name','fee','add','split','save'].forEach(id=>$(id).disabled=locked);$('save').textContent=locked?'Plan locked by receipt history':'Save agreed plan ↗';}
function render(){
 const t=stateTotals(current),has=Boolean(current.project);
 $('total').textContent=money(t.total);$('received').textContent=money(t.received);$('remaining').textContent=money(t.remaining);
 $('progress').style.width=(t.total?Math.round(t.received/t.total*100):0)+'%';$('ledger-status').textContent=has?'Saved locally':'No plan saved';
 const box=$('milestones');box.replaceChildren();const select=$('milestone');const prev=select.value;select.replaceChildren();select.disabled=!has;$('record').disabled=!has||t.remaining===0;
 if(!has){box.append(el('p','Save a project plan to see milestones.','empty'));select.append(new Option('Save a plan first',''))}else{
  t.milestones.forEach((m,i)=>{const row=el('div','','milestone-row'),a=el('div');a.append(el('strong',m.name),el('small',money(m.received)+' of '+money(m.amount)));row.append(a,el('b',money(m.remaining)+' left'));box.append(row);const opt=new Option(m.name+' — '+money(m.remaining)+' left',m.id);opt.disabled=m.remaining===0;select.append(opt);});
  if([...select.options].some(o=>o.value===prev&&!o.disabled))select.value=prev;else{const first=[...select.options].find(o=>!o.disabled);select.value=first?.value||'';}
 }
 const ev=$('events');ev.replaceChildren();const voids=new Map(current.events.filter(e=>e.kind==='void').map(e=>[e.target,e]));
 if(!current.events.length)ev.append(el('p','No recorded receipts yet.','empty'));
 for(const e of [...current.events].reverse()){
   const item=el('article','','event');const info=el('div');
   if(e.kind==='receipt'){const m=t.milestones.find(x=>x.id===e.milestone);info.append(el('strong',money(e.amount)+' · '+m.name),el('small',e.date+' · '+(voids.has(e.id)?'Corrected':'Manually confirmed')+(e.reference?' · '+e.reference:'')));item.append(info);if(!voids.has(e.id)){const b=el('button','Correct','btn');b.type='button';b.addEventListener('click',()=>{voidTarget=e.id;$('void-preview').textContent='Void '+money(e.amount)+' for '+m.name+'. Original history remains.';$('void-date').value=today();$('reason').value='';$('void-form').hidden=false;$('reason').focus()});item.append(b)}}
   else{info.append(el('strong','Correction / receipt voided'),el('small',e.date+' · '+e.reason));item.append(info);}
   ev.append(item);
 }
 $('csv').disabled=!has;$('json').disabled=!has;$('print').disabled=!has;const pr=$('print-report');pr.replaceChildren();pr.append(el('h1','MilestoneLedger — Redacted summary'),el('p','Manually recorded amounts, not evidence of bank settlement. Private labels, dates, notes and references excluded.'));pr.append(el('h2','Agreed: '+money(t.total)+' · Recorded: '+money(t.received)+' · Remaining: '+money(t.remaining)));const table=el('table');const head=el('tr');for(const v of ['Milestone','Share','Planned','Recorded','Remaining'])head.append(el('th',v));table.append(head);t.milestones.forEach((m,i)=>{const row=el('tr');for(const v of [String(i+1),(m.share/100).toFixed(2)+'%',money(m.amount),money(m.received),money(m.remaining)])row.append(el('td',v));table.append(row)});pr.append(table);
}
$('received-date').value=today();
$('add').addEventListener('click',()=>{if(draft.length>=12){status('Maximum 12 milestones.',true);return}draft.push({id:uid(),name:'',share:''});renderLines();$('lines').lastElementChild.firstElementChild.focus()});
$('split').addEventListener('click',split);
$('save').addEventListener('click',()=>{try{const p=plan($('name').value,parseMoney($('fee').value),draft.map(m=>({...m,share:parseShare(m.share)})));persist(setPlan(current,p));drawPlan();render();status('Plan saved locally. Record receipts only after personally checking funds.');}catch(e){status(e.message,true)}});
$('receipt-form').addEventListener('submit',e=>{e.preventDefault();try{if(!$('confirm').checked)throw new Error('Confirm personal receipt verification.');const next=appendEvent(current,{kind:'receipt',id:uid(),milestone:$('milestone').value,amount:parseMoney($('amount').value),date:$('received-date').value,reference:$('reference').value});persist(next);$('amount').value='';$('reference').value='';$('confirm').checked=false;drawPlan();render();status('Manual receipt recorded. This is not a payment confirmation from a financial service.');}catch(e){status(e.message,true)}});
$('void-form').addEventListener('submit',e=>{e.preventDefault();try{persist(appendEvent(current,{kind:'void',id:uid(),target:voidTarget,date:$('void-date').value,reason:$('reason').value}));voidTarget=null;$('void-form').hidden=true;render();status('Correction recorded; original receipt remains in history.');}catch(e){status(e.message,true)}});
$('void-cancel').addEventListener('click',()=>{voidTarget=null;$('void-form').hidden=true;});
function download(body,filename,type){const u=URL.createObjectURL(new Blob([body],{type}));const a=el('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('csv').addEventListener('click',()=>download(reportCsv(current),'milestone-summary.csv','text/csv'));
$('json').addEventListener('click',()=>download(reportJson(current),'milestone-summary.json','application/json'));
$('print').addEventListener('click',()=>window.print());
$('backup').addEventListener('click',()=>{try{if(storageBroken){const raw=localStorage.getItem(key);if(!raw)throw new Error('No raw backup found.');download(raw,'milestone-recovery-private.json','application/json');}else download(backupJson(current),'milestone-backup-private.json','application/json');status('Private backup downloaded. Keep it safe.');}catch(e){status(e.message,true)}});
$('import').addEventListener('change',async()=>{pendingImport=null;$('import-controls').hidden=true;const f=$('import').files[0];if(!f)return;try{if(f.size>512*1024)throw new Error('Backup exceeds 512 KiB.');const raw=JSON.parse(await f.text());pendingImport=validateState(raw);$('import-preview').textContent='Valid backup: '+pendingImport.events.length+' history entries, '+money(pendingImport.project?.total||0)+' total. This replaces the active ledger.';$('import-controls').hidden=false;}catch(e){status('Import rejected: '+e.message,true);}});
function cancelImport(){pendingImport=null;$('import-controls').hidden=true;$('import').value=''}
$('import-cancel').addEventListener('click',cancelImport);
$('import-confirm').addEventListener('click',()=>{if(!pendingImport)return;try{persist({...pendingImport,rev:current.rev+1});cancelImport();drawPlan();render();status('Backup restored.');}catch(e){status(e.message,true)}});
$('new').addEventListener('click',()=>{if(!$('new-confirm').checked){status('Confirm backup before clearing the active ledger.',true);return;}try{persist({...fresh(),rev:current.rev+1});$('new-confirm').checked=false;drawPlan();render();status('New empty ledger. Prior backup remains yours.');}catch(e){status(e.message,true)}});
$('demo').addEventListener('click',()=>{if(current.project||current.events.length){status('Existing ledger preserved. Start a new empty ledger to use the fictional example.',true);return}try{const p=plan('Fictional studio redesign',2000000,[{id:'sample-advance',name:'Advance',share:7000},{id:'sample-final',name:'Final delivery',share:3000}]);const s=setPlan(current,p);persist(s);drawPlan();render();status('Fictional plan only. No receipt has been simulated.');}catch(e){status(e.message,true)}});
$('menu').addEventListener('click',()=>{const open=$('nav').hidden;$('nav').hidden=!open;$('menu').setAttribute('aria-expanded',String(open))});
$('nav').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{$('nav').hidden=true;$('menu').setAttribute('aria-expanded','false')}));
let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
drawPlan();render();if(storageBroken)status('Saved ledger could not be read. No writes are allowed. Export raw recovery first.',true);
