// Registration alerts, independent of the schedule and each person's read state.
const PERSON=Object.freeze({wife:'굥',husband:'택',together:'함께'});
const COLLECTION='coupleNotifications';
const DEMO_KEY='jangyeom-demo-notifications-v1';
export function eventAlert(value,createdAt){return {type:'event',date:value.date,person:value.person,text:value.text,time:value.time||'',createdAt,readBy:[]}}
export function offAlert(date,createdAt){return {type:'off',date,person:'wife',text:'휴무',time:'',createdAt,readBy:[]}}
export function mergedChanges(changes){
 const out=new Map();for(const [date,patch] of changes)out.set(date,{...out.get(date),...patch});return [...out];
}
export function newOffDates(changes,current){
 return mergedChanges(changes).filter(([date,patch])=>patch.wifeShift==='off'&&current(date)?.wifeShift!=='off').map(([date])=>date);
}
// Event and alert are committed together; edits/deletions do not create alerts.
export async function createEventWithAlert(f,db,events,value){
 const batch=f.writeBatch(db),eventRef=f.doc(events),alertRef=f.doc(f.collection(db,COLLECTION));
 const createdAt=f.serverTimestamp();
 batch.set(eventRef,{date:value.date,person:value.person,text:value.text,time:value.time||'',createdAt});
 batch.set(alertRef,eventAlert(value,createdAt));
 await batch.commit();
}
// Read the actual old shift in one transaction, avoiding duplicate alerts for repeated weekly saves.
export async function saveDaysWithAlerts(f,db,days,changes){
 const merged=mergedChanges(changes);if(!merged.length)return;
 const candidates=merged.filter(([,patch])=>patch.wifeShift==='off');
 if(!candidates.length){
  const batch=f.writeBatch(db);for(const [date,patch] of merged)batch.set(f.doc(days,date),patch,{merge:true});return batch.commit();
 }
 const alerts=f.collection(db,COLLECTION),refs=new Map(candidates.map(([date])=>[date,f.doc(alerts)]));
 return f.runTransaction(db,async tx=>{
  const old=new Map();
  for(const [date] of candidates){const snap=await tx.get(f.doc(days,date));old.set(date,snap.data()||{})}
  const offDates=newOffDates(merged,date=>old.get(date));
  for(const [date,patch] of merged)tx.set(f.doc(days,date),patch,{merge:true});
  for(const date of offDates)tx.set(refs.get(date),offAlert(date,f.serverTimestamp()));
 });
}
const millis=value=>typeof value==='number'?value:value?.toMillis?.()||0;
export function validAlert(row){
 if(!row||typeof row.id!=='string'||!['event','off'].includes(row.type)||!Object.hasOwn(PERSON,row.person)||typeof row.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||typeof row.text!=='string'||row.text.length>1000||!row.text.length||typeof row.time!=='string'||row.time.length>40||!Array.isArray(row.readBy))return false;
 return row.type!=='off'||(row.person==='wife'&&row.text==='휴무'&&row.time==='');
}
export const unreadAlerts=(rows,uid)=>rows.filter(row=>!row.readBy.includes(uid));
function dateText(d){const [y,m,day]=d.split('-');return y+'. '+Number(m)+'. '+Number(day)+'.'}
function demoRead(){try{const items=JSON.parse(localStorage.getItem(DEMO_KEY)||'[]');return Array.isArray(items)?items:[]}catch{return []}}
function demoWrite(rows){localStorage.setItem(DEMO_KEY,JSON.stringify(rows))}
export function initNotifications({demo,onOpenDate}){
 const $=id=>document.getElementById(id),button=$('notificationOpen'),dot=$('notificationDot'),dialog=$('notificationDialog'),list=$('notificationList'),summary=$('notificationSummary'),allButton=$('notificationReadAll');
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 let uid=demo?'demo':null,unsub=null,remote=null,rows=[],ready=demo,error='',pending=new Set(),epoch=0;
 function setRows(items){rows=items.filter(validAlert).sort((a,b)=>millis(b.createdAt)-millis(a.createdAt)||b.id.localeCompare(a.id));render()}
 function render(){
  button.hidden=!uid;const unread=uid?unreadAlerts(rows,uid):[];dot.hidden=unread.length===0;
  button.setAttribute('aria-label',unread.length?'알림 · 확인 전 '+unread.length+'개':'알림');
  summary.textContent=error||(!ready?'알림 연결 중…':unread.length?'확인 전 '+unread.length+'개':'새 알림 없음');
  allButton.disabled=!ready||!unread.length||pending.size>0;
  if(!dialog.open)return;
  list.replaceChildren();
  if(!rows.length){list.append(el('p','small notificationEmpty',error||(!ready?'알림을 불러오는 중입니다.':'아직 등록된 알림이 없습니다.')));return}
  // Keep every unread alert visible; show the newest 100 for already-read history.
  const visible=rows.filter((row,i)=>i<100||!row.readBy.includes(uid));
  for(const row of visible){
   const isUnread=!row.readBy.includes(uid),box=el('article','notificationItem'+(isUnread?' unreadNotification':''));
   const target=el('button','notificationTarget');target.type='button';target.setAttribute('aria-label',PERSON[row.person]+' '+(row.type==='off'?'휴무':'일정')+' '+dateText(row.date)+' 보기');
   const title=el('strong','notificationTitle '+row.person,PERSON[row.person]+(row.type==='off'?' 휴무 등록':' 일정 등록'));
   const when=el('span','notificationWhen',dateText(row.date)+(row.time?'  '+row.time:''));
   const content=el('span','notificationContent',row.text);target.append(title,when);if(row.type==='event')target.append(content);
   target.onclick=()=>{if(isUnread)void mark([row.id]);dialog.close();onOpenDate(row.date)};
   const read=el('button','notificationRead',isUnread?'확인':'확인함');read.type='button';read.disabled=!isUnread||!ready||pending.has(row.id);read.setAttribute('aria-label',PERSON[row.person]+' 알림 '+(isUnread?'확인':'확인함'));read.onclick=()=>void mark([row.id]);
   box.append(target,read);list.append(box);
  }
 }
 async function mark(ids){
  if(!uid||!ready||!ids.length)return;
  const currentUid=uid,selected=[...new Set(ids)].filter(id=>!pending.has(id)&&rows.some(row=>row.id===id&&!row.readBy.includes(currentUid)));
  if(!selected.length)return;
  const generation=epoch;for(const id of selected)pending.add(id);error='';render();
  try{
   if(demo){const wanted=new Set(selected);const next=demoRead().map(row=>wanted.has(row.id)&&!row.readBy.includes(currentUid)?{...row,readBy:[...row.readBy,currentUid]}:row);demoWrite(next);setRows(next)}
   else await remote.mark(selected,currentUid);
  }catch(e){if(epoch===generation){error='알림 확인 저장 실패 · 연결을 확인해 주세요.';console.warn('Notification read failed',e)}}
  finally{if(epoch===generation){for(const id of selected)pending.delete(id);render()}}
 }
 button.addEventListener('click',()=>{if(!uid)return;if(!dialog.open)dialog.showModal();render()});
 allButton.addEventListener('click',()=>void mark(unreadAlerts(rows,uid).map(row=>row.id)));
 function disconnect(){epoch++;if(unsub){unsub();unsub=null}remote=null;uid=null;ready=false;error='';rows=[];pending.clear();if(dialog.open)dialog.close();render()}
 function connect(f,db,activeUid){
  disconnect();uid=activeUid;const generation=epoch,col=f.collection(db,COLLECTION);
  remote={mark:async(ids,who)=>{for(let i=0;i<ids.length;i+=450){const batch=f.writeBatch(db);for(const id of ids.slice(i,i+450))batch.update(f.doc(col,id),{readBy:f.arrayUnion(who)});await batch.commit()}}};
  render();unsub=f.onSnapshot(col,{includeMetadataChanges:true},snap=>{if(generation!==epoch)return;ready=true;error='';setRows(snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:'estimate'})})))},e=>{if(generation!==epoch)return;ready=false;error='알림 연결 실패 · Firebase 규칙 확인 필요';render();console.warn('Notification subscription failed',e)});
 }
 function recordDemo(alerts){if(!demo||!alerts.length)return;const next=[...demoRead(),...alerts.map(alert=>({id:crypto.randomUUID(),...alert}))];try{demoWrite(next);setRows(next)}catch(e){console.warn('Demo notification save failed',e)}}
 if(demo){setRows(demoRead());window.addEventListener('storage',e=>{if(e.key===DEMO_KEY)setRows(demoRead())})}else render();
 return {connect,disconnect,recordDemo};
}
