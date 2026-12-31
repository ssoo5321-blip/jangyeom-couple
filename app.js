import {firebaseConfig} from './config.js';
import {initStickers} from './stickers.js?v=43';
import {initNotifications,eventAlert,offAlert,newOffDates,createEventWithAlert,saveDaysWithAlerts} from './notifications.js?v=43';
const $=id=>document.getElementById(id);
const labels={day:'주간',evening:'오후',night:'야간',off:'휴무',recovery:'야빠'};
const shifts={day:{base:['07:00','19:00',0],noOt:['07:00','15:00',0]},evening:{base:['07:00','19:00',0],noOt:['15:00','23:00',0]},night:{base:['19:00','07:00',1],noOt:['23:00','07:00',1]}};
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
// Korean public holidays, 2025–2035. 2028+ projections under current rules; later ad hoc holidays need an update.
const holidayNames=Object.freeze({"2025-01-01":"신정","2025-01-27":"임시공휴일","2025-01-28":"설날","2025-01-29":"설날","2025-01-30":"설날","2025-03-01":"삼일절","2025-03-03":"대체공휴일(삼일절)","2025-05-05":"어린이날 / 부처님오신날","2025-05-06":"대체공휴일(어린이날·부처님오신날)","2025-06-03":"대통령선거","2025-06-06":"현충일","2025-08-15":"광복절","2025-10-03":"개천절","2025-10-05":"추석","2025-10-06":"추석","2025-10-07":"추석","2025-10-08":"대체공휴일(추석)","2025-10-09":"한글날","2025-12-25":"성탄절","2026-01-01":"신정","2026-02-16":"설날","2026-02-17":"설날","2026-02-18":"설날","2026-03-01":"삼일절","2026-03-02":"대체공휴일(삼일절)","2026-05-01":"노동절","2026-05-05":"어린이날","2026-05-24":"부처님오신날","2026-05-25":"대체공휴일(부처님오신날)","2026-06-03":"전국동시지방선거","2026-06-06":"현충일","2026-07-17":"제헌절","2026-08-15":"광복절","2026-08-17":"대체공휴일(광복절)","2026-09-24":"추석","2026-09-25":"추석","2026-09-26":"추석","2026-10-03":"개천절","2026-10-05":"대체공휴일(개천절)","2026-10-09":"한글날","2026-12-25":"성탄절","2027-01-01":"신정","2027-02-06":"설날","2027-02-07":"설날","2027-02-08":"설날","2027-02-09":"대체공휴일(설날)","2027-03-01":"삼일절","2027-05-01":"노동절","2027-05-03":"대체공휴일(노동절)","2027-05-05":"어린이날","2027-05-13":"부처님오신날","2027-06-06":"현충일","2027-07-17":"제헌절","2027-07-19":"대체공휴일(제헌절)","2027-08-15":"광복절","2027-08-16":"대체공휴일(광복절)","2027-09-14":"추석","2027-09-15":"추석","2027-09-16":"추석","2027-10-03":"개천절","2027-10-04":"대체공휴일(개천절)","2027-10-09":"한글날","2027-10-11":"대체공휴일(한글날)","2027-12-25":"성탄절","2027-12-27":"대체공휴일(성탄절)","2028-01-01":"신정","2028-01-26":"설날","2028-01-27":"설날","2028-01-28":"설날","2028-03-01":"삼일절","2028-05-01":"노동절","2028-05-02":"부처님오신날","2028-05-05":"어린이날","2028-06-06":"현충일","2028-07-17":"제헌절","2028-08-15":"광복절","2028-10-02":"추석","2028-10-03":"개천절 / 추석","2028-10-04":"추석","2028-10-05":"대체공휴일(개천절·추석)","2028-10-09":"한글날","2028-12-25":"성탄절","2029-01-01":"신정","2029-02-12":"설날","2029-02-13":"설날","2029-02-14":"설날","2029-03-01":"삼일절","2029-05-01":"노동절","2029-05-05":"어린이날","2029-05-07":"대체공휴일(어린이날)","2029-05-20":"부처님오신날","2029-05-21":"대체공휴일(부처님오신날)","2029-06-06":"현충일","2029-07-17":"제헌절","2029-08-15":"광복절","2029-09-21":"추석","2029-09-22":"추석","2029-09-23":"추석","2029-09-24":"대체공휴일(추석)","2029-10-03":"개천절","2029-10-09":"한글날","2029-12-25":"성탄절","2030-01-01":"신정","2030-02-02":"설날","2030-02-03":"설날","2030-02-04":"설날","2030-02-05":"대체공휴일(설날)","2030-03-01":"삼일절","2030-05-01":"노동절","2030-05-05":"어린이날","2030-05-06":"대체공휴일(어린이날)","2030-05-09":"부처님오신날","2030-06-06":"현충일","2030-07-17":"제헌절","2030-08-15":"광복절","2030-09-11":"추석","2030-09-12":"추석","2030-09-13":"추석","2030-10-03":"개천절","2030-10-09":"한글날","2030-12-25":"성탄절","2031-01-01":"신정","2031-01-22":"설날","2031-01-23":"설날","2031-01-24":"설날","2031-03-01":"삼일절","2031-03-03":"대체공휴일(삼일절)","2031-05-01":"노동절","2031-05-05":"어린이날","2031-05-28":"부처님오신날","2031-06-06":"현충일","2031-07-17":"제헌절","2031-08-15":"광복절","2031-09-30":"추석","2031-10-01":"추석","2031-10-02":"추석","2031-10-03":"개천절","2031-10-09":"한글날","2031-12-25":"성탄절","2032-01-01":"신정","2032-02-10":"설날","2032-02-11":"설날","2032-02-12":"설날","2032-03-01":"삼일절","2032-05-01":"노동절","2032-05-03":"대체공휴일(노동절)","2032-05-05":"어린이날","2032-05-16":"부처님오신날","2032-05-17":"대체공휴일(부처님오신날)","2032-06-06":"현충일","2032-07-17":"제헌절","2032-07-19":"대체공휴일(제헌절)","2032-08-15":"광복절","2032-08-16":"대체공휴일(광복절)","2032-09-18":"추석","2032-09-19":"추석","2032-09-20":"추석","2032-09-21":"대체공휴일(추석)","2032-10-03":"개천절","2032-10-04":"대체공휴일(개천절)","2032-10-09":"한글날","2032-10-11":"대체공휴일(한글날)","2032-12-25":"성탄절","2032-12-27":"대체공휴일(성탄절)","2033-01-01":"신정","2033-01-30":"설날","2033-01-31":"설날","2033-02-01":"설날","2033-02-02":"대체공휴일(설날)","2033-03-01":"삼일절","2033-05-01":"노동절","2033-05-02":"대체공휴일(노동절)","2033-05-05":"어린이날","2033-05-06":"부처님오신날","2033-06-06":"현충일","2033-07-17":"제헌절","2033-07-18":"대체공휴일(제헌절)","2033-08-15":"광복절","2033-09-07":"추석","2033-09-08":"추석","2033-09-09":"추석","2033-10-03":"개천절","2033-10-09":"한글날","2033-10-10":"대체공휴일(한글날)","2033-12-25":"성탄절","2033-12-26":"대체공휴일(성탄절)","2034-01-01":"신정","2034-02-18":"설날","2034-02-19":"설날","2034-02-20":"설날","2034-02-21":"대체공휴일(설날)","2034-03-01":"삼일절","2034-05-01":"노동절","2034-05-05":"어린이날","2034-05-25":"부처님오신날","2034-06-06":"현충일","2034-07-17":"제헌절","2034-08-15":"광복절","2034-09-26":"추석","2034-09-27":"추석","2034-09-28":"추석","2034-10-03":"개천절","2034-10-09":"한글날","2034-12-25":"성탄절","2035-01-01":"신정","2035-02-07":"설날","2035-02-08":"설날","2035-02-09":"설날","2035-03-01":"삼일절","2035-05-01":"노동절","2035-05-05":"어린이날","2035-05-07":"대체공휴일(어린이날)","2035-05-15":"부처님오신날","2035-06-06":"현충일","2035-07-17":"제헌절","2035-08-15":"광복절","2035-09-15":"추석","2035-09-16":"추석","2035-09-17":"추석","2035-09-18":"대체공휴일(추석)","2035-10-03":"개천절","2035-10-09":"한글날","2035-12-25":"성탄절"});
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
const sunday=d=>add(d,-d.getDay());
const ko=d=>`${d.getMonth()+1}월 ${d.getDate()}일 (${['일','월','화','수','목','금','토'][d.getDay()]})`;
const today=()=>key(new Date());
let page="home",filter="all", editKey=null, selected=today(),view=parse(selected),data={},user=null,remote=null,unsub=null,weekModes=Array(7).fill('base');
const demo=!firebaseConfig, storageKey='our-two-calendar-demo-v1';
const photoKey='jangyeom-demo-photo';let photoUnsub=null;
function showPhoto(src){const img=$('couplePhoto');const ok=typeof src==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src);img.hidden=!ok;$('photoPlaceholder').hidden=ok;if(ok)img.src=src;else img.removeAttribute('src');}
async function photoData(file){const b=await createImageBitmap(file);try{const scale=Math.min(1,800/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*scale));c.height=Math.max(1,Math.round(b.height*scale));c.getContext('2d').drawImage(b,0,0,c.width,c.height);const src=c.toDataURL('image/jpeg',0.8);if(src.length>400000)throw new Error('사진 용량이 너무 큽니다.');return src}finally{b.close()}}
$('photoInput').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const src=await photoData(file);if(demo){localStorage.setItem(photoKey,src);showPhoto(src)}else{if(!user||!remote)throw new Error('로그인 후 등록하세요.');await remote.savePhoto(src)}}catch(err){alert('사진 등록 실패: '+err.message)}finally{e.target.value=''}};
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error)}
function time(shift,mode='base',short=false){if(shift==='off')return '근무 없음';if(shift==='recovery')return '야간근무 후 휴식일';const t=shifts[shift]?.[mode];if(!t)return '미정';return short?`${t[0]}~${t[1]}${t[2]?'+1':''}`:`${t[0]} ~ ${t[2]?'익일 ':''}${t[1]}`;}
function el(tag,cls,txt){const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x}
const eventFields={wife:["굥","wifeMemo",500],husband:["택","husbandMemo",1000],together:["함께","togetherMemo",1000]};
const timeFields={wife:'wifeTime',husband:'husbandTime',together:'togetherTime'};
let eventItems={},eventUnsub=null,eventReady=false,eventError=false;
const eventStore='jangyeom-demo-events-v25';
function readEvents(){try{return JSON.parse(localStorage.getItem(eventStore)||'{}')}catch{return {}}}
function receiveEvents(items){eventItems={};for(const item of items){if(!eventFields[item.person]||!item.text)continue;(eventItems[item.date]??=[]).push(item)}eventReady=true;eventError=false;render();if(!demo&&user&&!$('app').hidden&&$('status').textContent==='추가 일정 연결 확인 중')status('실시간 공유 연결됨')}
function eventMinutes(when){const m=String(when||'').match(/^\s*(오전|오후)?\s*(\d{1,2})(?::(\d{2})|\s*시(?:\s*(\d{1,2})\s*분)?)?/);if(!m)return Infinity;let h=Number(m[2]),min=Number(m[3]||m[4]||0);if(m[1]){if(h<1||h>12)return Infinity;h=h%12+(m[1]==='오후'?12:0)}return h<24&&min<60?h*60+min:Infinity}
function eventsFor(k){const v=data[k]||{},items=[...(eventItems[k]||[])];for(const [person,[,field]] of Object.entries(eventFields)){if(String(v[field]||'').trim())items.push({id:'legacy:'+person,legacy:true,date:k,person,text:v[field],time:v[timeFields[person]]||''})}return items.sort((a,b)=>eventMinutes(a.time)-eventMinutes(b.time)||((a.createdAt?.toMillis?.()||0)-(b.createdAt?.toMillis?.()||0))||a.id.localeCompare(b.id))}
// An edit is validated against the complete original date, person and content.
function sameEvent(current,original){
 return !!current&&current.date===original.date&&current.person===original.person&&current.text===original.text&&(current.time||'')===(original.time||'');
}
function movingEvent(item,value){return item.date!==value.date||item.person!==value.person}
function legacyEventMatches(current,item){
 const field=eventFields[item.person][1],tf=timeFields[item.person];
 return (current[field]||'')===item.text&&(current[tf]||'')===(item.time||'');
}
function legacyEventPatch(item,operation,value){
 const field=eventFields[item.person][1],tf=timeFields[item.person];
 return {[field]:operation==='delete'?'':value.text,[tf]:operation==='delete'?'':value.time};
}
function eventValue(value){return {date:value.date,person:value.person,text:value.text,time:value.time||''}}
function eventActions(f,db,days){
 const events=f.collection(db,'coupleEvents');
 const fresh=value=>({...eventValue(value),createdAt:f.serverTimestamp()});
 async function changeLegacy(item,operation,value){
  const move=operation==='edit'&&movingEvent(item,value),replacement=move?f.doc(events):null;
  return f.runTransaction(db,async tx=>{
   const oldRef=f.doc(days,item.date),snap=await tx.get(oldRef),current=snap.data()||{};
   if(!legacyEventMatches(current,item))throw new Error('다른 기기에서 변경된 일정입니다. 최신 일정을 확인해 주세요.');
   if(move){
    // Move legacy one-per-person entries into the multi-event collection, without overwriting entries at the target date.
    tx.set(replacement,fresh(value));
    tx.set(oldRef,legacyEventPatch(item,'delete'),{merge:true});
   }else tx.set(oldRef,legacyEventPatch(item,operation,value),{merge:true});
  });
 }
 async function changeModern(item,operation,value,replace=false){
  const oldRef=f.doc(events,item.id),replacement=replace?f.doc(events):null;
  return f.runTransaction(db,async tx=>{
   const snap=await tx.get(oldRef),current=snap.data();
   if(!sameEvent(current,item))throw new Error('다른 기기에서 변경된 일정입니다. 최신 일정을 확인해 주세요.');
   if(operation==='delete')tx.delete(oldRef);
   else if(replace){
    // Some deployed rules allow creating and deleting entries but prohibit changing date/person or updating fields.
    // Both writes are in ONE transaction: no duplicate or loss if a rule denies either write.
    tx.set(replacement,fresh(value));tx.delete(oldRef);
   }else tx.update(oldRef,eventValue(value));
  });
 }
 async function changeEvent(item,operation,value){
  if(operation==='add')return createEventWithAlert(f,db,events,eventValue(value));
  try{return await changeModern(item,operation,value)}
  catch(err){
   if(operation!=='edit'||!['permission-denied','firestore/permission-denied'].includes(err.code))throw err;
   // Use the existing registration/deletion permissions only when in-place editing is not permitted.
   return changeModern(item,operation,value,true);
  }
 }
 return {changeLegacy,changeEvent};
}
async function changeEvent(item,operation,value){
 if(!eventReady)throw new Error('일정 연결을 확인하세요.');
 if(item?.legacy){
  if(!demo){if(!user||!remote)throw new Error('로그인 필요');return remote.changeLegacy(item,operation,value)}
  const latest=JSON.parse(localStorage.getItem(storageKey)||'{}'),current=latest[item.date]||{};
  if(!legacyEventMatches(current,item))throw new Error('다른 기기에서 변경된 일정입니다. 최신 일정을 확인해 주세요.');
  const move=operation==='edit'&&movingEvent(item,value);
  if(!move){await save([[item.date,legacyEventPatch(item,operation,value)]]);return}
  // A demo-mode move also retains all other entries and the shift on the original date.
  const before=localStorage.getItem(eventStore),items=readEvents(),id=crypto.randomUUID();
  items[id]={id,...eventValue(value)};
  localStorage.setItem(eventStore,JSON.stringify(items));
  try{latest[item.date]={...current,...legacyEventPatch(item,'delete')};localStorage.setItem(storageKey,JSON.stringify(latest))}
  catch(err){if(before===null)localStorage.removeItem(eventStore);else localStorage.setItem(eventStore,before);throw err}
  data=latest;receiveEvents(Object.values(items));return;
 }
 if(demo){
  const latest=readEvents();
  if(operation==='add'){const id=crypto.randomUUID();latest[id]={id,...eventValue(value)}}
  else{const old=latest[item.id];if(!sameEvent(old,item))throw new Error('다른 기기에서 변경된 일정입니다. 최신 일정을 확인해 주세요.');
   if(operation==='delete')delete latest[item.id];else latest[item.id]={...old,...eventValue(value)}
  }
  localStorage.setItem(eventStore,JSON.stringify(latest));receiveEvents(Object.values(latest));if(operation==='add')notificationController.recordDemo([eventAlert(eventValue(value),Date.now())]);return;
 }
 if(!user||!remote)throw new Error('로그인 필요');await remote.changeEvent(item,operation,value);
}
const eventLabel=(text,when='')=>[when,String(text).replace(/\s+/g,' ').trim()].filter(Boolean).join(' ');
function detailRow(title,value,cls,onEdit,onDelete){
 const row=el('div','detailRow '+cls),content=el('div','detailValue',value),actions=el('div','entryActions');
 const edit=el('button','ghost entryEdit','수정');edit.type='button';edit.setAttribute('aria-label',title+' 수정');edit.onclick=onEdit;
 const del=el('button','entryDelete','삭제');del.type='button';del.setAttribute('aria-label',title+' 삭제');del.onclick=async()=>{if(del.disabled)return;del.disabled=edit.disabled=true;try{await onDelete()}finally{del.disabled=edit.disabled=false}};
 actions.append(edit,del);row.append(content,actions);return row;
}
async function removeEntry(k,kind){
 if(!confirm(ko(parse(k))+' 굥 근무를 삭제할까요? 휴무가 아닌 미등록 상태로 변경됩니다.'))return;
 try{await save([[k,{wifeShift:'',wifeMode:'base'}]]);render()}catch(err){alert('삭제하지 못했습니다: '+err.message)}
}
async function removeEvent(item){if(!confirm(eventFields[item.person][0]+' 일정 "'+item.text+'"을(를) 삭제할까요?'))return;try{await changeEvent(item,'delete');render()}catch(err){alert('삭제하지 못했습니다: '+err.message)}}
function setPage(value){page=value;for(const screen of document.querySelectorAll('[data-screen]'))screen.hidden=screen.dataset.screen!==page;for(const b of document.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page));window.scrollTo(0,0);window.dispatchEvent(new Event('couple-page-change'))}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>setPage(b.dataset.page);
function render(){
 $('month').textContent=$('statsMonth').textContent=`${view.getFullYear()}년 ${view.getMonth()+1}월`;
 const first=new Date(view.getFullYear(),view.getMonth(),1,12),start=sunday(first),last=new Date(view.getFullYear(),view.getMonth()+1,0,12),count=Math.ceil((first.getDay()+last.getDate())/7)*7;
 const cal=$('calendar');cal.replaceChildren();const rows=$('monthRows');rows.replaceChildren();let work=0,off=0,recovery=0,hours=0,dayHours=0,nightHours=0,dayDays=0,nightDays=0;
 // Registration actions stay available in every calendar filter; the page tabs control panel visibility.
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===filter));
 for(let i=0;i<count;i++){
  const d=add(start,i),k=key(d),v=data[k]||{},within=d.getMonth()===view.getMonth(),shift=v.wifeShift,mode=v.wifeMode||'base',holiday=holidayNames[k];
  const b=el('button',`cell ${within?'':'other'} ${selected===k?'selected':''} ${k===today()?'isToday':''} ${d.getDay()===0?'sun':d.getDay()===6?'sat':''}`);b.type='button';const descriptions=[ko(d)];if(holiday){b.classList.add('holiday');b.title=holiday;descriptions.push(holiday)}b.setAttribute('aria-pressed',String(selected===k));const head=el('span','cellhead');head.append(el('span','num',d.getDate()));b.append(head);
  if(shift&&labels[shift]&&filter!=='schedule'){const label=labels[shift],badge=el('span','shiftmini '+shift,label);head.append(badge);descriptions.push(label);if(shifts[shift]&&mode==='noOt'){b.append(el('span','otmini '+shift,'(잔업없음)'));descriptions.push('잔업 없음')}}
  if(filter!=='work'){for(const item of eventsFor(k)){const label=eventLabel(item.text);const t=el('span','tag '+item.person+' eventtag',label);t.title=label;b.append(t);descriptions.push(eventFields[item.person][0]+' '+label)}}
  b.setAttribute('aria-label',descriptions.join(' / '));
  b.onclick=()=>{selected=k;view=parse(k);render()};cal.append(b);
  if(within){if(shift==='off')off++;else if(shift==='recovery')recovery++;else if(shifts[shift]){const n=mode==='noOt'?8:12;work++;hours+=n;if(shift==='night'){nightHours+=n;nightDays++}else{dayHours+=n;dayDays++}}
   {const r=el('button','monthrow');r.type='button';r.append(el('span','',ko(d)),el('span','shiftpill '+(shift||''),labels[shift]||'미정'),el('span','',time(shift,mode)),el('span','hourscol',shifts[shift]?(mode==='noOt'?'8h':'12h'):'—'));r.onclick=()=>{selected=k;render();openShiftEditor()};rows.append(r)}
  }
 }
 $('workDays').textContent=work+'일';$('offDays').textContent='휴무 '+off+'일';$('recoveryDays').textContent='야빠 '+recovery+'일';$('hours').textContent=hours+'h';$('dayHours').textContent=dayHours+'h';$('nightHours').textContent=nightHours+'h';$('dayDays').textContent=dayDays+'일 근무';$('nightDays').textContent=nightDays+'일 근무';$('unknownDays').textContent='미등록 '+(last.getDate()-work-off-recovery)+'일';$('summaryTitle').textContent=`${view.getMonth()+1}월 굥 근무 현황`;
 $('selectedTitle').textContent=ko(parse(selected))+(holidayNames[selected]?' · '+holidayNames[selected]:'');$('selectedTitle').classList.toggle('holidayTitle',!!holidayNames[selected]||parse(selected).getDay()===0);const v=data[selected]||{},box=$('detailBody');box.replaceChildren();
 const dateKey=selected,hasShift=!!labels[v.wifeShift];
 if(filter!=='schedule'&&hasShift){
  const value=labels[v.wifeShift]+' · '+time(v.wifeShift,v.wifeMode||'base')+(shifts[v.wifeShift]?' · '+(v.wifeMode==='noOt'?'8시간 (잔업 없음)':'12시간'):'');
  box.append(detailRow('굥 근무',value,v.wifeShift,()=>openShiftEditor(dateKey),()=>removeEntry(dateKey,'shift')));
 }
 if(filter!=='work'){
  for(const item of eventsFor(dateKey)){const person=eventFields[item.person][0];box.append(detailRow(person+' 일정',eventLabel(item.text,item.time),item.person,()=>openEditor(item),()=>removeEvent(item)));}
 }
 if(!box.childElementCount)box.append(el('p','small detailEmpty',filter==='work'?'등록된 근무 없음':filter==='schedule'?'등록된 일정 없음':'등록된 일정 및 근무 없음'));

}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{filter=b.dataset.view;render()};
async function save(changes){if(demo){const latest=JSON.parse(localStorage.getItem(storageKey)||'{}'),offDates=newOffDates(changes,k=>latest[k]);for(const [k,patch] of changes)latest[k]={...latest[k],...patch};localStorage.setItem(storageKey,JSON.stringify(latest));data=latest;render();notificationController.recordDemo(offDates.map(k=>offAlert(k,Date.now())));return}if(!user||!remote)throw new Error('로그인 후 저장할 수 있습니다.');await remote.save(changes)}
function runForm(form,fn){form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button[type=submit]');b.disabled=true;try{await fn()}catch(err){alert('처리하지 못했습니다: '+err.message)}finally{b.disabled=false}})}
$('prev').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1,12);selected=key(view);render()};$('next').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1,12);selected=key(view);render()};$('today').onclick=()=>{selected=today();view=parse(selected);render()};$('statsPrev').onclick=$('prev').onclick;$('statsNext').onclick=$('next').onclick;
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
function weekRender(){if(!$('weekDate').value)return;const start=sunday(parse($('weekDate').value)),shift=$('weekShift').value; $('weekRange').textContent=ko(start)+' ~ '+ko(add(start,6));const rows=$('weekRows');rows.replaceChildren();for(let i=0;i<7;i++){const mode=weekModes[i],r=el('div','weekrow'),desc=el('div');desc.append(el('b','',ko(add(start,i))),el('small','',mode==='off'?'휴무':mode==='recovery'?'야빠':time(shift,mode)));const choices=el('div','weekchoices');for(const [val,txt] of [['noOt','잔업 없음'],['off','휴무'],['recovery','야빠']]){const lab=el('label','checkline');const check=el('input');check.type='checkbox';check.checked=mode===val;check.setAttribute('aria-label',ko(add(start,i))+' '+txt);check.onchange=()=>{weekModes[i]=check.checked?val:'base';weekRender()};lab.append(check,el('span','',txt));choices.append(lab)}r.append(desc,choices);rows.append(r)}$('weekTotal').textContent=`예정 근무 ${weekModes.reduce((a,v)=>a+(v==='base'?12:v==='noOt'?8:0),0)}시간 · 휴무 ${weekModes.filter(v=>v==='off').length}일 · 야빠 ${weekModes.filter(v=>v==='recovery').length}일`;}
$('weekOpen').onclick=()=>{if(filter==='schedule'){filter='all';render()}$('weekDate').value=selected;$('weekShift').value='day';weekModes=Array(7).fill('base');weekRender();$('weekly').showModal()};$('weekDate').onchange=()=>{weekModes=Array(7).fill('base');weekRender()};$('weekShift').onchange=weekRender;$('singleWorkOpen').onclick=()=>{const k=$('weekDate').value;if(!k)return;$('weekly').close();selected=k;view=parse(k);render();openShiftEditor(k)};
runForm($('weekForm'),async()=>{const start=sunday(parse($('weekDate').value)),shift=$('weekShift').value;await save(weekModes.map((mode,i)=>[key(add(start,i)),{wifeShift:['off','recovery'].includes(mode)?mode:shift,wifeMode:mode==='noOt'?'noOt':'base'}]));selected=key(start);view=start;render();$('weekly').close()});
function editTime(){const s=$('wifeShift').value;$('wifeModeWrap').hidden=!shifts[s];$('editTime').textContent=time(s,$('wifeMode').checked?'noOt':'base')}
let editingEvent=null;
function eventLimit(){$('eventMemo').maxLength=eventFields[$('editPerson').value][2]}
function openEditor(item=null){
 if(!eventReady){alert('일정 연결을 확인하세요.');return}editingEvent=item;
 $('editDate').value=item?.date||selected;$('editPerson').value=item?.person||(user?.uid==='mJxaWSewoEgbS5yBpQrNJEwmUr33'?'wife':'husband');
 $('editDate').disabled=false;$('editPerson').disabled=false;$('eventMemo').readOnly=false;$('eventTime').readOnly=false;
 $('editTitle').textContent=item?'일정 수정':'일정 등록';$('eventMemo').value=item?.text||'';$('eventTime').value=item?.time||'';$('eventHint').textContent=item?'등록 대상, 날짜, 시간, 내용을 수정할 수 있습니다.':'새 일정은 기존 일정에 추가됩니다.';$('editForm').querySelector('button[type=submit]').textContent=item?'수정 저장':'일정 저장';eventLimit();$('editor').showModal();
}
$('addOpen').onclick=()=>{if(filter==='work'){filter='all';render()}openEditor()};$('editPerson').onchange=eventLimit;
runForm($('editForm'),async()=>{const date=$('editDate').value,person=$('editPerson').value,text=$('eventMemo').value.trim(),time=$('eventTime').value.trim();if(!date||!text||!Object.hasOwn(eventFields,person))throw new Error('대상, 날짜와 일정 내용을 입력하세요.');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||key(parse(date))!==date)throw new Error('올바른 날짜를 선택하세요.');if(text.length>eventFields[person][2])throw new Error(eventFields[person][0]+' 일정은 '+eventFields[person][2]+'자까지 작성할 수 있습니다.');if(time.length>40)throw new Error('시간은 40자까지 입력할 수 있습니다.');await changeEvent(editingEvent,editingEvent?'edit':'add',{date,person,text,time});selected=date;view=parse(date);render();$('editor').close()});
function openShiftEditor(k=selected){editKey=k;const v=data[editKey]||{};$('shiftTitle').textContent=ko(parse(editKey))+' 굥 근무 '+(labels[v.wifeShift]?'수정':'등록');$('wifeShift').value=v.wifeShift||'';$('wifeMode').checked=v.wifeMode==='noOt';editTime();$('shiftEditor').showModal()}
$('wifeShift').onchange=editTime;$('wifeMode').onchange=editTime;
runForm($('shiftForm'),async()=>{const shift=$('wifeShift').value;await save([[editKey,{wifeShift:shift,wifeMode:shifts[shift]&&$('wifeMode').checked?'noOt':'base'}]]);$('shiftEditor').close();render()});
// Legacy shared text remains visible as one independently removable memo.
const noteKey='jangyeom-demo-shared-note',itemsKey='jangyeom-demo-memo-items-v2';
let noteUnsub=null,itemsUnsub=null,noteLegacy='',memoItems=[],legacyReady=false,itemsReady=false;
const noteInput=$('noteText'),noteButton=$('noteForm').querySelector('button[type=submit]');
function resetNote(){noteLegacy='';memoItems=[];legacyReady=itemsReady=false;noteInput.value='';renderNotes()}
function receiveNote(value){noteLegacy=typeof value==='string'?value:'';legacyReady=true;renderNotes()}
function receiveItems(items){memoItems=items;itemsReady=true;renderNotes()}
function readDemoItems(){try{return JSON.parse(localStorage.getItem(itemsKey)||'[]')}catch{return []}}
function renderNotes(){const ready=legacyReady&&itemsReady;noteInput.disabled=noteButton.disabled=!ready;const list=$('noteList');list.replaceChildren();const entries=[...memoItems.slice().reverse(),...(noteLegacy.trim()?[{id:'legacy',text:noteLegacy}]:[])];$('noteCount').textContent=entries.length+'개';$('noteStatus').textContent=ready?'실시간 공유':'메모 연결 중';if(ready&&!entries.length)list.append(el('p','small','등록된 메모가 없습니다.'));for(const item of entries){const row=el('div','memoRow'),text=el('span','memoContent',item.text),del=el('button','memoDelete','×');del.type='button';del.setAttribute('aria-label',item.text+' 메모 삭제');del.disabled=!ready;del.onclick=async()=>{if(!confirm('이 메모를 삭제할까요?'))return;del.disabled=true;try{if(demo){if(item.id==='legacy'){if((localStorage.getItem(noteKey)||'')!==item.text)throw new Error('메모가 변경됐습니다.');localStorage.setItem(noteKey,'');receiveNote('')}else{const next=readDemoItems().filter(x=>x.id!==item.id);localStorage.setItem(itemsKey,JSON.stringify(next));receiveItems(next)}}else{if(!user||!remote)throw new Error('로그인 후 삭제하세요.');if(item.id==='legacy')await remote.saveNote('',item.text);else await remote.deleteMemo(item.id)}}catch(e){alert('메모 삭제 실패: '+e.message)}finally{del.disabled=false}};row.append(text,del);list.append(row)}}
runForm($('noteForm'),async()=>{if(!legacyReady||!itemsReady)throw new Error('메모 연결을 확인하세요.');const value=noteInput.value.trim();if(!value)return;if(value.length>5000)throw new Error('메모가 너무 깁니다.');if(demo){const next=[...readDemoItems(),{id:crypto.randomUUID(),text:value}];localStorage.setItem(itemsKey,JSON.stringify(next));receiveItems(next)}else{if(!user||!remote)throw new Error('로그인 후 등록하세요.');await remote.addMemo(value)}noteInput.value=''});
// v3.5: existing fonts plus original Ownglyph files stored only on this device.
const themeKey='jangyeom-theme-v2',fontKey='jangyeom-font-v1';
const fontCatalog=Object.freeze({gowun:'gowun.ttf',nanum:'nanum.woff2',jua:'jua.ttf',dongle:'dongle.ttf',gaegu:'gaegu.ttf',poor:'poor.ttf',yeon:'yeon.ttf',single:'single.ttf',pretendard:'pretendard.woff2',gamja:'gamja.ttf'});
const deviceFonts=Object.freeze({
 'own-bbang':{name:'온글잎 빵빵또박체',sha:'9830db5b0770138a1d02d1c083766a189b652845d5859d728716988a27bbe7c6'},
 'own-arumong':{name:'온글잎 아르몽체',sha:'b995a63f5884a6d13e1770c23f8c28e98eb7ab1c3771f9f47795816584eb58cc'}
});
const isDeviceFont=k=>Object.prototype.hasOwnProperty.call(deviceFonts,k);
let fontDB;
function getFontDB(){
 if(fontDB)return fontDB;
 fontDB=new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(new Error('이 기기에서 파일 저장소를 지원하지 않습니다.'));return}
  const req=indexedDB.open('jangyeom-device-fonts',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('fonts'))req.result.createObjectStore('fonts')};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();fontDB=null};resolve(db)};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('다른 앱 창을 닫고 다시 시도해 주세요.'));
 });fontDB.catch(()=>{fontDB=null});return fontDB;
}
async function fontStoreRequest(method,key){
 const db=await getFontDB();return new Promise((resolve,reject)=>{
  const req=db.transaction('fonts','readonly').objectStore('fonts')[method](...(key===undefined?[]:[key]));
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function storeDeviceFont(k,file){
 const db=await getFontDB();return new Promise((resolve,reject)=>{
  const tx=db.transaction('fonts','readwrite');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('파일 저장 실패'));
  tx.objectStore('fonts').put(file,k);
 });
}
async function refreshDeviceOptions(){
 let keys=[];try{keys=await fontStoreRequest('getAllKeys')}catch{}
 for(const [k,v] of Object.entries(deviceFonts)){const o=$('fontChoice').querySelector('option[value="'+k+'"]');o.disabled=!keys.includes(k);o.textContent=v.name+(o.disabled?' (미등록)':'')}
 return keys;
}
const root=document.documentElement,fontFallback="system-ui,-apple-system,'Malgun Gothic',sans-serif";
const loadedFonts=new Map();let fontRevision=0,selectedTheme='gray',selectedFont='system';
function readSetting(k,fallback){try{return localStorage.getItem(k)||fallback}catch{return fallback}}
function saveSettings(){try{localStorage.setItem(themeKey,selectedTheme);localStorage.setItem(fontKey,selectedFont);return true}catch{return false}}
function applyTheme(value){selectedTheme=['gray','blue','beige'].includes(value)?value:'gray';root.dataset.theme=selectedTheme;for(const b of document.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===selectedTheme))}
function fontTimeout(p,ms){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('font timeout')),ms)})]).finally(()=>clearTimeout(timer))}
function loadLocalFont(key){
 if(loadedFonts.has(key))return loadedFonts.get(key);
 const family=`CoupleFont-${key}`;
 const promise=(async()=>{
  if(!document.fonts||!window.FontFace)throw new Error('font API unavailable');
  let source;
  if(isDeviceFont(key)){const file=await fontStoreRequest('get',key);if(!file)throw new Error('폰트를 먼저 등록하세요.');source=await file.arrayBuffer()}
  else{const url=new URL(`./fonts/${fontCatalog[key]}?v=1`,import.meta.url).href;source=`url("${url}")`}
  const face=new FontFace(family,source,{style:'normal',weight:'400'});
  await fontTimeout(face.load(),30000);
  document.fonts.add(face);
  if(face.status!=='loaded')throw new Error('font decode failed');
  return family;
 })();
 loadedFonts.set(key,promise);promise.catch(()=>loadedFonts.delete(key));return promise;
}
async function applyFont(value){
 selectedFont=(Object.prototype.hasOwnProperty.call(fontCatalog,value)||isDeviceFont(value))?value:'system';const revision=++fontRevision,choice=$('fontChoice'),status=$('fontStatus');choice.value=selectedFont;
 if(selectedFont==='system'){root.dataset.font='system';root.style.removeProperty('--app-font');status.textContent='기본 글씨체 적용됨';return true}
 const key=selectedFont;status.textContent='앱 전용 글씨체 불러오는 중…';
 try{
  const family=await loadLocalFont(key);if(revision!==fontRevision)return false;
  root.style.setProperty('--app-font',`"${family}",${fontFallback}`);root.dataset.font=key;
  status.textContent='달력·근무·일정 글씨체 적용됨 (앱 전용 폰트)';return true;
 }catch(error){if(revision!==fontRevision)return false;status.textContent=isDeviceFont(key)?'이 기기에 폰트 파일을 다시 등록해 주세요.':'글씨체를 불러오지 못했습니다. fonts 폴더 배포와 인터넷 연결을 확인해 주세요.';console.warn('Local font load failed',key,error);return false}
}
applyTheme(readSetting(themeKey,'gray'));
const initialFont=readSetting(fontKey,'system');
refreshDeviceOptions().then(keys=>{if(!fontRevision)applyFont(isDeviceFont(initialFont)&&!keys.includes(initialFont)?'system':initialFont)});
$('localFontFiles').addEventListener('change',async e=>{
 const input=e.target,files=Array.from(input.files||[]),msg=$('localFontStatus');if(!files.length)return;
 input.disabled=true;const ok=[],errors=[];msg.textContent='폰트 확인 및 등록 중…';
 try{
  for(const file of files){
   try{
    if(file.size>30*1024*1024||!file.size)throw new Error('파일 크기가 올바르지 않습니다.');
    const bytes=await file.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    const k=Object.keys(deviceFonts).find(id=>deviceFonts[id].sha===hash);
    if(!k)throw new Error('제공된 온글잎 원본 2종만 등록할 수 있습니다.');
    const face=new FontFace('CoupleFont-check',bytes,{style:'normal',weight:'400'});await fontTimeout(face.load(),30000);
    await storeDeviceFont(k,file);ok.push(k);
   }catch(err){errors.push(file.name+': '+err.message)}
  }
  await refreshDeviceOptions();
  if(ok.length){pendingValue=ok.at(-1);pendingFont=applyFont(pendingValue);const applied=await pendingFont;if(applied)saveSettings()}
  msg.textContent=[ok.length?ok.length+'개 등록 완료. 이 기기에 저장되었습니다.':'',...errors].filter(Boolean).join(' · ');
 }finally{input.disabled=false;input.value=''}
});
$('themeOpen').onclick=()=>{$('settingsStatus').textContent='';$('themeDialog').showModal()};
for(const b of document.querySelectorAll('[data-theme-choice]'))b.onclick=()=>{applyTheme(b.dataset.themeChoice);saveSettings();$('settingsStatus').textContent='테마 변경됨'};
let pendingFont=null,pendingValue=null;
$('fontChoice').addEventListener('change',e=>{pendingValue=e.target.value;pendingFont=applyFont(pendingValue);saveSettings();$('settingsStatus').textContent=''});
$('settingsApply').onclick=async()=>{const button=$('settingsApply');button.disabled=true;applyTheme(selectedTheme);const value=$('fontChoice').value;const pending=pendingFont&&pendingValue===value?pendingFont.then(ok=>ok||applyFont(value)):applyFont(value);pendingFont=null;pendingValue=null;const saved=saveSettings();$('settingsStatus').textContent='설정 적용 중…';try{const ok=await pending;if(ok&&saved){$('settingsStatus').textContent='설정 저장 완료';$('themeDialog').close()}else $('settingsStatus').textContent=!saved?'기기 저장소를 사용할 수 없습니다. 현재 화면에만 반영됩니다.':'선택값은 저장되었습니다. 앱 전용 폰트 파일을 확인한 뒤 다시 적용해 주세요.'}finally{button.disabled=false}};
window.addEventListener('online',()=>{if(selectedFont!=='system')applyFont(selectedFont)});

// v3.5: two fixed towns, current model conditions + seven-day forecast.
const weatherLocations=[{name:'군산',lat:35.968,lon:126.7369},{name:'장항(서천군)',lat:36.010499,lon:126.700205}];
const weatherCacheKey='jangyeom-weather-v1',weatherTTL=30*60*1000;
let weatherSnapshot=null,weatherPending=null;
function weatherText(code,day=true){
 if(code===0)return [day?'☀️':'🌙','맑음'];
 if(code===1||code===2)return ['🌤️','구름 조금'];
 if(code===3)return ['☁️','흐림'];
 if(code===45||code===48)return ['🌫️','안개'];
 if([51,53,55,56,57].includes(code))return ['🌦️','이슬비'];
 if([61,63,65,66,67,80,81,82].includes(code))return ['🌧️','비'];
 if([71,73,75,77,85,86].includes(code))return ['❄️','눈'];
 if([95,96,99].includes(code))return ['⛈️','뇌우'];
 return ['—','정보 없음'];
}
const tempText=n=>typeof n==='number'&&Number.isFinite(n)?Math.round(n)+'°':'—';
const rainText=n=>typeof n==='number'&&Number.isFinite(n)?Math.round(n)+'%':'—';
const dateShort=s=>s.slice(5).replace('-','/');
function validWeather(d){return Array.isArray(d)&&d.length===2&&d.every(w=>w&&typeof w.current?.time==='string'&&typeof w.current.temperature_2m==='number'&&Array.isArray(w.daily?.time)&&w.daily.time.length===7&&['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max'].every(k=>Array.isArray(w.daily[k])&&w.daily[k].length===7))}
function renderWeather(snapshot,stale=false){
 const {data:results,savedAt}=snapshot, cards=$('weatherCards'),forecasts=$('weatherForecast');cards.replaceChildren();forecasts.replaceChildren();
 results.forEach((w,i)=>{
  const loc=weatherLocations[i],c=w.current,d=w.daily,[icon,description]=weatherText(c.weather_code,c.is_day!==0);
  const place=el('article','weatherPlace');place.append(el('strong','weatherCity',loc.name));
  const current=el('div','weatherCurrent'),symbol=el('span','weatherSymbol',icon),reading=el('strong','weatherTemp',tempText(c.temperature_2m));symbol.setAttribute('aria-hidden','true');current.append(symbol,reading);place.append(current,el('div','weatherCondition',description),el('div','weatherRange','최저 '+tempText(d.temperature_2m_min[0])+' · 최고 '+tempText(d.temperature_2m_max[0])),el('div','weatherRain','오늘 강수확률 '+rainText(d.precipitation_probability_max[0])));cards.append(place);
  const group=el('div','weatherForecastGroup'),table=el('div','weatherForecastGrid');group.append(el('strong','weatherForecastCity',loc.name));group.append(table);
  d.time.forEach((date,j)=>{const [em,word]=weatherText(d.weather_code[j]),cell=el('div','weatherDay');cell.setAttribute('aria-label',date+' '+word+' 최저 '+tempText(d.temperature_2m_min[j])+' 최고 '+tempText(d.temperature_2m_max[j])+' 강수확률 '+rainText(d.precipitation_probability_max[j]));cell.append(el('small','weatherDate',j===0?'오늘':dateShort(date)),el('span','weatherDayIcon',em),el('b','weatherHi',tempText(d.temperature_2m_max[j])),el('span','weatherLow',tempText(d.temperature_2m_min[j])),el('small','weatherProb',rainText(d.precipitation_probability_max[j])));table.append(cell)});
  forecasts.append(group);
 });
 $('weatherDetails').hidden=false;
 const when=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(savedAt));
 $('weatherStatus').textContent=(stale?'저장된 예보 · ':'갱신 ')+when+' · 기상 모델 예보';
}
async function refreshWeather(force=false){
 if(weatherPending)return weatherPending;
 if(!force&&weatherSnapshot&&Date.now()-weatherSnapshot.savedAt<weatherTTL)return;
 const button=$('weatherRefresh');button.disabled=true;
 weatherPending=(async()=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const params=new URLSearchParams({latitude:weatherLocations.map(l=>l.lat).join(','),longitude:weatherLocations.map(l=>l.lon).join(','),current:'temperature_2m,weather_code,is_day',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'Asia/Seoul',forecast_days:'7',temperature_unit:'celsius'});
   const res=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:controller.signal,cache:'no-store'});if(!res.ok)throw new Error('날씨 응답 실패');
   const results=await res.json();if(!validWeather(results))throw new Error('예보 데이터 오류');
   weatherSnapshot={data:results,savedAt:Date.now()};renderWeather(weatherSnapshot);
   try{localStorage.setItem(weatherCacheKey,JSON.stringify(weatherSnapshot))}catch{}
  }catch(err){
   if(weatherSnapshot)renderWeather(weatherSnapshot,true);
   else{$('weatherCards').replaceChildren();for(const loc of weatherLocations){const item=el('div','weatherPlace');item.append(el('strong','weatherCity',loc.name),el('p','small','날씨 확인 불가'));$('weatherCards').append(item)}$('weatherStatus').textContent='인터넷 연결 후 새로고침해 주세요.'}
  }finally{clearTimeout(timeout);button.disabled=false}
 })();
 try{await weatherPending}finally{weatherPending=null}
}
try{const stored=JSON.parse(localStorage.getItem(weatherCacheKey)||'null');if(stored&&Number.isFinite(stored.savedAt)&&validWeather(stored.data)){weatherSnapshot=stored;renderWeather(stored,Date.now()-stored.savedAt>=weatherTTL)}}catch{}
$('weatherRefresh').onclick=()=>refreshWeather(true);
refreshWeather();setInterval(()=>{if(document.visibilityState==='visible')refreshWeather()},weatherTTL);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshWeather()});
window.addEventListener('online',()=>refreshWeather(true));

let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});window.addEventListener('appinstalled',()=>{$('install').hidden=true;installPrompt=null});if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('install').hidden=true;
$('install').onclick=async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt();await p.userChoice}else alert('안드로이드: Chrome 메뉴 → 홈 화면에 추가 또는 앱 설치\n아이폰: Safari 공유 버튼 → 홈 화면에 추가\nPC: Chrome 또는 Edge 메뉴 → 앱 설치')};
const stickerController=initStickers({demo,setPage,getPage:()=>page});
const notificationController=initNotifications({demo,onOpenDate:date=>{selected=date;view=parse(date);filter='all';setPage('schedule');render();$('detail').scrollIntoView({block:'start',behavior:'smooth'})}});
if(demo){receiveNote(localStorage.getItem(noteKey)||'');receiveItems(readDemoItems());window.addEventListener('storage',e=>{if(e.key===noteKey)receiveNote(e.newValue);if(e.key===itemsKey)receiveItems(readDemoItems())});showPhoto(localStorage.getItem(photoKey));try{data=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{data={}}receiveEvents(Object.values(readEvents()));window.addEventListener('storage',e=>{if(e.key===eventStore)receiveEvents(Object.values(readEvents()))});$('app').hidden=false;$('account').hidden=true;status('체험 모드 · 이 기기에만 저장 (실시간 공유 미연결)');render();window.addEventListener('storage',e=>{if(e.key===storageKey){data=JSON.parse(e.newValue||'{}');render()}})}else{try{const [{initializeApp},a,f]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);const app=initializeApp(firebaseConfig),auth=a.getAuth(app),db=f.getFirestore(app),col=f.collection(db,'coupleDays');remote={...eventActions(f,db,col),addMemo:text=>f.addDoc(f.collection(db,'coupleMemoItems'),{text,createdAt:f.serverTimestamp()}),deleteMemo:id=>f.deleteDoc(f.doc(db,'coupleMemoItems',id)),saveNote:(value,original)=>f.runTransaction(db,async tx=>{const ref=f.doc(db,'coupleNotes','main');const snap=await tx.get(ref);if((snap.data()?.text||'')!==original)throw new Error('다른 기기에서 변경된 메모입니다. 최신 메모를 확인하세요.');tx.set(ref,{text:value})}),savePhoto:src=>f.setDoc(f.doc(db,'coupleProfile','main'),{photo:src}),save:changes=>saveDaysWithAlerts(f,db,col,changes)};runForm($('login'),async()=>{await a.signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('password').value=''});$('account').onclick=()=>{if(user&&confirm('로그아웃할까요?'))a.signOut(auth).catch(e=>alert(e.message))};a.onAuthStateChanged(auth,u=>{notificationController.disconnect();stickerController.disconnect();if(unsub){unsub();unsub=null}if(photoUnsub){photoUnsub();photoUnsub=null}if(noteUnsub){noteUnsub();noteUnsub=null}if(itemsUnsub){itemsUnsub();itemsUnsub=null}if(eventUnsub){eventUnsub();eventUnsub=null}eventItems={};eventReady=false;eventError=false;resetNote();showPhoto(null);setPage('home');user=u;data={};$('app').hidden=true;$('auth').hidden=!!u;$('account').hidden=!u;$('account').textContent='로그아웃';if(!u){status('로그인 필요');return}stickerController.connect(f,db);notificationController.connect(f,db,u.uid);status('실시간 일정 연결 중');eventUnsub=f.onSnapshot(f.collection(db,'coupleEvents'),snap=>{receiveEvents(snap.docs.map(d=>({id:d.id,...d.data()})))},err=>{eventReady=false;eventError=true;status('추가 일정 연결 실패: Firebase 보안 규칙 확인',true);console.warn(err)});noteUnsub=f.onSnapshot(f.doc(db,'coupleNotes','main'),snap=>receiveNote(snap.data()?.text),err=>{legacyReady=false;renderNotes();$('noteStatus').textContent='메모 연결 실패: 보안 규칙 및 연결 확인';console.warn(err)});itemsUnsub=f.onSnapshot(f.collection(db,'coupleMemoItems'),snap=>{const items=snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:'estimate'})}));items.sort((a,b)=>(a.createdAt?.toMillis()||0)-(b.createdAt?.toMillis()||0)||a.id.localeCompare(b.id));receiveItems(items)},err=>{itemsReady=false;renderNotes();$('noteStatus').textContent='메모 연결 실패: 보안 규칙 및 연결 확인';console.warn(err)});photoUnsub=f.onSnapshot(f.doc(db,'coupleProfile','main'),snap=>showPhoto(snap.data()?.photo),err=>{showPhoto(null);console.warn('사진 연결 실패',err)});unsub=f.onSnapshot(col,{includeMetadataChanges:true},snap=>{data={};snap.forEach(d=>data[d.id]=d.data());$('app').hidden=false;status(eventError?'추가 일정 연결 실패: Firebase 보안 규칙 확인':snap.metadata.fromCache?'오프라인 캐시 · 연결 확인 중':eventReady?'실시간 공유 연결됨':'추가 일정 연결 확인 중',eventError);render()},err=>{data={};$('app').hidden=true;status('일정 접근 실패: '+err.message,true)})})}catch(e){status('Firebase 연결 실패: '+e.message,true)}}
// Service worker update is managed by the early bootstrap in index.html.
