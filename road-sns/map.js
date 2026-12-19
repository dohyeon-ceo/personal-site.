/* 게시물 화면의 지도
 * - 사진 구석: 작은 투명 지도 (빨간 굵은 경로, 지금 사진의 자리는 흰 점)
 * - 누르면: 화면 가득한 투명 지도. 바탕은 그 게시물 사진을 흐리고 어둡게 깐 것
 *   주변 이름(역·해변·산·공원), 손가락으로 동네 → 구 → 시도 → 전국, 오른쪽 위 작은 전국 지도,
 *   사진은 찍은 자리에 동그랗게, 누르면 그 자리의 한마디가 아래에 뜬다
 * 지도 주소·모양은 map-config.js 에만 있다.
 */
window.RoadMap=(()=>{
"use strict";
const ok=!!(window.maplibregl&&maplibregl.supported?maplibregl.supported():window.maplibregl);
const LL=p=>[p[1],p[0]];                      // [lat,lng] → [lng,lat]
const rad=Math.PI/180;
function hav(a,b){const dl=(b[0]-a[0])*rad,dn=(b[1]-a[1])*rad;const x=Math.sin(dl/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dn/2)**2;return 12742000*Math.asin(Math.sqrt(x))}
function cum(pts){const c=[0];for(let i=1;i<pts.length;i++)c.push(c[i-1]+hav(pts[i-1],pts[i]));return c}
function along(pts,f,c){ // 경로 위 f(0~1) 자리
  c=c||cum(pts);const t=f*c[c.length-1];let i=1;while(i<c.length-1&&c[i]<t)i++;
  const s=c[i]-c[i-1]||1,k=Math.max(0,Math.min(1,(t-c[i-1])/s));
  return[pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k,pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k];
}
function bounds(pts){let a=1/0,b=-1/0,c=1/0,d=-1/0;for(const[la,ln]of pts){a=Math.min(a,ln);b=Math.max(b,ln);c=Math.min(c,la);d=Math.max(d,la)}return[[a,c],[b,d]]}
const routeGJ=p=>({type:"Feature",geometry:{type:"LineString",coordinates:p.pts.map(LL)}});
const ptGJ=c=>({type:"Feature",geometry:{type:"Point",coordinates:c}});
function addRoute(m,p,w){
  m.addSource("route",{type:"geojson",data:routeGJ(p)});
  m.addSource("here",{type:"geojson",data:ptGJ(along(p.pts,dotF))});
  m.addLayer({id:"route-edge",type:"line",source:"route",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"rgba(0,0,0,.28)","line-width":w+2.5}});
  m.addLayer({id:"route",type:"line",source:"route",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#ff2d2d","line-width":w}});
  m.addLayer({id:"here",type:"circle",source:"here",paint:{"circle-radius":w+1.6,"circle-color":"#fff","circle-stroke-color":"rgba(0,0,0,.35)","circle-stroke-width":1}});
}

/* ---------- 작은 지도 ---------- */
let sm=null,smP=null,anim=0,dotNow=0;
function small(p){
  destroySmall();
  const el=document.getElementById("mini");if(!el||!ok||!p.pts)return;
  smP=p;dotNow=dotF;
  sm=new maplibregl.Map({container:el,style:MAPCFG.style({labels:false,small:true}),interactive:false,attributionControl:false,
    bounds:bounds(p.pts),fitBoundsOptions:{padding:12},fadeDuration:0,pixelRatio:Math.min(devicePixelRatio||1,2)});
  sm.on("load",()=>addRoute(sm,p,3));
}
function destroySmall(){if(sm){sm.remove();sm=null}}
function setDot(f,jump){ // 사진을 넘기면 흰 점이 길을 따라 움직인다
  const p=smP;if(!p||!p.pts)return;cancelAnimationFrame(anim);
  const c=cum(p.pts),a=dotNow,t0=performance.now(),D=jump?0:520;
  const step=t=>{const k=D?Math.min(1,(t-t0)/D):1,e=1-Math.pow(1-k,3);dotNow=a+(f-a)*e;
    const g=ptGJ(along(p.pts,dotNow,c));
    for(const m of[sm,bm])if(m&&m.getSource&&m.getSource("here"))m.getSource("here").setData(g);
    if(k<1)anim=requestAnimationFrame(step)};
  anim=requestAnimationFrame(step);
}

/* ---------- 큰 지도 ---------- */
let bm=null,bmP=null,whole=false,geo=null,markers=[];
const box=()=>document.getElementById("route");
async function loadGeo(){
  if(geo)return geo;
  const j=u=>fetch(u).then(r=>r.json());
  const[sido,sigungu,tiny]=await Promise.all([j(MAPCFG.geo.sido),j(MAPCFG.geo.sigungu),j(MAPCFG.geo.tiny)]);
  const pts=fc=>({type:"FeatureCollection",features:fc.features.map(f=>({type:"Feature",properties:{name:SHORT[f.properties.name]||f.properties.name,code:f.properties.code},geometry:{type:"Point",coordinates:[f.properties.lx,f.properties.ly]}}))});
  return geo={sido,sigungu,tiny,sidoPt:pts(sido),sigunguPt:pts(sigungu)};
}
const SHORT={"서울특별시":"서울","부산광역시":"부산","대구광역시":"대구","인천광역시":"인천","광주광역시":"광주","대전광역시":"대전","울산광역시":"울산","세종특별자치시":"세종","경기도":"경기","강원도":"강원","충청북도":"충북","충청남도":"충남","전라북도":"전북","전라남도":"전남","경상북도":"경북","경상남도":"경남","제주특별자치도":"제주"};

function tinySVG(g,p){ // 오른쪽 위 작은 전국 지도, 길 자리에 빨간 점
  const X=ln=>(ln-124.5)/6.5*60,Y=la=>(38.65-la)/5.65*76;
  const ring=r=>"M"+r.map(c=>X(c[0]).toFixed(1)+" "+Y(c[1]).toFixed(1)).join("L")+"Z";
  let d="";for(const f of g.tiny.features){const gm=f.geometry;const polys=gm.type==="Polygon"?[gm.coordinates]:gm.coordinates;for(const pl of polys)d+=ring(pl[0])}
  const c=p.pts[Math.floor(p.pts.length/2)];
  return`<svg viewBox="-2 -2 64 80"><path d="${d}" fill="none" stroke="#fff" stroke-width=".7" stroke-linejoin="round" opacity=".8"/><circle cx="${X(c[1])}" cy="${Y(c[0])}" r="3.4" fill="#ff2d2d" stroke="#fff" stroke-width="1"/></svg>`;
}

async function big(p){
  if(!p.pts)return;
  bmP=p;whole=false;
  const el=box();
  const ph=allPhotos(p),cp=ph[idx]||ph[0];
  el.innerHTML=`<img class="bg" src="${src(cp,true)}" alt="">
    <div class="bmap" id="bmap"></div>
    <button class="x" id="routeX" aria-label="닫기"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <button class="nat" id="nat" aria-label="전국"></button>
    <div class="bmfoot"><a class="gmap" id="gmap" target="_blank" rel="noopener">구글 지도</a><span class="attr">${MAPCFG.attribution}</span></div>
    <div class="msheet" id="msheet" hidden></div>`;
  el.classList.add("open");history.pushState({route:1},"");
  document.getElementById("routeX").onclick=()=>history.back();
  const s=p.pts[0];document.getElementById("gmap").href=MAPCFG.google(s[0],s[1]);
  if(!ok)return;
  bm=new maplibregl.Map({container:"bmap",style:MAPCFG.style({labels:true}),bounds:bounds(p.pts),
    fitBoundsOptions:{padding:{top:96,bottom:120,left:44,right:44}},minZoom:4.6,maxZoom:17.5,
    attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,renderWorldCopies:false});
  bm.touchZoomRotate.disableRotation();
  const g=await loadGeo().catch(()=>null);
  if(g&&bmP===p)document.getElementById("nat").innerHTML=tinySVG(g,p);
  document.getElementById("nat").onclick=()=>{ // 누르면 전국으로 물러나고, 다시 누르면 길로
    if(!bm)return;whole=!whole;sheetShow(false);
    if(whole)bm.fitBounds(MAPCFG.korea,{padding:{top:70,bottom:90,left:20,right:20},duration:1400});
    else bm.fitBounds(bounds(p.pts),{padding:{top:96,bottom:120,left:44,right:44},duration:1400});
  };
  const ready=()=>{
    if(!bm||bmP!==p)return;
    if(g){
      const code=p.code||"",reg=p.region||"";
      bm.addSource("sido",{type:"geojson",data:g.sido});
      bm.addSource("sigungu",{type:"geojson",data:g.sigungu});
      bm.addSource("sidoPt",{type:"geojson",data:g.sidoPt});
      bm.addSource("sigunguPt",{type:"geojson",data:g.sigunguPt});
      // 전국이 보일 때 그 지역을 빨갛게
      bm.addLayer({id:"mine-sido",type:"fill",source:"sido",filter:["==",["get","code"],code.slice(0,2)],maxzoom:8,
        paint:{"fill-color":"#ff2d2d","fill-opacity":["interpolate",["linear"],["zoom"],5,.85,6.5,.5,7.5,0]}},"water-edge");
      bm.addLayer({id:"mine-fill",type:"fill",source:"sigungu",filter:["==",["get","code"],code],
        paint:{"fill-color":"#ff2d2d","fill-opacity":["interpolate",["linear"],["zoom"],5,.95,8,.55,10,0]}},"water-edge");
      bm.addLayer({id:"sigungu-line",type:"line",source:"sigungu",minzoom:7,paint:{"line-color":"rgba(255,255,255,.35)","line-width":.8,"line-dasharray":[2,2]}});
      bm.addLayer({id:"sido-line",type:"line",source:"sido",paint:{"line-color":"rgba(255,255,255,.7)","line-width":["interpolate",["linear"],["zoom"],5,.7,9,1.4]}});
      bm.addLayer({id:"sido-lbl",type:"symbol",source:"sidoPt",maxzoom:8,
        layout:{"text-field":["get","name"],"text-font":["Noto Sans Regular"],"text-size":11},
        paint:{"text-color":"rgba(255,255,255,.75)","text-halo-color":"rgba(0,0,0,.5)","text-halo-width":1}});
      bm.addLayer({id:"sigungu-lbl",type:"symbol",source:"sigunguPt",minzoom:8,maxzoom:11.5,
        layout:{"text-field":["get","name"],"text-font":["Noto Sans Bold"],"text-size":12.5},
        paint:{"text-color":"#fff","text-halo-color":"rgba(0,0,0,.55)","text-halo-width":1.3}});
      const me=g.sigunguPt.features.find(f=>f.properties.code===code);
      if(me){bm.addSource("mine",{type:"geojson",data:{type:"Feature",properties:{n:reg},geometry:me.geometry}});
        bm.addLayer({id:"mine-dot",type:"circle",source:"mine",maxzoom:8,paint:{"circle-radius":6,"circle-color":"#ff2d2d","circle-stroke-color":"#fff","circle-stroke-width":1.5}});
        bm.addLayer({id:"mine-lbl",type:"symbol",source:"mine",maxzoom:8,
          layout:{"text-field":["get","n"],"text-font":["Noto Sans Bold"],"text-size":16,"text-anchor":"top","text-offset":[0,.7],"text-allow-overlap":true},
          paint:{"text-color":"#fff","text-halo-color":"rgba(0,0,0,.6)","text-halo-width":1.5}});}
    }
    // 길 둘레의 역·해변·산·공원 이름 (겹치면 중요한 것만: 작은 수가 먼저)
    if(p.marks)bm.addSource("marks",{type:"geojson",data:{type:"FeatureCollection",features:p.marks.map(([la,ln,n,t])=>({type:"Feature",properties:{n,t},geometry:{type:"Point",coordinates:[ln,la]}}))}}),
      bm.addLayer({id:"marks",type:"symbol",source:"marks",minzoom:10,
        layout:{"text-field":["get","n"],"text-font":["Noto Sans Bold"],"text-size":["match",["get","t"],1,13.5,2,12.5,11.5],"symbol-sort-key":["get","t"],"text-padding":6},
        paint:{"text-color":"#fff","text-halo-color":"rgba(0,0,0,.6)","text-halo-width":1.4}});
    addRoute(bm,p,4.5);
    bm.setLayerZoomRange("here",8,24);
    // 사진은 찍은 자리에 동그랗게 선다
    const c=cum(p.pts);markers=[];
    allPhotos(p).forEach((x,i)=>{
      const d=document.createElement("button");d.className="pm"+(i===idx?" on":"");d.setAttribute("aria-label","사진 "+(i+1));
      d.innerHTML=`<img src="${src(x,false)}" alt="">`;
      d.onclick=e=>{e.stopPropagation();pick(i)};
      markers.push(new maplibregl.Marker({element:d}).setLngLat(along(p.pts,x.at,c)).addTo(bm));
    });
    spread();
  };
  const far=()=>box().classList.toggle("far",bm.getZoom()<8.5);bm.on("zoom",far);
  // 겹친 사진은 둥글게 벌려 모두 누를 수 있게
  const spread=()=>{if(!bm||!markers.length)return;const P=markers.map(m=>bm.project(m.getLngLat())),used=new Set();
    P.forEach((q,i)=>{if(used.has(i))return;const g=[i];P.forEach((r,j)=>{if(j>i&&!used.has(j)&&Math.hypot(q.x-r.x,q.y-r.y)<44){g.push(j)}});
      g.forEach((k,n)=>{used.add(k);const a=n/g.length*2*Math.PI-Math.PI/2,R=g.length>1?26+g.length*2:0;markers[k].setOffset([Math.round(R*Math.cos(a)),Math.round(R*Math.sin(a))])})})};
  bm.on("zoomend",spread);bm.on("moveend",spread);
  if(bm.loaded())ready();else bm.on("load",ready);
  bm.on("click",()=>{sheetShow(false);markers.forEach(m=>m.getElement().classList.remove("sel"))});
}

function sheetShow(on,pt){
  const el=document.getElementById("msheet"),mp=document.getElementById("bmap");if(!el||!mp)return;
  el.hidden=!on;mp.style.bottom=on?el.offsetHeight+"px":"0";const ft=box().querySelector(".bmfoot");if(ft)ft.style.bottom=on?(el.offsetHeight+8)+"px":"";
  if(bm){bm.resize();if(on&&pt){const q=bm.project(pt),c=bm.getContainer();
    if(q.x<30||q.y<70||q.x>c.clientWidth-30||q.y>c.clientHeight-30)bm.easeTo({center:pt,duration:500})}}
}
/* 사진을 누르면 지도를 닫지 않고, 그 자리의 한마디가 아래에 뜬다 */
function pick(i){
  const p=bmP;if(!p)return;
  idx=i;const ph=allPhotos(p);
  const s=document.getElementById("strip");if(s)s.scrollLeft=i*s.clientWidth;
  setDot(ph[i].at);updateSay();
  markers.forEach((m,k)=>{m.getElement().classList.toggle("on",k===i);m.getElement().classList.toggle("sel",k===i)});
  const bg=box().querySelector(".bg");if(bg)bg.src=src(ph[i],true);
  sheet(p,i);
}
function sheet(p,i){
  const el=document.getElementById("msheet");if(!el)return;
  const all=allFeels(p),here=all.map((f,k)=>[f,k]).filter(([f])=>f.p===i);
  el.innerHTML=`<ul class="feels">${here.map(([f,k])=>feelHTML(p,f,k)).join("")}</ul>
    <div class="msay"><img src="${src(allPhotos(p)[i],false)}" alt=""><input id="mIn" enterkeyhint="send" autocomplete="off" placeholder="마음 남기기" aria-label="마음 남기기"><button class="send" id="mGo" aria-label="올리기"><svg class="i" viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></button></div>`;
  el.hidden=false;sheetShow(true,along(p.pts,allPhotos(p)[i].at));
  const inp=document.getElementById("mIn"),go=document.getElementById("mGo");
  inp.oninput=()=>go.classList.toggle("on",inp.value.trim().length>0);
  const send=()=>{const t=inp.value.trim();if(!t)return;
    const f={who:"나",t:t.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c])),p:i,n:0,mine:1};
    (myFeels[p.id]=myFeels[p.id]||[]).push(f);store.set("feels",myFeels);like(p,2);
    const fl=document.getElementById("feels");if(fl){const w=document.createElement("div");w.innerHTML=feelHTML(p,f,allFeels(p).length-1-p.feels.length);fl.appendChild(w.firstElementChild)}
    sheet(p,i)};
  go.onclick=send;inp.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();send()}};
  el.querySelector(".feels").onclick=e=>{const m=e.target.closest(".mt");if(!m)return;const k=m.dataset.k;metoo[k]=!metoo[k];store.set("metoo",metoo);
    m.classList.toggle("on",!!metoo[k]);m.textContent="나도 "+(metooCount(k,+m.dataset.b)||"")};
}
function closeBig(){
  const el=box();el.classList.remove("open");
  markers.forEach(m=>m.remove());markers=[];if(bm){bm.remove();bm=null}bmP=null;el.innerHTML="";
}
return{small,destroySmall,setDot,big,closeBig,along,ok,get map(){return bm}};
})();
