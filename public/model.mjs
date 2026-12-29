export const VERSION=1, MAX_PAISA=1000000000000, MAX_MILESTONES=12, MAX_HISTORY=400;
export function parseMoney(input){const s=String(input).trim();if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw new Error('Enter a positive INR amount with at most two decimal places.');const [a,b='']=s.split('.');const n=BigInt(a)*100n+BigInt(b.padEnd(2,'0')||0);if(n<1n||n>BigInt(MAX_PAISA))throw new Error('Amount is outside supported range.');return Number(n)}
export function parseShare(input){const s=String(input).trim();if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw new Error('Enter percent with up to two decimal places.');const [a,b='']=s.split('.');const n=BigInt(a)*100n+BigInt(b.padEnd(2,'0')||0);if(n<1n||n>10000n)throw new Error('Milestone share must be between 0.01% and 100%.');return Number(n)}
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const label=(v,max=100)=>typeof v==='string'&&v.trim()&&v.length<=max;
const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(v);
const assert=(v,msg)=>{if(!v)throw new Error(msg)};
export function money(n){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100)}
export function allocate(total,shares){assert(int(total,1,MAX_PAISA),'Invalid total.');assert(Array.isArray(shares)&&shares.length>=1&&shares.length<=MAX_MILESTONES&&shares.every(n=>int(n,1,10000))&&shares.reduce((a,b)=>a+b,0)===10000,'Milestone shares must total exactly 100%.');const sum=BigInt(total);const entries=shares.map(s=>Number(sum*BigInt(s)/10000n));const left=total-entries.reduce((a,b)=>a+b,0);entries[entries.length-1]+=left;assert(entries.every(n=>n>0),'Total is too small for these shares.');return entries;}
export function plan(name,total,milestones){assert(label(name),'Enter a project label, up to 100 characters.');assert(Array.isArray(milestones),'Missing milestones.');const values=allocate(total,milestones.map(m=>m.share));const ids=new Set();return {name:name.trim(),total,milestones:milestones.map((m,i)=>{assert(label(m.name,80)&&id(m.id)&&!ids.has(m.id),'Milestones must have unique IDs and labels.');ids.add(m.id);return {id:m.id,name:m.name.trim(),share:m.share,amount:values[i]}})}}
export function fresh(){return {version:VERSION,rev:0,project:null,events:[]}}
export function stateTotals(state){const p=state.project;if(!p)return {total:0,received:0,remaining:0,milestones:[]};const voids=new Set(state.events.filter(e=>e.kind==='void').map(e=>e.target));const active=state.events.filter(e=>e.kind==='receipt'&&!voids.has(e.id));const milestones=p.milestones.map(m=>{const received=active.filter(e=>e.milestone===m.id).reduce((a,e)=>a+e.amount,0);return {...m,received,remaining:m.amount-received}});const received=milestones.reduce((a,m)=>a+ m.received,0);return {total:p.total,received,remaining:p.total-received,milestones};}
function validateEvent(e,p,seen,history){
 assert(e&&id(e.id)&&!seen.has(e.id)&&date(e.date),'Invalid, duplicate or undated entry.');
 if(e.kind==='receipt'){
   assert(p?.milestones.some(m=>m.id===e.milestone)&&int(e.amount,1,MAX_PAISA)&&typeof e.reference==='string'&&e.reference.length<=120,'Invalid receipt details.');
   const left=stateTotals({project:p,events:history}).milestones.find(m=>m.id===e.milestone)?.remaining;
   assert(e.amount<=left,'Receipt exceeds outstanding milestone amount.');
   return {kind:'receipt',id:e.id,milestone:e.milestone,amount:e.amount,date:e.date,reference:e.reference};
 }else if(e.kind==='void'){
   assert(history.some(h=>h.kind==='receipt'&&h.id===e.target)&&!history.some(h=>h.kind==='void'&&h.target===e.target)&&label(e.reason,150),'Invalid or already corrected receipt.');
   return {kind:'void',id:e.id,target:e.target,date:e.date,reason:e.reason.trim()};
 }
 throw new Error('Unknown entry kind.');
}
export function validateState(raw){
 assert(raw&&raw.version===VERSION&&int(raw.rev,0,100000000)&&Array.isArray(raw.events)&&raw.events.length<=MAX_HISTORY,'Unsupported or invalid backup.');
 const p=raw.project===null?null:plan(raw.project?.name,raw.project?.total,raw.project?.milestones);
 assert(p||raw.events.length===0,'Entries require a project.');
 const history=[],seen=new Set();
 for(const e of raw.events){const v=validateEvent(e,p,seen,history);seen.add(v.id);history.push(v);}
 return {version:VERSION,rev:raw.rev,project:p,events:history};
}
export function setPlan(state,p){assert(state.events.length===0,'A saved payment history locks the plan. Export a backup and start a new ledger if needed.');return validateState({...state,rev:state.rev+1,project:p});}
export function appendEvent(state,e){assert(state.project,'Save a plan before recording receipts.');return validateState({...state,rev:state.rev+1,events:[...state.events,e]});}
export function redactedReport(state){const t=stateTotals(state);return {schemaVersion:1,currency:'INR',totalPaise:t.total,receivedPaise:t.received,remainingPaise:t.remaining,receiptEntries:state.events.filter(e=>e.kind==='receipt').length,correctionEntries:state.events.filter(e=>e.kind==='void').length,milestones:t.milestones.map((m,i)=>({milestone:i+1,shareBps:m.share,plannedPaise:m.amount,receivedPaise:m.received,remainingPaise:m.remaining})),note:'Manually recorded amounts only; not proof of settlement or invoice.'};}
export function reportCsv(s){const x=redactedReport(s);return 'milestone,share_percent,planned_inr,received_inr,remaining_inr\n'+x.milestones.map(m=>[m.milestone,(m.shareBps/100).toFixed(2),(m.plannedPaise/100).toFixed(2),(m.receivedPaise/100).toFixed(2),(m.remainingPaise/100).toFixed(2)].join(',')).join('\n')+'\n';}
export function reportJson(s){return JSON.stringify(redactedReport(s),null,2)+'\n'}
export function backupJson(s){return JSON.stringify(validateState(s),null,2)+'\n'}
