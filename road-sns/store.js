/* 길 위의 시간 — 저장은 이 파일 한 곳에서만 한다.
 * - 작은 설정(취향·저장·나도·마음)은 localStorage(road.*)
 * - 글·사진·기록 중인 점·숨긴 글 기록은 IndexedDB("road")
 *   사진은 Blob 두 벌(긴 변 1600px·480px). 다시 그려 저장하므로 사진 속 위치(EXIF)는 남지 않는다.
 * 실패는 조용히 넘기지 않는다: 글 저장이 실패하면 Promise가 실패하고, 화면은 쓴 내용을 그대로 둔다.
 */
(()=>{
"use strict";

/* ---------- 작은 설정 ---------- */
const kv={
  get(k,d){try{const v=localStorage.getItem("road."+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("road."+k,JSON.stringify(v));return true}catch(e){return false}},
  del(k){try{localStorage.removeItem("road."+k)}catch(e){}}
};

/* ---------- IndexedDB ---------- */
const STORES=["posts","blobs","added","track","hidden","meta"];
let dbP=null;
function db(){
  if(dbP)return dbP;
  dbP=new Promise((res,rej)=>{
    if(!("indexedDB"in window)){rej(new Error("no-idb"));return}
    const r=indexedDB.open("road",1);
    r.onupgradeneeded=()=>{const d=r.result;
      if(!d.objectStoreNames.contains("posts"))d.createObjectStore("posts",{keyPath:"id"});
      if(!d.objectStoreNames.contains("blobs"))d.createObjectStore("blobs");
      if(!d.objectStoreNames.contains("added"))d.createObjectStore("added",{keyPath:"pid"});
      if(!d.objectStoreNames.contains("track"))d.createObjectStore("track",{autoIncrement:true});
      if(!d.objectStoreNames.contains("hidden"))d.createObjectStore("hidden",{keyPath:"id"});
      if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta");
    };
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error("blocked"));
  });
  dbP.catch(()=>{dbP=null});
  return dbP;
}
// 한 번의 거래: 안에서 한 일이 모두 되거나 모두 안 된다
async function tx(names,mode,fn){
  const d=await db();
  return new Promise((res,rej)=>{
    let t;try{t=d.transaction(names,mode)}catch(e){rej(e);return}
    let out;t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error("abort"));
    try{out=fn(...names.map(n=>t.objectStore(n)))}catch(e){try{t.abort()}catch(_){}rej(e)}
  });
}
const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function all(name){return tx([name],"readonly",s=>s.getAll()).then(r=>req(r))}
async function getAllOf(name){const d=await db();return req(d.transaction(name).objectStore(name).getAll())}
function persist(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}

/* ---------- 사진: 위치·시각을 읽고, 두 벌로 줄인다 ---------- */
// EXIF에서 찍은 시각과 위치만 읽는다(사진을 길 위 자리에 놓을 때만 쓰고 저장하지 않는다)
function readExif(buf){
  const v=new DataView(buf);if(v.byteLength<4||v.getUint16(0)!==0xFFD8)return{};
  let o=2;
  while(o+4<v.byteLength){
    const m=v.getUint16(o);if((m&0xFF00)!==0xFF00)break;
    const len=v.getUint16(o+2);
    if(m===0xFFE1&&v.getUint32(o+4)===0x45786966)return parseTiff(v,o+10);
    if(m===0xFFDA)break;o+=2+len;
  }
  return{};
}
function parseTiff(v,b){
  const le=v.getUint16(b)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le);
  const ifd=p=>{const n=u16(p),t={};for(let i=0;i<n;i++){const e=p+2+i*12;t[u16(e)]={type:u16(e+2),count:u32(e+4),val:e+8}}return t};
  const str=e=>{const off=e.count>4?b+u32(e.val):e.val;let s="";for(let i=0;i<e.count-1;i++)s+=String.fromCharCode(v.getUint8(off+i));return s};
  const rat=(e,i)=>{const off=b+u32(e.val)+i*8;const d=u32(off+4);return d?u32(off)/d:0};
  try{
    const i0=ifd(b+u32(b+4)),out={};
    let dt=null;
    if(i0[0x8769]){const ex=ifd(b+u32(i0[0x8769].val));if(ex[0x9003])dt=str(ex[0x9003]);
      if(ex[0x9011])out.tz=str(ex[0x9011])}
    if(!dt&&i0[0x0132])dt=str(i0[0x0132]);
    if(dt){const m=dt.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
      if(m){const iso=`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${out.tz&&/^[+-]\d\d:\d\d$/.test(out.tz)?out.tz:""}`;const t=Date.parse(iso);if(!isNaN(t))out.t=t}}
    if(i0[0x8825]){const g=ifd(b+u32(i0[0x8825].val));
      if(g[2]&&g[4]){const dms=e=>rat(e,0)+rat(e,1)/60+rat(e,2)/3600;
        let la=dms(g[2]),ln=dms(g[4]);
        if(g[1]&&String.fromCharCode(v.getUint8(g[1].val))==="S")la=-la;
        if(g[3]&&String.fromCharCode(v.getUint8(g[3].val))==="W")ln=-ln;
        if(la||ln){out.lat=la;out.lng=ln}}}
    delete out.tz;return out;
  }catch(e){return{}}
}
function loadImage(blob){
  if(window.createImageBitmap)return createImageBitmap(blob,{imageOrientation:"from-image"}).catch(()=>viaImg(blob));
  return viaImg(blob);
}
function viaImg(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),im=new Image();
  im.onload=()=>{res(im);setTimeout(()=>URL.revokeObjectURL(u),0)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error("img"))};im.src=u})}
function draw(img,max){
  const w=img.width,h=img.height,k=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error("encode")),"image/jpeg",.84));
}
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
// 휴대폰 사진 하나 → {pid, big, small, t, lat, lng} (big·small에는 EXIF가 없다)
async function makePhoto(file){
  let ex={};try{ex=readExif(await file.slice(0,262144).arrayBuffer())}catch(e){}
  const img=await loadImage(file);
  const big=await draw(img,1600),small=await draw(img,480);
  if(img.close)img.close();
  return{pid:uid("ph"),big,small,t:ex.t||null,lat:ex.lat??null,lng:ex.lng??null,
    local:URL.createObjectURL(big),localS:URL.createObjectURL(small)};
}

/* ---------- 글 ---------- */
// 저장하는 글에서는 화면용 값(local·Blob·위치)을 뺀다
function clean(p){
  const q={...p};delete q._added;delete q._mode;
  q.photos=p.photos.map(x=>x.pid?{pid:x.pid,at:x.at}:{f:x.f,at:x.at});
  return q;
}
async function savePost(p){
  persist();
  const blobs=p.photos.filter(x=>x.pid&&x.big);
  await tx(["posts","blobs"],"readwrite",(ps,bs)=>{
    ps.put(clean(p));
    for(const x of blobs){bs.put(x.big,x.pid+".b");bs.put(x.small,x.pid+".s")}
  });
  for(const x of blobs){delete x.big;delete x.small}
  return p;
}
async function deletePost(id){
  const d=await db();const p=await req(d.transaction("posts").objectStore("posts").get(id));
  const add=await req(d.transaction("added").objectStore("added").get(id));
  await tx(["posts","blobs","added"],"readwrite",(ps,bs,as)=>{
    ps.delete(id);as.delete(id);
    for(const x of[...(p?p.photos:[]),...(add?add.list:[])])if(x.pid){bs.delete(x.pid+".b");bs.delete(x.pid+".s")}
  });
}
async function withUrls(list){
  const d=await db();const bs=d.transaction("blobs").objectStore("blobs");
  const get=k=>req(bs.get(k));
  for(const x of list){if(!x.pid)continue;
    const[b,s]=await Promise.all([get(x.pid+".b"),get(x.pid+".s")]);
    if(b)x.local=URL.createObjectURL(b);if(s)x.localS=URL.createObjectURL(s);
    if(!b&&!s)x.missing=true}
  return list;
}
async function loadPosts(){
  await migrate();
  const ps=await getAllOf("posts");
  ps.sort((a,b)=>(b.made||0)-(a.made||0));
  const d=await db();const bs=d.transaction("blobs").objectStore("blobs");
  for(const p of ps)await withUrls(p.photos);
  return ps;
}
// 같은 길에 + 로 이어 붙인 내 사진
async function addPhotos(postId,items){
  persist();
  const d=await db();const prev=await req(d.transaction("added").objectStore("added").get(postId));
  const list=(prev?prev.list:[]).concat(items.map(x=>({pid:x.pid,at:x.at,by:x.by||"나"})));
  await tx(["added","blobs"],"readwrite",(as,bs)=>{
    as.put({pid:postId,list});
    for(const x of items){bs.put(x.big,x.pid+".b");bs.put(x.small,x.pid+".s")}
  });
  for(const x of items){delete x.big;delete x.small}
}
async function loadAdded(){
  const rows=await getAllOf("added"),out={};
  for(const r of rows)out[r.pid]=await withUrls(r.list);
  return out;
}

/* ---------- 숨긴 글(막힌 길·위험한 길·신고) ---------- */
async function hide(postId,kind){
  const rec={id:postId,kind,at:Date.now()};
  await tx(["hidden"],"readwrite",s=>s.put(rec));
  return rec;
}
async function hiddenList(){return getAllOf("hidden")}

/* ---------- 기록 중인 점: 받는 즉시 저장 ---------- */
async function trackPut(meta){await tx(["meta"],"readwrite",s=>s.put(meta,"rec"))}
async function trackGet(){const d=await db();const m=await req(d.transaction("meta").objectStore("meta").get("rec"));
  if(!m)return null;const pts=await getAllOf("track");return{...m,pts}}
async function trackPoint(pt){await tx(["track"],"readwrite",s=>s.add(pt))}
async function trackClear(){await tx(["track","meta"],"readwrite",(t,m)=>{t.clear();m.delete("rec")})}

/* ---------- 예전 localStorage 글 옮기기 (한 번) ---------- */
function dataUrlBlob(u){const[h,b]=u.split(",");const bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
  return new Blob([a],{type:(h.match(/data:([^;]+)/)||[])[1]||"image/jpeg"})}
let migrated=null;
function migrate(){
  if(migrated)return migrated;
  migrated=(async()=>{
    // 예전에 보낸 막힘·위험도 숨긴 글 기록으로
    const rep=kv.get("reports",null);
    if(rep&&typeof rep==="object"){try{for(const id in rep)await hide(id,rep[id]);kv.del("reports")}catch(e){}}
    const old=kv.get("mine",null);if(!Array.isArray(old)||!old.length){if(old)kv.del("mine");return}
    for(const p of old){
      try{
        p.photos=await Promise.all((p.photos||[]).map(async x=>{
          if(x.local&&x.local.startsWith("data:")){const ph=await makePhoto(dataUrlBlob(x.local));return{...ph,at:x.at}}
          return x.f?{f:x.f,at:x.at}:null}));
        p.photos=p.photos.filter(Boolean);
        if(p.title&&p.title.includes("<br>"))p.title=p.title.replace(/<br>/g,"\n");
        await savePost(p);
      }catch(e){return} // 다 옮기지 못하면 예전 것을 지우지 않는다
    }
    kv.del("mine");
  })();
  return migrated;
}

window.RoadStore={kv,makePhoto,readExif,savePost,deletePost,loadPosts,addPhotos,loadAdded,hide,hiddenList,
  trackPut,trackGet,trackPoint,trackClear};
})();
