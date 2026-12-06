import {firebaseConfig} from './config.js';
const $=id=>document.getElementById(id);
const labels={day:'주간',evening:'오후',night:'야간',off:'휴무',recovery:'야빠'};
const shifts={day:{base:['07:00','19:00',0],noOt:['07:00','15:00',0]},evening:{base:['07:00','19:00',0],noOt:['15:00','23:00',0]},night:{base:['19:00','07:00',1],noOt:['23:00','07:00',1]}};
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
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
const eventLabel=(text,when='')=>[when,String(text).replace(/\s+/g,' ').trim()].filter(Boolean).join(' ');
function detailRow(title,value,cls,onEdit,onDelete){
 const row=el('div','detailRow '+cls),content=el('div','detailValue',value),actions=el('div','entryActions');
 const edit=el('button','ghost entryEdit','수정');edit.type='button';edit.setAttribute('aria-label',title+' 수정');edit.onclick=onEdit;
 const del=el('button','entryDelete','삭제');del.type='button';del.setAttribute('aria-label',title+' 삭제');del.onclick=async()=>{if(del.disabled)return;del.disabled=edit.disabled=true;try{await onDelete()}finally{del.disabled=edit.disabled=false}};
 actions.append(edit,del);row.append(content,actions);return row;
}
async function removeEntry(k,kind){
 const isShift=kind==='shift',entry=isShift?'굥 근무':eventFields[kind][0]+' 일정';
 if(!confirm(ko(parse(k))+' '+entry+'을(를) 삭제할까요?'+(isShift?' 휴무가 아닌 미등록 상태로 변경됩니다.':'')))return;
 const patch=isShift?{wifeShift:'',wifeMode:'base'}:{[eventFields[kind][1]]:'',[timeFields[kind]]:''};
 try{await save([[k,patch]]);render()}catch(err){alert('삭제하지 못했습니다: '+err.message)}
}
function setPage(value){page=value;for(const screen of document.querySelectorAll('[data-screen]'))screen.hidden=screen.dataset.screen!==page;for(const b of document.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page));window.scrollTo(0,0)}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>setPage(b.dataset.page);
function render(){
 $('month').textContent=$('statsMonth').textContent=`${view.getFullYear()}년 ${view.getMonth()+1}월`;
 const first=new Date(view.getFullYear(),view.getMonth(),1,12),start=sunday(first),last=new Date(view.getFullYear(),view.getMonth()+1,0,12),count=Math.ceil((first.getDay()+last.getDate())/7)*7;
 const cal=$('calendar');cal.replaceChildren();const rows=$('monthRows');rows.replaceChildren();let work=0,off=0,recovery=0,hours=0,dayHours=0,nightHours=0,dayDays=0,nightDays=0;
 // Registration actions stay available in every calendar filter; the page tabs control panel visibility.
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===filter));
 for(let i=0;i<count;i++){
  const d=add(start,i),k=key(d),v=data[k]||{},within=d.getMonth()===view.getMonth(),shift=v.wifeShift,mode=v.wifeMode||'base';
  const b=el('button',`cell ${within?'':'other'} ${selected===k?'selected':''} ${k===today()?'isToday':''} ${d.getDay()===0?'sun':d.getDay()===6?'sat':''}`);b.type='button';const descriptions=[ko(d)];b.setAttribute('aria-pressed',String(selected===k));const head=el('span','cellhead');head.append(el('span','num',d.getDate()));b.append(head);
  if(shift&&labels[shift]&&filter!=='schedule'){const label=labels[shift],badge=el('span','shiftmini '+shift,label);head.append(badge);descriptions.push(label);if(shifts[shift]&&mode==='noOt'){b.append(el('span','otmini '+shift,'(잔업없음)'));descriptions.push('잔업 없음')}}
  if(filter!=='work'){for(const [cls,[person,field]] of Object.entries(eventFields)){if(v[field]){const label=eventLabel(v[field],v[timeFields[cls]]);const t=el('span','tag '+cls+' eventtag',label);t.title=label;b.append(t);descriptions.push(person+' '+label)}}}
  b.setAttribute('aria-label',descriptions.join(' / '));
  b.onclick=()=>{selected=k;view=parse(k);render()};cal.append(b);
  if(within){if(shift==='off')off++;else if(shift==='recovery')recovery++;else if(shifts[shift]){const n=mode==='noOt'?8:12;work++;hours+=n;if(shift==='night'){nightHours+=n;nightDays++}else{dayHours+=n;dayDays++}}
   {const r=el('button','monthrow');r.type='button';r.append(el('span','',ko(d)),el('span','shiftpill '+(shift||''),labels[shift]||'미정'),el('span','',time(shift,mode)),el('span','hourscol',shifts[shift]?(mode==='noOt'?'8h':'12h'):'—'));r.onclick=()=>{selected=k;render();openShiftEditor()};rows.append(r)}
  }
 }
 $('workDays').textContent=work+'일';$('offDays').textContent='휴무 '+off+'일';$('recoveryDays').textContent='야빠 '+recovery+'일';$('hours').textContent=hours+'h';$('dayHours').textContent=dayHours+'h';$('nightHours').textContent=nightHours+'h';$('dayDays').textContent=dayDays+'일 근무';$('nightDays').textContent=nightDays+'일 근무';$('unknownDays').textContent='미등록 '+(last.getDate()-work-off-recovery)+'일';$('summaryTitle').textContent=`${view.getMonth()+1}월 굥 근무 현황`;
 $('selectedTitle').textContent=ko(parse(selected));const v=data[selected]||{},box=$('detailBody');box.replaceChildren();
 const dateKey=selected,hasShift=!!labels[v.wifeShift];
 if(filter!=='schedule'&&hasShift){
  const value=labels[v.wifeShift]+' · '+time(v.wifeShift,v.wifeMode||'base')+(shifts[v.wifeShift]?' · '+(v.wifeMode==='noOt'?'8시간 (잔업 없음)':'12시간'):'');
  box.append(detailRow('굥 근무',value,v.wifeShift,()=>openShiftEditor(dateKey),()=>removeEntry(dateKey,'shift')));
 }
 if(filter!=='work'){
  for(const [cls,[person,field]] of Object.entries(eventFields)){
   if(!String(v[field]||'').trim())continue;
   box.append(detailRow(person+' 일정',eventLabel(v[field],v[timeFields[cls]]),cls,()=>openEditor(cls,dateKey,true),()=>removeEntry(dateKey,cls)));
  }
 }
 if(!box.childElementCount)box.append(el('p','small detailEmpty',filter==='work'?'등록된 근무 없음':filter==='schedule'?'등록된 일정 없음':'등록된 일정 및 근무 없음'));

}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{filter=b.dataset.view;render()};
async function save(changes){if(demo){const latest=JSON.parse(localStorage.getItem(storageKey)||'{}');for(const [k,patch] of changes)latest[k]={...latest[k],...patch};localStorage.setItem(storageKey,JSON.stringify(latest));data=latest;render();return}if(!user||!remote)throw new Error('로그인 후 저장할 수 있습니다.');await remote.save(changes)}
function runForm(form,fn){form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('button[type=submit]');b.disabled=true;try{await fn()}catch(err){alert('처리하지 못했습니다: '+err.message)}finally{b.disabled=false}})}
$('prev').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1,12);selected=key(view);render()};$('next').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1,12);selected=key(view);render()};$('today').onclick=()=>{selected=today();view=parse(selected);render()};$('statsPrev').onclick=$('prev').onclick;$('statsNext').onclick=$('next').onclick;
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
function weekRender(){if(!$('weekDate').value)return;const start=sunday(parse($('weekDate').value)),shift=$('weekShift').value; $('weekRange').textContent=ko(start)+' ~ '+ko(add(start,6));const rows=$('weekRows');rows.replaceChildren();for(let i=0;i<7;i++){const mode=weekModes[i],r=el('div','weekrow'),desc=el('div');desc.append(el('b','',ko(add(start,i))),el('small','',mode==='off'?'휴무':mode==='recovery'?'야빠':time(shift,mode)));const choices=el('div','weekchoices');for(const [val,txt] of [['noOt','잔업 없음'],['off','휴무'],['recovery','야빠']]){const lab=el('label','checkline');const check=el('input');check.type='checkbox';check.checked=mode===val;check.setAttribute('aria-label',ko(add(start,i))+' '+txt);check.onchange=()=>{weekModes[i]=check.checked?val:'base';weekRender()};lab.append(check,el('span','',txt));choices.append(lab)}r.append(desc,choices);rows.append(r)}$('weekTotal').textContent=`예정 근무 ${weekModes.reduce((a,v)=>a+(v==='base'?12:v==='noOt'?8:0),0)}시간 · 휴무 ${weekModes.filter(v=>v==='off').length}일 · 야빠 ${weekModes.filter(v=>v==='recovery').length}일`;}
$('weekOpen').onclick=()=>{if(filter==='schedule'){filter='all';render()}$('weekDate').value=selected;$('weekShift').value='day';weekModes=Array(7).fill('base');weekRender();$('weekly').showModal()};$('weekDate').onchange=()=>{weekModes=Array(7).fill('base');weekRender()};$('weekShift').onchange=weekRender;$('singleWorkOpen').onclick=()=>{const k=$('weekDate').value;if(!k)return;$('weekly').close();selected=k;view=parse(k);render();openShiftEditor(k)};
runForm($('weekForm'),async()=>{const start=sunday(parse($('weekDate').value)),shift=$('weekShift').value;await save(weekModes.map((mode,i)=>[key(add(start,i)),{wifeShift:['off','recovery'].includes(mode)?mode:shift,wifeMode:mode==='noOt'?'noOt':'base'}]));selected=key(start);view=start;render();$('weekly').close()});
function editTime(){const s=$('wifeShift').value;$('wifeModeWrap').hidden=!shifts[s];$('editTime').textContent=time(s,$('wifeMode').checked?'noOt':'base')}
let eventOriginal='',timeOriginal='';
function loadEvent(){const k=$('editDate').value;if(!k)return;const [,field,max]=eventFields[$('editPerson').value];eventOriginal=data[k]?.[field]||'';$('eventMemo').maxLength=max;$('eventMemo').value=eventOriginal;timeOriginal=data[k]?.[timeFields[$('editPerson').value]]||'';$('eventTime').value=timeOriginal;}
function openEditor(person=null,k=selected,locked=false){
 $('editDate').value=k;$('editPerson').value=person||(user?.uid==='mJxaWSewoEgbS5yBpQrNJEwmUr33'?'wife':'husband');
 $('editDate').disabled=locked;$('editPerson').disabled=locked;
 $('editTitle').textContent=locked?eventFields[person][0]+(data[k]?.[eventFields[person][1]]?' 일정 수정':' 일정 등록'):'일정 등록 · 수정';
 loadEvent();$('editor').showModal();
}
$('addOpen').onclick=()=>{if(filter==='work'){filter='all';render()}openEditor()};$('editPerson').onchange=loadEvent;$('editDate').onchange=loadEvent;
runForm($('editForm'),async()=>{const k=$('editDate').value,[,field,max]=eventFields[$('editPerson').value],value=$('eventMemo').value.trim(),timeField=timeFields[$('editPerson').value],when=value?$('eventTime').value.trim():'';if(value.length>max||when.length>40)throw new Error('일정 또는 시간이 너무 깁니다.');if(value!==eventOriginal||when!==timeOriginal)await save([[k,{[field]:value,[timeField]:when}]]);selected=k;view=parse(k);render();$('editor').close()});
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
function renderNotes(){const ready=legacyReady&&itemsReady;noteInput.disabled=noteButton.disabled=!ready;const list=$('noteList');list.replaceChildren();const entries=[...(noteLegacy.trim()?[{id:'legacy',text:noteLegacy}]:[]),...memoItems];$('noteCount').textContent=entries.length+'개';$('noteStatus').textContent=ready?'등록·삭제 시 실시간 공유됩니다.':'메모 연결 중';if(ready&&!entries.length)list.append(el('p','small','등록된 메모가 없습니다.'));for(const item of entries){const row=el('div','memoRow'),text=el('span','memoContent',item.text),del=el('button','memoDelete','×');del.type='button';del.setAttribute('aria-label',item.text+' 메모 삭제');del.disabled=!ready;del.onclick=async()=>{if(!confirm('이 메모를 삭제할까요?'))return;del.disabled=true;try{if(demo){if(item.id==='legacy'){if((localStorage.getItem(noteKey)||'')!==item.text)throw new Error('메모가 변경됐습니다.');localStorage.setItem(noteKey,'');receiveNote('')}else{const next=readDemoItems().filter(x=>x.id!==item.id);localStorage.setItem(itemsKey,JSON.stringify(next));receiveItems(next)}}else{if(!user||!remote)throw new Error('로그인 후 삭제하세요.');if(item.id==='legacy')await remote.saveNote('',item.text);else await remote.deleteMemo(item.id)}}catch(e){alert('메모 삭제 실패: '+e.message)}finally{del.disabled=false}};row.append(text,del);list.append(row)}}
runForm($('noteForm'),async()=>{if(!legacyReady||!itemsReady)throw new Error('메모 연결을 확인하세요.');const value=noteInput.value.trim();if(!value)return;if(value.length>5000)throw new Error('메모가 너무 깁니다.');if(demo){const next=[...readDemoItems(),{id:crypto.randomUUID(),text:value}];localStorage.setItem(itemsKey,JSON.stringify(next));receiveItems(next)}else{if(!user||!remote)throw new Error('로그인 후 등록하세요.');await remote.addMemo(value)}noteInput.value=''});
const themeKey='jangyeom-theme-v2';function applyTheme(value){if(!['gray','blue','beige'].includes(value))value='gray';document.documentElement.dataset.theme=value;for(const b of document.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===value));try{localStorage.setItem(themeKey,value)}catch{}}
try{applyTheme(localStorage.getItem(themeKey)||'gray')}catch{applyTheme('gray')}$('themeOpen').onclick=()=>$('themeDialog').showModal();for(const b of document.querySelectorAll('[data-theme-choice]'))b.onclick=()=>{applyTheme(b.dataset.themeChoice);$('themeDialog').close()};
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});window.addEventListener('appinstalled',()=>{$('install').hidden=true;installPrompt=null});if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('install').hidden=true;
$('install').onclick=async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt();await p.userChoice}else alert('안드로이드: Chrome 메뉴 → 홈 화면에 추가 또는 앱 설치\n아이폰: Safari 공유 버튼 → 홈 화면에 추가\nPC: Chrome 또는 Edge 메뉴 → 앱 설치')};
if(demo){receiveNote(localStorage.getItem(noteKey)||'');receiveItems(readDemoItems());window.addEventListener('storage',e=>{if(e.key===noteKey)receiveNote(e.newValue);if(e.key===itemsKey)receiveItems(readDemoItems())});showPhoto(localStorage.getItem(photoKey));try{data=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{data={}}$('app').hidden=false;$('account').hidden=true;status('체험 모드 · 이 기기에만 저장 (실시간 공유 미연결)');render();window.addEventListener('storage',e=>{if(e.key===storageKey){data=JSON.parse(e.newValue||'{}');render()}})}else{try{const [{initializeApp},a,f]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);const app=initializeApp(firebaseConfig),auth=a.getAuth(app),db=f.getFirestore(app),col=f.collection(db,'coupleDays');remote={addMemo:text=>f.addDoc(f.collection(db,'coupleMemoItems'),{text,createdAt:f.serverTimestamp()}),deleteMemo:id=>f.deleteDoc(f.doc(db,'coupleMemoItems',id)),saveNote:(value,original)=>f.runTransaction(db,async tx=>{const ref=f.doc(db,'coupleNotes','main');const snap=await tx.get(ref);if((snap.data()?.text||'')!==original)throw new Error('다른 기기에서 변경된 메모입니다. 최신 메모를 확인하세요.');tx.set(ref,{text:value})}),savePhoto:src=>f.setDoc(f.doc(db,'coupleProfile','main'),{photo:src}),save:async changes=>{const batch=f.writeBatch(db);for(const [k,patch] of changes)batch.set(f.doc(col,k),patch,{merge:true});await batch.commit()}};runForm($('login'),async()=>{await a.signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('password').value=''});$('account').onclick=()=>{if(user&&confirm('로그아웃할까요?'))a.signOut(auth).catch(e=>alert(e.message))};a.onAuthStateChanged(auth,u=>{if(unsub){unsub();unsub=null}if(photoUnsub){photoUnsub();photoUnsub=null}if(noteUnsub){noteUnsub();noteUnsub=null}if(itemsUnsub){itemsUnsub();itemsUnsub=null}resetNote();showPhoto(null);setPage('home');user=u;data={};$('app').hidden=true;$('auth').hidden=!!u;$('account').hidden=!u;$('account').textContent='로그아웃';if(!u){status('로그인 필요');return}status('실시간 일정 연결 중');noteUnsub=f.onSnapshot(f.doc(db,'coupleNotes','main'),snap=>receiveNote(snap.data()?.text),err=>{legacyReady=false;renderNotes();$('noteStatus').textContent='메모 연결 실패: 보안 규칙 및 연결 확인';console.warn(err)});itemsUnsub=f.onSnapshot(f.collection(db,'coupleMemoItems'),snap=>{const items=snap.docs.map(d=>({id:d.id,...d.data()}));items.sort((a,b)=>(a.createdAt?.toMillis()||0)-(b.createdAt?.toMillis()||0)||a.id.localeCompare(b.id));receiveItems(items)},err=>{itemsReady=false;renderNotes();$('noteStatus').textContent='메모 연결 실패: 보안 규칙 및 연결 확인';console.warn(err)});photoUnsub=f.onSnapshot(f.doc(db,'coupleProfile','main'),snap=>showPhoto(snap.data()?.photo),err=>{showPhoto(null);console.warn('사진 연결 실패',err)});unsub=f.onSnapshot(col,{includeMetadataChanges:true},snap=>{data={};snap.forEach(d=>data[d.id]=d.data());$('app').hidden=false;status(snap.metadata.fromCache?'오프라인 캐시 · 연결 확인 중':'실시간 공유 연결됨');render()},err=>{data={};$('app').hidden=true;status('일정 접근 실패: '+err.message,true)})})}catch(e){status('Firebase 연결 실패: '+e.message,true)}}
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
