// Shared decorative stickers, separate from all schedule, memo and photo records.
export const STICKERS=Object.freeze({
 teddy:['🧸','곰인형'],rabbit:['🐰','토끼'],cat:['🐱','고양이'],dog:['🐶','강아지'],
 bear:['🐻','곰'],panda:['🐼','판다'],chick:['🐥','병아리'],fox:['🦊','여우'],
 heart:['❤️','하트'],pinkheart:['🩷','분홍 하트'],hearts:['💕','두 하트'],letter:['💌','러브레터'],
 bow:['🎀','리본'],sparkle:['✨','반짝이'],star:['⭐','별'],moon:['🌙','달'],
 clover:['🍀','행운의 클로버'],tulip:['🌷','튤립'],cherryblossom:['🌸','벚꽃'],daisy:['🌼','꽃'],
 sunflower:['🌻','해바라기'],leaf:['🌿','잎사귀'],cloud:['☁️','구름'],bubble:['🫧','비눗방울'],
 strawberry:['🍓','딸기'],cherry:['🍒','체리'],coffee:['☕','커피'],cake:['🍰','케이크'],
 cupcake:['🧁','컵케이크'],balloon:['🎈','풍선'],gift:['🎁','선물'],rainbow:['🌈','무지개']
});
export const ZONES=Object.freeze({
 photo:{page:'home',label:'우리 사진',x:86,y:15},
 notes:{page:'home',label:'공유 메모장',x:65,y:12},
 weather:{page:'home',label:'우리 동네 날씨',x:62,y:13},
 calendar:{page:'schedule',label:'달력',x:85,y:88},
 detail:{page:'schedule',label:'선택한 날짜',x:78,y:15},
 stats:{page:'stats',label:'근무현황',x:82,y:18}
});
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function stickerData(raw){
 if(!raw||!Object.hasOwn(STICKERS,raw.kind)||!Object.hasOwn(ZONES,raw.zone))return null;
 const {x,y,size,rotation}=raw;
 if(![x,y,size,rotation].every(Number.isInteger)||x<0||x>100||y<0||y>100||size<24||size>64||rotation< -180||rotation>180)return null;
 return {kind:raw.kind,zone:raw.zone,x,y,size,rotation};
}
export function newSticker(kind,zone){
 if(!Object.hasOwn(STICKERS,kind)||!Object.hasOwn(ZONES,zone))return null;
 const z=ZONES[zone];return {kind,zone,x:z.x,y:z.y,size:36,rotation:0};
}
export function initStickers({demo,setPage,getPage}){
 const $=id=>document.getElementById(id), app=$('app'), tools=$('stickerTools'), open=$('stickerOpen'), zoneSelect=$('stickerZone');
 const rack=$('stickerPalette'), options=$('stickerOptions'), size=$('stickerSize'), rotation=$('stickerRotation'), remove=$('stickerRemove'), done=$('stickerDone'), status=$('stickerStatus');
 const layers=new Map(),nodes=new Map(),items=new Map();
 let edit=false,ready=false,busy=false,selected=null,drag=null,draft=null,unsub=null,api=null,epoch=0;
 const storageKey='jangyeom-demo-stickers-v1';
 let connectionText=demo?'체험 모드 · 이 기기에 저장':'스티커 연결 중…', errorText='';
 const zoneForPage=page=>Object.keys(ZONES).find(key=>ZONES[key].page===page)||'photo';
 function statusText(){status.textContent=errorText||(busy?(demo?'저장 중…':'공유 저장 중…'):connectionText)}
 function updateTools(){
  const value=selected&&items.get(selected);const enabled=edit&&ready&&!busy;
  for(const b of rack.querySelectorAll('button'))b.disabled=!enabled||items.size>=60;
  options.hidden=!value;size.disabled=rotation.disabled=remove.disabled=!enabled||!value;
  if(value){size.value=String(value.size);rotation.value=String(value.rotation);$('stickerSizeValue').textContent=value.size+'px';$('stickerRotationValue').textContent=value.rotation+'°'}
  zoneSelect.disabled=busy; statusText();
 }
 function setStyle(node,item){
  const v=Object.assign({},item,draft?.id===node.dataset.stickerId?draft.patch:{});
  for(const [key,val] of Object.entries({'--sx':v.x+'%','--sy':v.y+'%','--ss':v.size+'px','--sr':v.rotation+'deg','--se':Math.ceil(v.size*.72+3)+'px'}))node.style.setProperty(key,val);
 }
 function select(id){selected=items.has(id)?id:null;for(const [key,node] of nodes){node.classList.toggle('selectedSticker',edit&&selected===key);if(edit)node.setAttribute('aria-pressed',String(selected===key));else node.removeAttribute('aria-pressed')}if(selected){const item=items.get(selected);zoneSelect.value=item.zone}updateTools()}
 function setMode(value){
  if(value&&app.hidden)return;
  if(!value&&draft){draft=null;drag=null}
  edit=value;tools.hidden=!edit;document.documentElement.classList.toggle('stickerEditing',edit);
  for(const layer of layers.values())layer.setAttribute('aria-hidden',String(!edit));
  for(const node of nodes.values())node.tabIndex=edit?0:-1;
  if(edit){zoneSelect.value=zoneForPage(getPage());errorText=''}else selected=null;
  select(selected);render();if(edit)zoneSelect.focus({preventScroll:true});
 }
 function ensureLayer(key){
  if(layers.has(key))return layers.get(key);
  const target=document.querySelector('[data-sticker-zone="'+key+'"]');if(!target)return null;
  const layer=document.createElement('div');layer.className='stickerLayer';layer.setAttribute('aria-hidden',String(!edit));layer.dataset.zone=key;target.append(layer);layers.set(key,layer);return layer;
 }
 function render(){
  for(const [id,node] of nodes){if(!items.has(id)){node.remove();nodes.delete(id);if(selected===id){selected=null;draft=null;drag=null}}}
  for(const [id,item] of items){
   const layer=ensureLayer(item.zone);if(!layer)continue;
   let node=nodes.get(id);
   if(!node){
    node=document.createElement('button');node.type='button';node.className='stickerItem';node.dataset.stickerId=id;node.tabIndex=edit?0:-1;
    node.addEventListener('click',()=>{if(edit&&ready&&!busy)select(id)});
    node.addEventListener('pointerdown',event=>{
     if(!edit||!ready||busy||event.button!==0)return;
     event.preventDefault();select(id);node.focus({preventScroll:true});
     const rect=node.getBoundingClientRect();
     drag={id,pointer:event.pointerId,offsetX:event.clientX-(rect.left+rect.width/2),offsetY:event.clientY-(rect.top+rect.height/2),moved:false};
     node.setPointerCapture(event.pointerId);
    });
    node.addEventListener('pointermove',event=>{
     if(!drag||drag.id!==id||drag.pointer!==event.pointerId)return;
     const item=items.get(id),rect=node.parentElement.getBoundingClientRect();if(!item||!rect.width||!rect.height)return;
     const x=clamp(Math.round((event.clientX-drag.offsetX-rect.left)/rect.width*100),0,100),y=clamp(Math.round((event.clientY-drag.offsetY-rect.top)/rect.height*100),0,100);
     drag.moved=drag.moved||x!==item.x||y!==item.y;draft={id,patch:{x,y}};setStyle(node,item);
    });
    const finishDrag=event=>{
     if(!drag||drag.id!==id||event.pointerId!==drag.pointer)return;
     const patch=drag.moved&&draft?.id===id?draft.patch:null;drag=null;draft=null;
     if(node.hasPointerCapture(event.pointerId))node.releasePointerCapture(event.pointerId);
     if(patch)void change(id,patch);else render();
    };
    node.addEventListener('pointerup',finishDrag);node.addEventListener('pointercancel',finishDrag);
    node.addEventListener('keydown',event=>{
     if(!edit||!ready||busy||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Delete','Backspace'].includes(event.key))return;
     event.preventDefault();select(id);const item=items.get(id);if(!item)return;
     if(['Delete','Backspace'].includes(event.key)){void deleteSelected();return}
     const x=clamp(item.x+({ArrowLeft:-3,ArrowRight:3}[event.key]||0),0,100),y=clamp(item.y+({ArrowUp:-3,ArrowDown:3}[event.key]||0),0,100);void change(id,{x,y});
    });
    nodes.set(id,node);layer.append(node);
   }
   if(node.parentElement!==layer)layer.append(node);
   node.textContent=STICKERS[item.kind][0];node.setAttribute('aria-label',STICKERS[item.kind][1]+' 스티커');node.tabIndex=edit?0:-1;
   node.classList.toggle('selectedSticker',edit&&id===selected);
   if(edit)node.setAttribute('aria-pressed',String(id===selected));else node.removeAttribute('aria-pressed');
   setStyle(node,item);
  }
  updateTools();
 }
 function receive(list){
  items.clear();for(const row of list){const data=stickerData(row);if(data&&typeof row.id==='string')items.set(row.id,data)}
  ready=true;render();
 }
 function loadDemo(){
  try{const list=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(list)?list:[]}catch{return []}
 }
 function saveDemo(){localStorage.setItem(storageKey,JSON.stringify([...items].map(([id,v])=>({id,...v}))))}
 function scrollToZone(key){const z=ZONES[key];if(!z)return;if(getPage()!==z.page)setPage(z.page);zoneSelect.value=key;requestAnimationFrame(()=>{if(edit&&zoneSelect.value===key)ensureLayer(key)?.parentElement.scrollIntoView({block:'center',behavior:'smooth'})})}
 async function mutate(fn){
  if(busy||!ready)return false;const gen=epoch;busy=true;errorText='';updateTools();
  try{await fn();return gen===epoch}catch(err){if(gen===epoch){errorText='스티커 저장 실패. 연결을 확인하고 다시 시도해 주세요.';if(demo)receive(loadDemo());console.warn('Sticker save failed',err)}return false}
  finally{if(gen===epoch){busy=false;render()}}
 }
 async function change(id,patch){
  const before=items.get(id);if(!before)return;
  const updated=stickerData({...before,...patch});if(!updated)return;
  // Only changed fields are written so independent position/size edits do not overwrite each other.
  const same=Object.keys(patch).every(key=>before[key]===updated[key]);if(same){render();return}
  await mutate(async()=>{if(demo){items.set(id,updated);saveDemo()}else await api.update(id,patch)});
 }
 async function add(kind){
  if(!edit||!ready||busy)return;if(items.size>=60){errorText='스티커는 최대 60개까지 붙일 수 있습니다.';statusText();return}
  const key=zoneSelect.value,value=newSticker(kind,key);if(!value)return;
  // Offset new stickers slightly so several placed in succession remain selectable.
  const count=[...items.values()].filter(x=>x.zone===key).length;
  value.x=clamp(value.x-(count%4)*12,8,92);value.y=clamp(value.y+Math.floor(count%12/4)*17,5,95);
  const id=demo?crypto.randomUUID():api.id();if(await mutate(async()=>{if(demo){items.set(id,value);saveDemo()}else await api.create(id,value)})){if(edit){select(id);scrollToZone(key)}}
 }
 async function deleteSelected(){
  const id=selected;if(!edit||!id||busy||!ready||!items.has(id))return;
  if(!confirm('선택한 스티커를 삭제할까요?'))return;
  await mutate(async()=>{if(demo){items.delete(id);saveDemo()}else await api.delete(id)});
 }
 for(const key of Object.keys(ZONES)){
  const opt=document.createElement('option');opt.value=key;opt.textContent=ZONES[key].label;zoneSelect.append(opt);ensureLayer(key);
 }
 for(const [kind,[emoji,label]] of Object.entries(STICKERS)){
  const b=document.createElement('button');b.type='button';b.textContent=emoji;b.title=label;b.setAttribute('aria-label',label+' 붙이기');b.addEventListener('click',()=>void add(kind));rack.append(b);
 }
 open.addEventListener('click',()=>{$('themeDialog').close();setMode(true)});
 done.addEventListener('click',()=>setMode(false));remove.addEventListener('click',()=>void deleteSelected());
 zoneSelect.addEventListener('change',()=>{const key=zoneSelect.value;select(null);scrollToZone(key)});
 for(const [control,key] of [[size,'size'],[rotation,'rotation']]){
  control.addEventListener('input',()=>{const id=selected,item=id&&items.get(id);if(!edit||!item||busy)return;draft={id,patch:{[key]:Number(control.value)}};setStyle(nodes.get(id),item);$('stickerSizeValue').textContent=(key==='size'?control.value:item.size)+'px';$('stickerRotationValue').textContent=(key==='rotation'?control.value:item.rotation)+'°'});
  control.addEventListener('change',()=>{if(draft&&draft.id===selected){const {id,patch}=draft;draft=null;void change(id,patch)}});
 }
 window.addEventListener('couple-page-change',()=>{if(edit){const key=zoneForPage(getPage());select(null);zoneSelect.value=key}});
 function checkVisibility(){open.hidden=app.hidden;if(app.hidden&&edit)setMode(false)}
 new MutationObserver(checkVisibility).observe(app,{attributes:true,attributeFilter:['hidden']});checkVisibility();
 function disconnect(){
  epoch++;if(unsub){unsub();unsub=null}api=null;ready=false;busy=false;selected=null;draft=null;drag=null;items.clear();connectionText='스티커 연결 중…';errorText='';if(edit)setMode(false);render();
 }
 function connect(f,db){
  disconnect();const generation=epoch,col=f.collection(db,'coupleStickers');
  api={id:()=>f.doc(col).id,create:(id,data)=>f.setDoc(f.doc(col,id),data),update:(id,patch)=>f.updateDoc(f.doc(col,id),patch),delete:id=>f.deleteDoc(f.doc(col,id))};
  unsub=f.onSnapshot(col,{includeMetadataChanges:true},snap=>{
   if(generation!==epoch)return;errorText='';connectionText=snap.metadata.hasPendingWrites?'공유 저장 중…':snap.metadata.fromCache?'연결 확인 중…':'두 사람에게 실시간 공유';
   receive(snap.docs.map(d=>({id:d.id,...d.data()})));
  },err=>{if(generation!==epoch)return;ready=false;connectionText='스티커 연결 실패 · Firebase 보안 규칙 확인 필요';updateTools();console.warn('Sticker access failed',err)});
 }
 if(demo){receive(loadDemo());window.addEventListener('storage',e=>{if(e.key===storageKey)receive(loadDemo())})}
 else render();
 return {connect,disconnect};
}
