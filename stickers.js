// Shared decorative stickers, separate from all schedule, memo and photo records.
const ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS='0123456789';
const ALPHA_COLORS=['#dc7183','#edac54','#6ab6a3','#7e9bd4','#b58cce','#df9577'];
export const ALPHABET_STICKERS=Object.freeze(Object.fromEntries([...ALPHABET].map(letter=>['alpha'+letter,[letter,letter+' 알파벳']])));
export const isAlphabet=kind=>Object.hasOwn(ALPHABET_STICKERS,kind);
export const NUMBER_STICKERS=Object.freeze(Object.fromEntries([...DIGITS].map(digit=>['alpha'+digit,[digit,digit+' 숫자']])));
export const isNumber=kind=>Object.hasOwn(NUMBER_STICKERS,kind);
export const STICKERS=Object.freeze({
 teddy:['🧸','곰인형'],rabbit:['🐰','토끼'],cat:['🐱','고양이'],dog:['🐶','강아지'],
 bear:['🐻','곰'],panda:['🐼','판다'],chick:['🐥','병아리'],fox:['🦊','여우'],
 heart:['❤️','하트'],pinkheart:['🩷','분홍 하트'],hearts:['💕','두 하트'],letter:['💌','러브레터'],
 bow:['🎀','리본'],sparkle:['✨','반짝이'],star:['⭐','별'],moon:['🌙','달'],
 clover:['🍀','행운의 클로버'],tulip:['🌷','튤립'],cherryblossom:['🌸','벚꽃'],daisy:['🌼','꽃'],
 sunflower:['🌻','해바라기'],leaf:['🌿','잎사귀'],cloud:['☁️','구름'],bubble:['🫧','비눗방울'],
 strawberry:['🍓','딸기'],cherry:['🍒','체리'],coffee:['☕','커피'],cake:['🍰','케이크'],
 cupcake:['🧁','컵케이크'],balloon:['🎈','풍선'],gift:['🎁','선물'],rainbow:['🌈','무지개'],
 ...ALPHABET_STICKERS,...NUMBER_STICKERS
});
export const ZONES=Object.freeze({
 photo:{page:'home',label:'우리 사진',x:86,y:15},
 notes:{page:'home',label:'공유 메모장',x:65,y:12},
 weather:{page:'home',label:'우리 동네 날씨',x:62,y:13},
 calendar:{page:'schedule',label:'달력',x:85,y:88},
 detail:{page:'schedule',label:'선택한 날짜',x:78,y:15},
 stats:{page:'stats',label:'근무현황',x:82,y:18},
 sharedTop:{page:'all',label:'공통 상단 (모든 화면)',x:62,y:52},
 homeAll:{page:'home',label:'홈 전체',x:62,y:25},
 scheduleAll:{page:'schedule',label:'달력 전체',x:62,y:25},
 diaryAll:{page:'diary',label:'다이어리 전체',x:62,y:30},
 statsAll:{page:'stats',label:'근무현황 전체',x:62,y:25}
});
export const FREE_ZONES=['homeAll','scheduleAll','diaryAll','statsAll','sharedTop'];
export const pageZone=page=>({home:'homeAll',schedule:'scheduleAll',diary:'diaryAll',stats:'statsAll'}[page]||'homeAll');
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const CUSTOM_LIMIT=20, ASSET_MAX_LENGTH=350000;
export const isCustomKind=kind=>typeof kind==='string'&&/^custom_[A-Za-z0-9]{20}$/.test(kind);
const knownKind=kind=>typeof kind==='string'&&(Object.hasOwn(STICKERS,kind)||isCustomKind(kind));
export function stickerAsset(raw){
 if(!raw||typeof raw.label!=='string'||raw.label.length<1||raw.label.length>40||typeof raw.data!=='string'||raw.data.length>ASSET_MAX_LENGTH||!/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(raw.data))return null;
 return {label:raw.label,data:raw.data};
}
export async function prepareStickerFile(file){
 if(!file||file.size<=0||file.size>15*1024*1024)throw Error('15MB 이하의 PNG, JPG, WebP 이미지를 선택하세요.');
 if(file.type&&!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG, JPG, WebP 이미지만 등록할 수 있습니다.');
 // Decode and re-encode on this device: no original file, metadata, or public URL is uploaded.
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('이미지를 읽을 수 없습니다.'));img.src=url});
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>20000||img.naturalHeight>20000)throw Error('이미지 크기가 너무 큽니다.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('이미지 변환을 지원하지 않는 기기입니다.');
  for(const max of [320,256,192,128]){
   const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL('image/webp',.86);if(!data.startsWith('data:image/webp;'))data=canvas.toDataURL('image/png');
   if(data.length<=ASSET_MAX_LENGTH&&stickerAsset({label:'내 스티커',data}))return data;
  }
  throw Error('스티커 용량을 줄일 수 없습니다.');
 }finally{URL.revokeObjectURL(url)}
}
export function stickerData(raw){
 if(!raw||!knownKind(raw.kind)||!Object.hasOwn(ZONES,raw.zone))return null;
 const {x,y,size,rotation}=raw;
 if(![x,y,size,rotation].every(Number.isInteger)||x<0||x>100||y<0||y>100||size<24||size>64||rotation< -180||rotation>180)return null;
 return {kind:raw.kind,zone:raw.zone,x,y,size,rotation};
}
export function newSticker(kind,zone){
 if(!knownKind(kind)||!Object.hasOwn(ZONES,zone))return null;
 const z=ZONES[zone];return {kind,zone,x:z.x,y:z.y,size:36,rotation:0};
}
export function initStickers({demo,setPage,getPage}){
 const $=id=>document.getElementById(id), app=$('app'), tools=$('stickerTools'), open=$('stickerOpen'), zoneSelect=$('stickerZone');
 const rack=$('stickerPalette'),lettersRack=$('stickerLetterPalette'),numbersRack=$('stickerNumberPalette')||lettersRack, groupButtons=[$('stickerBasicGroup'),$('stickerLetterGroup'),$('stickerNumberGroup')].filter(Boolean), options=$('stickerOptions'), size=$('stickerSize'), rotation=$('stickerRotation'), remove=$('stickerRemove'), done=$('stickerDone'), status=$('stickerStatus');
 const layers=new Map(),nodes=new Map(),items=new Map(),assets=new Map(),main=document.querySelector('main');
 const upload=$('stickerUpload'),fileInput=$('stickerFile'),customRack=$('customStickerPalette'),assetStatus=$('stickerAssetStatus');
 const nav=document.querySelector('.pageNav'),footer=main.querySelector('footer');
 let dragFrame=0,group='basic';
 let edit=false,ready=false,assetsReady=false,busy=false,selected=null,drag=null,draft=null,unsub=null,assetUnsub=null,api=null,epoch=0;
 const storageKey='jangyeom-demo-stickers-v1',assetKey='jangyeom-demo-sticker-assets-v1';
 let connectionText=demo?'체험 모드 · 이 기기에 저장':'스티커 연결 중…', errorText='',assetText='내 이미지 연결 중…';
 const zoneForPage=pageZone;
 const pickerZone=key=>FREE_ZONES.includes(key)?key:pageZone(ZONES[key]?.page||getPage());
 function statusText(){status.textContent=errorText||(busy?(demo?'저장 중…':'공유 저장 중…'):connectionText)}
 function updateTools(){
  const value=selected&&items.get(selected);const enabled=edit&&ready&&!busy;
  for(const shelf of new Set([rack,lettersRack,numbersRack]))for(const b of shelf.querySelectorAll('button'))b.disabled=!enabled||items.size>=60;
  upload.disabled=!enabled||!assetsReady||assets.size>=CUSTOM_LIMIT;
  for(const b of customRack.querySelectorAll('button'))b.disabled=!enabled||!assetsReady||(b.dataset.action==='pick'&&items.size>=60);
  assetStatus.textContent=assetsReady?('내 이미지 '+assets.size+' / '+CUSTOM_LIMIT):assetText;
  options.hidden=!value;size.disabled=rotation.disabled=remove.disabled=!enabled||!value;
  if(value){size.value=String(value.size);rotation.value=String(value.rotation);$('stickerSizeValue').textContent=value.size+'px';$('stickerRotationValue').textContent=value.rotation+'°'}
  zoneSelect.disabled=busy;statusText();if(edit)layoutFreeLayers();
 }
 function setGroup(value){
  group=value==='numbers'&&numbersRack!==lettersRack?'numbers':value==='letters'?'letters':'basic';rack.hidden=group!=='basic';lettersRack.hidden=group!=='letters';if(numbersRack!==lettersRack)numbersRack.hidden=group!=='numbers';
  for(const b of groupButtons)b.setAttribute('aria-pressed',String(b.dataset.group===group));
  if(edit)layoutFreeLayers();
 }
 function kindLabel(kind){return assets.get(kind)?.label||STICKERS[kind]?.[1]||'내 이미지'}
 function canRender(kind){return Object.hasOwn(STICKERS,kind)||assets.has(kind)}
 function renderArt(node,kind){
  const alpha=isAlphabet(kind),number=isNumber(kind);node.classList.toggle('alphabetSticker',alpha||number);
  if(alpha||number)node.style.setProperty('--alpha-ink',ALPHA_COLORS[(number?DIGITS:ALPHABET).indexOf(kind.slice(-1))%ALPHA_COLORS.length]);
  const asset=assets.get(kind);
  if(asset){
   if(node.dataset.renderedKind!==kind||node._renderedStickerData!==asset.data){
    const img=document.createElement('img');img.src=asset.data;img.alt='';img.draggable=false;img.decoding='async';img.className='stickerPhotoArt';
    node.replaceChildren(img);node.dataset.renderedKind=kind;node._renderedStickerData=asset.data;
   }
  }else{const emoji=STICKERS[kind]?.[0]||'';if(node.dataset.renderedKind!==kind){node.textContent=emoji;node.dataset.renderedKind=kind;delete node._renderedStickerData}}
 }
 function renderCustomRack(){
  customRack.replaceChildren();customRack.hidden=assets.size===0;
  for(const [id,asset] of assets){
   const tile=document.createElement('div');tile.className='customStickerTile';
   const pick=document.createElement('button');pick.type='button';pick.className='customStickerPick';pick.dataset.action='pick';pick.title=asset.label;pick.setAttribute('aria-label',asset.label+' 붙이기');
   renderArt(pick,id);pick.addEventListener('click',()=>void add(id));
   const del=document.createElement('button');del.type='button';del.className='customStickerErase';del.dataset.action='delete';del.textContent='×';del.setAttribute('aria-label',asset.label+' 이미지 삭제');del.addEventListener('click',()=>void deleteAsset(id));
   tile.append(pick,del);customRack.append(tile);
  }
 }
 function setStyle(node,item){
  const v=Object.assign({},item,draft&&draft.id===node.dataset.stickerId?draft.patch:{});
  for(const [key,val] of Object.entries({'--sx':v.x+'%','--sy':v.y+'%','--ss':v.size+'px','--sr':v.rotation+'deg','--se':Math.ceil(v.size*.72+3)+'px'}))node.style.setProperty(key,val);
 }
 function select(id){selected=items.has(id)?id:null;for(const [key,node] of nodes){node.classList.toggle('selectedSticker',edit&&selected===key);if(edit)node.setAttribute('aria-pressed',String(selected===key));else node.removeAttribute('aria-pressed')}if(selected){const item=items.get(selected);zoneSelect.value=pickerZone(item.zone)}updateTools()}
 function setMode(value){
  if(value&&app.hidden)return;
  if(!value){draft=null;clearDrag()}
  edit=value;tools.hidden=!edit;document.documentElement.classList.toggle('stickerEditing',edit);
  for(const layer of layers.values())layer.setAttribute('aria-hidden',String(!edit));
  for(const node of nodes.values())node.tabIndex=edit?0:-1;
  if(edit){zoneSelect.value=zoneForPage(getPage());errorText='';setGroup(group)}else selected=null;
  select(selected);render();layoutFreeLayers();if(edit)zoneSelect.focus({preventScroll:true});
 }
 function ensureLayer(key){
  if(layers.has(key))return layers.get(key);
  const free=FREE_ZONES.includes(key),target=free?main:document.querySelector('[data-sticker-zone="'+key+'"]');if(!target)return null;
  const layer=document.createElement('div');layer.className='stickerLayer'+(free?' stickerFreeLayer':'')+(key==='sharedTop'?' stickerSharedTop':'');layer.setAttribute('aria-hidden',String(!edit));layer.dataset.zone=key;target.append(layer);layers.set(key,layer);if(free)layoutFreeLayers();return layer;
 }
 // Global layers span the actual app content, excluding the edit-mode scroll spacer.
 function layoutFreeLayers(){
  const rect=main.getBoundingClientRect(),end=footer.getBoundingClientRect().bottom;
  const height=Math.max(1,end-rect.top),sharedHeight=Math.max(1,nav.getBoundingClientRect().bottom-rect.top);
  if(edit){const px=Math.ceil(tools.getBoundingClientRect().height)+'px';if(document.documentElement.style.getPropertyValue('--sticker-tools-height')!==px)document.documentElement.style.setProperty('--sticker-tools-height',px)}
  for(const key of FREE_ZONES){
   const layer=layers.get(key);if(!layer)continue;
   layer.style.height=(key==='sharedTop'?sharedHeight:height)+'px';
   layer.hidden=app.hidden||(key!=='sharedTop'&&ZONES[key].page!==getPage());
  }
 }
 function pointOnLayer(key,cx,cy){
  const rect=ensureLayer(key).getBoundingClientRect();
  return {zone:key,x:clamp(Math.round((cx-rect.left)/Math.max(1,rect.width)*100),0,100),y:clamp(Math.round((cy-rect.top)/Math.max(1,rect.height)*100),0,100)};
 }
 function clearDrag(){
  if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0}
  if(!drag)return;
  const node=nodes.get(drag.id);node?.classList.remove('stickerDraggingSource');
  drag.ghost?.remove();drag=null;
 }
 function clearAndRender(){clearDrag();render()}
 function updateDrag(){
  if(!drag||!drag.moved)return;
  const item=items.get(drag.id);if(!item){clearDrag();return}
  layoutFreeLayers();
  const cx=drag.clientX-drag.offsetX,cy=drag.clientY-drag.offsetY;
  const topRect=ensureLayer('sharedTop').getBoundingClientRect();
  const key=cy<=topRect.bottom&&cy>=topRect.top?'sharedTop':pageZone(getPage());
  const patch=pointOnLayer(key,cx,cy);drag.patch=patch;
  if(!drag.ghost){const ghost=document.createElement('span');ghost.className='stickerItem stickerDragGhost';renderArt(ghost,item.kind);ghost.setAttribute('aria-hidden','true');drag.ghost=ghost;nodes.get(drag.id)?.classList.add('stickerDraggingSource')}
  const layer=ensureLayer(key);if(drag.ghost.parentElement!==layer)layer.append(drag.ghost);
  setStyle(drag.ghost,{...item,...patch});
 }
 function startAutoScroll(){
  if(dragFrame)return;
  function tick(){
   dragFrame=0;if(!drag||!drag.moved)return;
   const bottom=Math.min(window.innerHeight,tools.getBoundingClientRect().top),y=drag.clientY,edge=65;
   let speed=0;if(y<edge)speed=-Math.ceil((edge-y)/edge*15);else if(y>bottom-edge)speed=Math.ceil((y-bottom+edge)/edge*15);
   speed=clamp(speed,-18,18);
   if(speed){window.scrollBy(0,speed);updateDrag()}
   dragFrame=requestAnimationFrame(tick);
  }
  dragFrame=requestAnimationFrame(tick);
 }
 function render(){
  for(const [id,node] of nodes){if(!items.has(id)||!canRender(items.get(id).kind)){node.remove();nodes.delete(id);if(selected===id){selected=null;draft=null;clearDrag()}}}
  for(const [id,item] of items){
   if(!canRender(item.kind))continue;
   const layer=ensureLayer(item.zone);if(!layer)continue;
   let node=nodes.get(id);
   if(!node){
    node=document.createElement('button');node.type='button';node.className='stickerItem';node.dataset.stickerId=id;node.tabIndex=edit?0:-1;
    node.addEventListener('click',()=>{if(edit&&ready&&!busy)select(id)});
    node.addEventListener('pointerdown',event=>{
     if(!edit||!ready||busy||event.button!==0)return;
     event.preventDefault();select(id);node.focus({preventScroll:true});
     const rect=node.getBoundingClientRect();
     clearDrag();drag={id,pointer:event.pointerId,offsetX:event.clientX-(rect.left+rect.width/2),offsetY:event.clientY-(rect.top+rect.height/2),clientX:event.clientX,clientY:event.clientY,startX:event.clientX,startY:event.clientY,moved:false,patch:null,ghost:null};
     node.setPointerCapture(event.pointerId);
    });
    node.addEventListener('pointermove',event=>{
     if(!drag||drag.id!==id||drag.pointer!==event.pointerId)return;
     drag.clientX=event.clientX;drag.clientY=event.clientY;
     drag.moved=drag.moved||Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>3;
     if(drag.moved){updateDrag();startAutoScroll()}
    });
    const finishDrag=event=>{
     if(!drag||drag.id!==id||event.pointerId!==drag.pointer)return;
     const patch=event.type!=='pointercancel'&&drag.moved?drag.patch:null;clearDrag();draft=null;
     if(node.hasPointerCapture(event.pointerId))node.releasePointerCapture(event.pointerId);
     if(patch)void change(id,patch);else render();
    };
    node.addEventListener('pointerup',finishDrag);node.addEventListener('pointercancel',finishDrag);node.addEventListener('lostpointercapture',()=>{if(drag?.id===id)clearAndRender()});
    node.addEventListener('keydown',event=>{
     if(!edit||!ready||busy||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Delete','Backspace'].includes(event.key))return;
     event.preventDefault();select(id);const item=items.get(id);if(!item)return;
     if(['Delete','Backspace'].includes(event.key)){void deleteSelected();return}
     const rect=node.getBoundingClientRect(),cx=rect.left+rect.width/2+({ArrowLeft:-12,ArrowRight:12}[event.key]||0),cy=rect.top+rect.height/2+({ArrowUp:-12,ArrowDown:12}[event.key]||0),shared=ensureLayer('sharedTop').getBoundingClientRect();
     void change(id,pointOnLayer(cy>=shared.top&&cy<=shared.bottom?'sharedTop':pageZone(getPage()),cx,cy));
    });
    nodes.set(id,node);layer.append(node);
   }
   if(node.parentElement!==layer)layer.append(node);
   renderArt(node,item.kind);node.setAttribute('aria-label',kindLabel(item.kind)+' 스티커');node.tabIndex=edit?0:-1;
   node.classList.toggle('selectedSticker',edit&&id===selected);
   if(edit)node.setAttribute('aria-pressed',String(id===selected));else node.removeAttribute('aria-pressed');
   setStyle(node,item);
  }
  updateTools();layoutFreeLayers();
 }
 function receive(list){
  items.clear();for(const row of list){const data=stickerData(row);if(data&&typeof row.id==='string')items.set(row.id,data)}
  ready=true;render();
 }
 function receiveAssets(list){
  assets.clear();for(const row of list){const asset=stickerAsset(row);if(isCustomKind(row.id)&&asset)assets.set(row.id,asset)}
  assetsReady=true;renderCustomRack();render();
 }
 function loadDemoAssets(){try{const list=JSON.parse(localStorage.getItem(assetKey)||'[]');return Array.isArray(list)?list:[]}catch{return []}}
 function saveDemoAssets(){localStorage.setItem(assetKey,JSON.stringify([...assets].map(([id,v])=>({id,...v}))))}
 function loadDemo(){
  try{const list=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(list)?list:[]}catch{return []}
 }
 function saveDemo(){localStorage.setItem(storageKey,JSON.stringify([...items].map(([id,v])=>({id,...v}))))}
 function scrollToZone(key){
  const z=ZONES[key];if(!z)return;if(z.page!=='all'&&getPage()!==z.page)setPage(z.page);
  zoneSelect.value=pickerZone(key);layoutFreeLayers();
  if(key==='sharedTop')window.scrollTo({top:0,behavior:'smooth'});
 }
 async function mutate(fn,explain){
  if(busy||!ready)return false;const gen=epoch;busy=true;errorText='';updateTools();
  try{await fn();return gen===epoch}catch(err){if(gen===epoch){errorText=explain?.(err)||'스티커 저장 실패. 연결을 확인하고 다시 시도해 주세요.';if(demo){receiveAssets(loadDemoAssets());receive(loadDemo())}console.warn('Sticker save failed',err)}return false}
  finally{if(gen===epoch){busy=false;render()}}
 }
 async function change(id,patch){
  const before=items.get(id);if(!before)return;
  const updated=stickerData({...before,...patch});if(!updated)return;
  // Only changed fields are written so independent position/size edits do not overwrite each other.
  const same=Object.keys(patch).every(key=>before[key]===updated[key]);if(same){render();return}
  if(await mutate(async()=>{if(demo){items.set(id,updated);saveDemo()}else await api.update(id,patch)})){if(edit&&selected===id)select(id)}
 }
 async function add(kind){
  if(!edit||!ready||busy||!canRender(kind))return;if(items.size>=60){errorText='스티커는 최대 60개까지 붙일 수 있습니다.';statusText();return}
  const key=pickerZone(zoneSelect.value),value=newSticker(kind,key);if(!value)return;
  scrollToZone(key);
  // Start new stickers in the currently visible part of the selected screen.
  const count=[...items.values()].filter(x=>x.zone===key).length;
  if(key!=='sharedTop'){
   const rect=ensureLayer(key).getBoundingClientRect(),top=Math.max(0,rect.top,ensureLayer('sharedTop').getBoundingClientRect().bottom),bottom=Math.min(rect.bottom,tools.getBoundingClientRect().top,window.innerHeight);
   const y=bottom>top+30?(top+bottom)/2:Math.max(rect.top,Math.min(rect.bottom,window.innerHeight/3));
   const point=pointOnLayer(key,rect.left+rect.width*(.55+(count%3)*.12),y);Object.assign(value,point);
  }else{value.x=clamp(value.x-(count%4)*10,8,92);value.y=clamp(value.y+Math.floor(count%12/4)*10,5,95)}
  const id=demo?crypto.randomUUID():api.id();if(await mutate(async()=>{if(demo){items.set(id,value);saveDemo()}else await api.create(id,value)})){if(edit){select(id);scrollToZone(key)}}
 }
 async function registerAsset(file){
  if(!file||!edit||!ready||!assetsReady||busy)return;
  if(assets.size>=CUSTOM_LIMIT){errorText='내 이미지는 최대 '+CUSTOM_LIMIT+'개까지 등록할 수 있습니다.';statusText();return}
  const generation=epoch;
  try{
   await mutate(async()=>{
    let data;try{data=await prepareStickerFile(file)}catch(err){throw Object.assign(new Error(err.message||'이미지를 변환하지 못했습니다.'),{stickerFileError:true})}if(generation!==epoch)throw Error('로그인 상태가 변경되었습니다.');
    const label='내 스티커 '+(assets.size+1),asset={label,data};
    const id=demo?'custom_'+crypto.randomUUID().replace(/-/g,'').slice(0,20):api.assetId();
    if(demo){assets.set(id,asset);saveDemoAssets();renderCustomRack()}else await api.createAsset(id,asset);
   },err=>err.stickerFileError?err.message:'내 스티커 저장 실패. 연결 및 Firebase 규칙을 확인해 주세요.');
  }finally{fileInput.value=''}
 }
 async function deleteAsset(id){
  if(!edit||!ready||!assetsReady||busy||!assets.has(id))return;
  if(!confirm('이 내 스티커 이미지와 앱에 붙인 동일한 스티커를 두 사람 모두에게서 삭제할까요?'))return;
  await mutate(async()=>{
   if(demo){for(const [key,item] of items)if(item.kind===id)items.delete(key);assets.delete(id);saveDemo();saveDemoAssets();renderCustomRack()}
   else await api.deleteAsset(id);
  });
 }
 async function deleteSelected(){
  const id=selected;if(!edit||!id||busy||!ready||!items.has(id))return;
  if(!confirm('선택한 스티커를 삭제할까요?'))return;
  await mutate(async()=>{if(demo){items.delete(id);saveDemo()}else await api.delete(id)});
 }
 for(const key of Object.keys(ZONES))ensureLayer(key);
 for(const key of FREE_ZONES){const opt=document.createElement('option');opt.value=key;opt.textContent=ZONES[key].label;zoneSelect.append(opt)}
 for(const [kind,[emoji,label]] of Object.entries(STICKERS)){
  const b=document.createElement('button');b.type='button';renderArt(b,kind);b.title=label;b.setAttribute('aria-label',label+' 붙이기');b.addEventListener('click',()=>void add(kind));(isNumber(kind)?numbersRack:isAlphabet(kind)?lettersRack:rack).append(b);
 }
 open.addEventListener('click',()=>{$('themeDialog').close();setMode(true)});
 $('diaryDecorate').addEventListener('click',()=>setMode(true));
 for(const b of groupButtons)b.addEventListener('click',()=>setGroup(b.dataset.group));
 setGroup('basic');
 upload.addEventListener('click',()=>{if(edit&&ready&&assetsReady&&!busy&&!upload.disabled){fileInput.value='';fileInput.click()}});
 fileInput.addEventListener('change',()=>void registerAsset(fileInput.files?.[0]));
 done.addEventListener('click',()=>setMode(false));remove.addEventListener('click',()=>void deleteSelected());
 zoneSelect.addEventListener('change',()=>{const key=zoneSelect.value;select(null);scrollToZone(key)});
 for(const [control,key] of [[size,'size'],[rotation,'rotation']]){
  control.addEventListener('input',()=>{const id=selected,item=id&&items.get(id);if(!edit||!item||busy)return;draft={id,patch:{[key]:Number(control.value)}};setStyle(nodes.get(id),item);$('stickerSizeValue').textContent=(key==='size'?control.value:item.size)+'px';$('stickerRotationValue').textContent=(key==='rotation'?control.value:item.rotation)+'°'});
  control.addEventListener('change',()=>{if(draft&&draft.id===selected){const {id,patch}=draft;draft=null;void change(id,patch)}});
 }
 window.addEventListener('couple-page-change',()=>{clearDrag();if(edit){const key=zoneForPage(getPage());select(null);zoneSelect.value=key}layoutFreeLayers()});
 window.addEventListener('resize',layoutFreeLayers);
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(layoutFreeLayers);observer.observe(main);observer.observe(nav);observer.observe(footer);observer.observe(tools)}
 function checkVisibility(){open.hidden=app.hidden;if(app.hidden&&edit)setMode(false);layoutFreeLayers()}
 new MutationObserver(checkVisibility).observe(app,{attributes:true,attributeFilter:['hidden']});checkVisibility();
 function disconnect(){
  epoch++;if(unsub){unsub();unsub=null}if(assetUnsub){assetUnsub();assetUnsub=null}api=null;ready=false;assetsReady=false;busy=false;selected=null;draft=null;clearDrag();items.clear();assets.clear();connectionText='스티커 연결 중…';errorText='';assetText='내 이미지 연결 중…';if(edit)setMode(false);renderCustomRack();render();
 }
 function connect(f,db){
  disconnect();const generation=epoch,col=f.collection(db,'coupleStickers'),assetCol=f.collection(db,'coupleStickerAssets');
  api={id:()=>f.doc(col).id,create:(id,data)=>f.setDoc(f.doc(col,id),data),update:(id,patch)=>f.updateDoc(f.doc(col,id),patch),delete:id=>f.deleteDoc(f.doc(col,id)),
   assetId:()=> 'custom_'+f.doc(assetCol).id,createAsset:(id,data)=>f.setDoc(f.doc(assetCol,id),data),
   deleteAsset:async id=>{
    // Revoke the private image and remove all its placements. A second pass handles concurrent placement writes.
    const q=f.query(col,f.where('kind','==',id));
    const snap=await f.getDocs(q),batch=f.writeBatch(db);batch.delete(f.doc(assetCol,id));for(const d of snap.docs.slice(0,450))batch.delete(d.ref);await batch.commit();
    while(true){const rest=await f.getDocs(q);if(!rest.docs.length)break;const cleanup=f.writeBatch(db);for(const d of rest.docs.slice(0,450))cleanup.delete(d.ref);await cleanup.commit()}
   }};
  assetUnsub=f.onSnapshot(assetCol,{includeMetadataChanges:true},snap=>{if(generation!==epoch)return;assetText='';receiveAssets(snap.docs.map(d=>({id:d.id,...d.data()})))},err=>{if(generation!==epoch)return;assetsReady=false;assetText='내 이미지 연결 실패 · 보안 규칙 확인';assets.clear();renderCustomRack();render();console.warn('Sticker asset access failed',err)});
  unsub=f.onSnapshot(col,{includeMetadataChanges:true},snap=>{
   if(generation!==epoch)return;errorText='';connectionText=snap.metadata.hasPendingWrites?'공유 저장 중…':snap.metadata.fromCache?'연결 확인 중…':'두 사람에게 실시간 공유';
   receive(snap.docs.map(d=>({id:d.id,...d.data()})));
  },err=>{if(generation!==epoch)return;ready=false;connectionText='스티커 연결 실패 · Firebase 보안 규칙 확인 필요';updateTools();console.warn('Sticker access failed',err)});
 }
 if(demo){receiveAssets(loadDemoAssets());receive(loadDemo());window.addEventListener('storage',e=>{if(e.key===storageKey)receive(loadDemo());if(e.key===assetKey)receiveAssets(loadDemoAssets())})}
 else render();
 return {connect,disconnect};
}
