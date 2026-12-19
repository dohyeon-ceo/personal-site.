/* 길 위의 시간 — 2단계: 기록
 * 빨간 동그라미를 누르면 바로 시작한다. 아무것도 고르지 않는다.
 * 기록 중: 검은 화면에 시간, 그려지는 선, 멈춤 네모만.
 * 멈추면 앱이 기록을 스스로 정리하고(튄 점 빼기, 산행 뒤 차로 돌아온 부분 잘라내기,
 * 출발·도착 조금 자르기, 이동수단·멈춘 곳 알아내기) 이미 완성된 표지를 연다.
 * 시제품이라 실제 위치 대신 예시 이동 기록 세 가지를 차례로 쓴다:
 *   ① 정체가 있는 운전  ② 등산 뒤 차로 귀가  ③ 위치가 튀는 러닝
 */
(()=>{
"use strict";

/* ---------- 화면 ---------- */
const css=document.createElement("style");
css.textContent=`
.recs{position:fixed;inset:0;z-index:58;background:#000;color:#fff;display:none;touch-action:none;user-select:none;-webkit-user-select:none}
.recs.open{display:block}
.recs .clock{position:absolute;left:0;right:0;top:calc(56px + env(safe-area-inset-top));text-align:center;font-size:54px;font-weight:200;letter-spacing:.02em;font-variant-numeric:tabular-nums}
.recs svg{position:absolute;left:28px;top:170px;width:calc(100% - 56px);height:calc(100% - 370px);overflow:visible}
.recs path{fill:none;stroke:#fff;stroke-width:2.2;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:opacity .5s}
.recs path.cut{stroke:var(--red);stroke-width:3}
.recs .mode{position:absolute;left:0;right:0;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-size:15px;font-weight:600;opacity:0;transition:opacity .4s}
.recs .stop{position:absolute;left:50%;bottom:calc(44px + env(safe-area-inset-bottom));transform:translateX(-50%);width:76px;height:76px;border-radius:50%;border:3px solid #fff;display:flex;align-items:center;justify-content:center;transition:opacity .3s}
.recs .stop i{display:block;width:30px;height:30px;background:var(--red)}
.recs .stop:active i{transform:scale(.9)}
`;
document.head.appendChild(css);
const el=document.createElement("section");
el.className="recs";el.id="recs";
el.innerHTML=`<div class="clock" id="recClock">00:00</div>
<svg id="recSvg" preserveAspectRatio="xMidYMid meet"><path id="recLine"/></svg>
<div class="mode" id="recMode"></div>
<button class="stop" id="recStop" aria-label="멈춤"><i></i></button>`;
document.body.appendChild(el);

/* ---------- 예시 이동 기록 만들기 ---------- */
function rand(seed){let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296))}
// segs: [분, 시속(km), 고도 변화(m), 흔들림(센서), 꺾임]
function makeTrack({lat,lng,dt,seed,segs,loop}){
  const r=rand(seed),pts=[];let la=lat,ln=lng,alt=segs.alt0||40,t=0,hd=r()*Math.PI*2;
  const total=segs.reduce((a,s)=>a+s[0],0)*60;
  const kLat=1/110574,kLng=1/(111320*Math.cos(lat*Math.PI/180));
  for(const[m,v,dAlt,vib,turn]of segs){
    const n=Math.round(m*60/dt);
    for(let i=0;i<n;i++){
      const kmh=Array.isArray(v)?v[0]+(v[1]-v[0])*r():v;
      const step=kmh/3.6*dt;
      if(loop)hd=loop+(t/total)*Math.PI*2+Math.sin(t/400)*.5+(r()-.5)*.3;else hd+=(r()-.5)*turn;
      la+=Math.sin(hd)*step*kLat;ln+=Math.cos(hd)*step*kLng;alt+=dAlt/n+(r()-.5)*.6;t+=dt;
      pts.push({t,la,ln,alt,vib:vib*(.8+r()*.4)});
    }
  }
  return pts;
}
function SAMPLES(){
  // ① 바닷가 국도 운전. 중간에 12분 동안 거의 기어가는 정체
  const drive=makeTrack({lat:34.84,lng:128.40,dt:10,seed:31,segs:[
    [3,[15,30],0,.3,.4],[15,[65,82],5,.3,.12],[12,[2,8],0,.25,.05],[18,[68,85],-5,.3,.12],[2,[10,25],0,.3,.4]]});
  // ② 등산(오르막·정상에서 40분·내리막) 뒤 끄는 걸 잊고 차로 귀가
  const hike=makeTrack({lat:35.30,lng:127.70,dt:10,seed:47,segs:[
    [10,[2.5,4],5,.1,.5],[140,[1.2,2.6],880,.1,.7],[40,[0,.15],0,.02,.1],[100,[2,3.4],-860,.1,.7],[6,[0,.2],0,.02,.1],
    [60,[55,82],-120,.3,.1]]});
  // ③ 강변 러닝. 위치가 다섯 번 튐, 중간에 3분 숨 고르기
  const run=makeTrack({lat:37.528,lng:126.934,dt:5,seed:59,loop:.4,segs:[[30,[9.2,11],0,.5,0],[3,[0,.2],0,.05,0],[25,[9.4,11.4],0,.5,0]]});
  [120,260,430,555,640].forEach((i,k)=>{const p=run[i];const a=k*1.7;p.la+=Math.sin(a)*.0062;p.ln+=Math.cos(a)*.0071;});
  return [
    {pts:drive,photos:[{t:9*60,f:"ph49"},{t:36*60,f:"ph47"},{t:49*60,f:"ph48"}]},
    {pts:hike,photos:[{t:40*60,f:"ph06"},{t:160*60,f:"ph04"},{t:178*60,f:"ph05"}]},
    {pts:run,photos:[{t:12*60,f:"ph18"},{t:31*60,f:"ph19"},{t:52*60,f:"ph16"}]}
  ];
}

/* ---------- 앱이 스스로 알아내기 ---------- */
const R=6371000,rad=Math.PI/180;
function dist(a,b){const dl=(b.la-a.la)*rad,dn=(b.ln-a.ln)*rad;const x=Math.sin(dl/2)**2+Math.cos(a.la*rad)*Math.cos(b.la*rad)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};

function analyze(raw,photos){
  const N=raw.length,state=new Array(N).fill("ok");

  // 1) 위치가 튄 점은 빼고 이어 준다: 말이 안 되는 속도로 갔다가 바로 돌아오는 점
  let last=0;
  for(let i=1;i<N;i++){
    const d=dist(raw[last],raw[i]),dt=raw[i].t-raw[last].t,v=d/dt;
    const back=i+1<N&&dist(raw[last],raw[i+1])<d*.35;
    if(v>45||(v>12&&back)){state[i]="jump";continue}
    last=i;
  }
  let K=raw.map((p,i)=>i).filter(i=>state[i]==="ok");

  // 2) 1분 구간 속도 (평균 하나가 아니라 구간마다 본다)
  const speeds=idx=>{
    const cd=[0];for(let k=1;k<idx.length;k++)cd.push(cd[k-1]+dist(raw[idx[k-1]],raw[idx[k]]));
    const vw=idx.map((_,k)=>{let a=k,b=k;while(a>0&&raw[idx[k]].t-raw[idx[a]].t<30)a--;while(b<idx.length-1&&raw[idx[b]].t-raw[idx[k]].t<30)b++;
      const dt=raw[idx[b]].t-raw[idx[a]].t;return dt?(cd[b]-cd[a])/dt*3.6:0});
    return{cd,vw};
  };
  let{vw}=speeds(K);

  // 3) 산행 뒤 끄는 걸 잊고 차로 돌아왔다면 그 부분을 잘라 낸다
  let footSec=0,vehSec=0;
  for(let k=1;k<K.length;k++){
    const dt=raw[K[k]].t-raw[K[k-1]].t;
    if(vw[k]>.5&&vw[k]<12)footSec+=dt;
    if(vw[k]>25&&footSec>=1800&&vehSec<60){
      let e=k,held=0;while(e<K.length&&vw[e]>20){held=raw[K[e]].t-raw[K[k]].t;e++}
      if(held>=240){ // 4분 넘게 차 속도 → 여기부터는 귀가
        let c=k;while(c>0&&vw[c-1]>1)c--;                       // 차에 타기 전 멈춘 곳까지
        while(c>0&&vw[c-1]<=1&&raw[K[k]].t-raw[K[c-1]].t<900)c--; // 주차장에서 멈춘 시간까지
        for(let j=c;j<K.length;j++)state[K[j]]="tail";
        K=K.slice(0,c);vw=vw.slice(0,c);break;
      }
    }
    if(vw[k]>25)vehSec+=dt;
  }
  if(K.length<3)return null;

  // 4) 이동수단: 가장 빨랐던 구간 + 움직일 때 속도 + 오르내림 + 흔들림 센서
  const moving=vw.filter(v=>v>1),vmax=Math.max(...vw),p50=median(moving);
  let climb=0,a0=raw[K[0]].alt;for(const i of K){const a=raw[i].alt;if(a>a0+3){climb+=a-a0;a0=a}else if(a<a0-3)a0=a}
  const dur=(raw[K[K.length-1]].t-raw[K[0]].t)/60,vib=median(K.map(i=>raw[i].vib));
  let mode;
  if(vmax>40)mode=vib>.6?"오토바이":"차";                // 막혀서 느려져도 가장 빨랐던 구간이 차다
  else if(vmax>16&&p50>11)mode="자전거";
  else if(climb>250&&dur>60)mode="등산";
  else if(p50>6.5)mode="러닝";
  else mode="걷기";

  // 5) 느린 이유: 경사인지 정체인지
  let jam=0,steep=0;
  for(let k=1;k<K.length;k++){
    const dt=raw[K[k]].t-raw[K[k-1]].t,d=dist(raw[K[k-1]],raw[K[k]])||1,g=Math.abs(raw[K[k]].alt-raw[K[k-1]].alt)/d;
    const slow=vw[k]>1&&vw[k]<p50*.45;
    if(slow&&g>.06)steep+=dt;else if(slow&&(mode==="차"||mode==="오토바이"))jam+=dt;
  }

  // 6) 오래 멈춘 곳
  const stops=[];let s0=-1;
  for(let k=0;k<=K.length;k++){
    const still=k<K.length&&vw[k]<.8;
    if(still&&s0<0)s0=k;
    if(!still&&s0>=0){const m=(raw[K[k-1]].t-raw[K[s0]].t)/60;if(m>=2)stops.push({a:K[s0],b:K[k-1],min:Math.round(m),alt:raw[K[s0]].alt});s0=-1}
  }
  const top=stops.slice().sort((x,y)=>y.min-x.min)[0];

  // 7) 출발과 도착은 조금 잘라 집이 드러나지 않게 (앞뒤 250m)
  let cd=0,f=0;while(f<K.length-1&&cd<250){cd+=dist(raw[K[f]],raw[K[f+1]]);f++}
  cd=0;let b=K.length-1;while(b>f&&cd<250){cd+=dist(raw[K[b-1]],raw[K[b]]);b--}
  for(let k=0;k<f;k++)state[K[k]]="home";for(let k=b+1;k<K.length;k++)state[K[k]]="home";
  const S=K.slice(f,b+1);

  // 8) 사진은 찍은 시간으로 길 위 자리를 찾는다
  const tot=[0];for(let k=1;k<S.length;k++)tot.push(tot[k-1]+dist(raw[S[k-1]],raw[S[k]]));
  const L=tot[tot.length-1]||1,tEnd=raw[K[K.length-1]].t;
  const ph=photos.filter(p=>p.t<=tEnd).map(p=>{let k=0;while(k<S.length-1&&raw[S[k]].t<p.t)k++;return{f:p.f,t:p.t,at:Math.max(.02,Math.min(.98,tot[k]/L))}});
  let stopAt=ph.length>>1;
  if(top){const i=ph.findIndex(p=>p.t>=raw[top.a].t-120&&p.t<=raw[top.b].t+120);if(i>=0)stopAt=i}

  // 9) 제목과 한마디 말머리
  const km=L/1000,kmS=km<10?km.toFixed(1):Math.round(km);
  const peak=top&&top.alt>=Math.max(...K.map(i=>raw[i].alt))-60;
  let title,hint;
  if(mode==="등산"&&top){title=`${peak?"정상에서":"산에서"} 보낸\n${top.min}분`;hint=`${peak?"가장 높은 곳에서":"산 중턱에서"} ${top.min}분 머물렀다`}
  else if((mode==="차"||mode==="오토바이")&&jam>180){title=`막혀도\n좋았던 ${Math.round(dur)}분`;hint=`길이 ${Math.round(jam/60)}분 막혔다`}
  else if(mode==="러닝"){title=`${kmS}킬로`;hint=top?`${top.min}분 숨 고른 곳`:""}
  else{title=`${kmS}km`;hint=top?`${top.min}분 머문 곳`:""}

  const step=Math.max(1,Math.ceil(S.length/300));
  const pts=S.filter((_,k)=>k%step===0||k===S.length-1).map(i=>[+raw[i].la.toFixed(5),+raw[i].ln.toFixed(5)]);
  const TAGS={등산:["산","능선"],차:["드라이브","바다"],오토바이:["드라이브","바람"],러닝:["러닝","강","도시"],자전거:["자전거","바람"],걷기:["혼자","골목"]};
  const now=hourBucket(new Date().getHours());
  return{state,mode,min:Math.max(1,Math.round(dur)),km:+km.toFixed(1),pts,lat:pts[0][0],lng:pts[0][1],photos:ph.length?ph:[{f:"ph06",at:.5}],
    stopAt,title,hint,tags:TAGS[mode],when:[now],jamMin:Math.round(jam/60),steepMin:Math.round(steep/60)};
}

/* ---------- 기록 중 화면 ---------- */
const svg=document.getElementById("recSvg"),line=document.getElementById("recLine"),clock=document.getElementById("recClock");
const proj=p=>[p.ln*Math.cos(p.la*rad)*1e4,-p.la*1e4];
function box(list){let a=1/0,b=-1/0,c=1/0,d=-1/0;for(const[x,y]of list){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
  const w=Math.max(b-a,.5),h=Math.max(d-c,.5),pad=Math.max(w,h)*.06;return[a-pad,c-pad,w+2*pad,h+2*pad]}
const dpath=list=>list.length?"M"+list.map(q=>q[0].toFixed(2)+" "+q[1].toFixed(2)).join("L"):"";
const fmtClock=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=s%60,z=n=>String(n).padStart(2,"0");return h?`${h}:${z(m)}:${z(x)}`:`${z(m)}:${z(x)}`};

let run=null;
const PLAY=9000; // 예시 기록을 9초에 걸쳐 빠르게 보여 준다
function start(){
  const all=SAMPLES(),n=store.get("recN",0)%all.length;store.set("recN",n+1);
  const smp=all[n],P=smp.pts.map(proj);
  run={smp,P,t0:performance.now(),idx:0,raf:0,done:false};
  svg.querySelectorAll(".cut,.clean").forEach(x=>x.remove());
  line.style.opacity=1;line.setAttribute("d","");clock.textContent="00:00";
  document.getElementById("recMode").style.opacity=0;document.getElementById("recStop").style.opacity=1;
  el.classList.add("open");
  const tick=now=>{
    if(!run||run.done)return;
    const real=now-run.t0,f=Math.min(1,real/PLAY),i=Math.max(1,Math.floor(f*(P.length-1)));
    const pts=smp.pts;
    clock.textContent=fmtClock(f<1?pts[i].t:pts[pts.length-1].t+(real-PLAY)/1000);
    if(i!==run.idx){run.idx=i;const seen=P.slice(0,i+1);line.setAttribute("d",dpath(seen));svg.setAttribute("viewBox",box(seen).join(" "))}
    run.raf=requestAnimationFrame(tick);
  };
  run.raf=requestAnimationFrame(tick);
}

/* 멈추면: 앱이 정리하는 모습을 잠깐 보여 주고, 완성된 표지로 */
function stop(){
  if(!run||run.done)return;run.done=true;cancelAnimationFrame(run.raf);
  const{smp,P}=run,raw=smp.pts.slice(0,run.idx+1);
  document.getElementById("recStop").style.opacity=0;
  const res=raw.length>20?analyze(raw,smp.photos):null;
  if(!res){el.classList.remove("open");run=null;return}
  const NS="http://www.w3.org/2000/svg";
  line.setAttribute("d",dpath(P.slice(0,raw.length)));
  // 빼낸 부분을 빨갛게
  const cuts=[];let cur=null;
  for(let i=0;i<raw.length;i++){
    if(res.state[i]==="ok"){if(cur){cur.push(P[i]);cuts.push(cur);cur=null}continue}
    if(!cur)cur=i>0?[P[i-1]]:[];cur.push(P[i]);
  }
  if(cur)cuts.push(cur);
  for(const c of cuts){const p=document.createElementNS(NS,"path");p.setAttribute("class","cut");p.setAttribute("d",dpath(c));p.style.opacity=0;svg.appendChild(p)}
  const clean=document.createElementNS(NS,"path");clean.setAttribute("class","clean");
  clean.setAttribute("d",dpath(raw.map((p,i)=>res.state[i]==="ok"?P[i]:null).filter(Boolean)));clean.style.opacity=0;svg.appendChild(clean);
  const vb0=svg.getAttribute("viewBox").split(" ").map(Number),vb1=box(raw.map((p,i)=>res.state[i]==="ok"?P[i]:null).filter(Boolean));
  requestAnimationFrame(()=>svg.querySelectorAll(".cut").forEach(c=>c.style.opacity=1));
  setTimeout(()=>{
    line.style.opacity=0;clean.style.opacity=1;svg.querySelectorAll(".cut").forEach(c=>c.style.opacity=0);
    const t0=performance.now();
    const zoom=t=>{const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);svg.setAttribute("viewBox",vb0.map((v,j)=>v+(vb1[j]-v)*e).join(" "));if(k<1)requestAnimationFrame(zoom)};
    requestAnimationFrame(zoom);
  },900);
  setTimeout(()=>{const m=document.getElementById("recMode");m.textContent=`${res.mode} · ${fmtMin(res.min)}`;m.style.opacity=1},1500);
  setTimeout(()=>{el.classList.remove("open");run=null;openEditor(res)},2700);
}

document.getElementById("recStop").onclick=stop;
document.getElementById("recBtn").onclick=start;
document.getElementById("meGrid")&&document.getElementById("meGrid").addEventListener("click",e=>{if(e.target.closest("#meNew")){e.stopImmediatePropagation();start()}},true);

// 확인용
window.__road={SAMPLES,analyze};
})();
