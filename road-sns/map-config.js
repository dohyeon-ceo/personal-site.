/* 지도 주소와 모양은 이 파일 하나에만 둔다.
 * 나중에 카카오·네이버 지도로 바꿀 때는 이 파일만 고치면 된다.
 * 지도 재료: MapLibre GL JS (BSD-3) + OpenFreeMap (열쇠·비용 없음, 데이터 © OpenStreetMap)
 * 경계: 통계청 센서스용 행정구역경계 2018 (southkorea-maps 정리본), geo/ 폴더
 */
window.MAPCFG=(()=>{
const TILES="https://tiles.openfreemap.org/planet";
const GLYPHS="https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const FONT=["Noto Sans Regular"],FONT_B=["Noto Sans Bold"];

// 한글 이름만 (name:ko가 없으면 원래 이름, 한국에선 대개 한글)
const NAME=["coalesce",["get","name:ko"],["get","name"]];
// 군사시설은 이름과 모양을 그리지 않는다
const NO_MIL=["all",["!=",["get","class"],"military"],["!=",["get","subclass"],"military"]];
const W="rgba(255,255,255,";

function style({labels=true,small=false}={}){
  const k=small?.6:1;
  const road=(cls,w,op)=>({
    id:"road-"+cls.join("-"),type:"line",minzoom:cls.includes("motorway")?7:9,source:"omt","source-layer":"transportation",
    filter:["all",["in",["get","class"],["literal",cls]],["!=",["get","brunnel"],"tunnel"]],
    layout:{"line-cap":"round","line-join":"round"},
    paint:{"line-color":W+op+")","line-width":["interpolate",["exponential",1.5],["zoom"],8,w[0]*k,13,w[1]*k,17,w[2]*k]}
  });
  const layers=[
    // 땅은 칠하지 않는다(투명). 물가와 해안선만 얇은 흰 선
    {id:"water-edge",type:"line",source:"omt","source-layer":"water",paint:{"line-color":W+".75)","line-width":["interpolate",["linear"],["zoom"],5,.5*k,12,1*k,16,1.4*k]}},
    {id:"waterway",type:"line",source:"omt","source-layer":"waterway",minzoom:9,paint:{"line-color":W+".5)","line-width":["interpolate",["linear"],["zoom"],10,.4*k,16,1.2*k]}},
    road(["path","track"],[.2,.6,1.1],".45"),
    road(["minor","service"],[.2,.7,2.2],".5"),
    road(["tertiary","secondary"],[.4,1.1,3],".65"),
    road(["primary","trunk","motorway"],[.6,1.5,3.6],".8"),
    {id:"rail",type:"line",source:"omt","source-layer":"transportation",minzoom:10,filter:["==",["get","class"],"rail"],paint:{"line-color":W+".4)","line-width":.8*k,"line-dasharray":[3,3]}}
  ];
  if(labels) layers.push(
    {id:"lbl-water",type:"symbol",source:"omt","source-layer":"water_name",minzoom:9,layout:{"text-field":NAME,"text-font":FONT,"text-size":11,"symbol-sort-key":30},
      paint:{"text-color":W+".85)","text-halo-color":"rgba(0,0,0,.55)","text-halo-width":1.2}},
    {id:"lbl-peak",type:"symbol",source:"omt","source-layer":"mountain_peak",minzoom:10,filter:NO_MIL,
      layout:{"text-field":["concat","▲ ",NAME],"text-font":FONT,"text-size":11.5,"symbol-sort-key":["coalesce",["get","rank"],20]},
      paint:{"text-color":"#fff","text-halo-color":"rgba(0,0,0,.6)","text-halo-width":1.3}},
    {id:"lbl-poi",type:"symbol",source:"omt","source-layer":"poi",minzoom:12,
      filter:["all",NO_MIL,["in",["get","class"],["literal",["railway","beach","park","attraction","national_park","museum"]]]],
      layout:{"text-field":NAME,"text-font":FONT,"text-size":["match",["get","class"],"railway",13,11.5],
        "symbol-sort-key":["match",["get","class"],"railway",1,"beach",2,"attraction",3,5]},
      paint:{"text-color":"#fff","text-halo-color":"rgba(0,0,0,.6)","text-halo-width":1.3}},
    {id:"lbl-place",type:"symbol",source:"omt","source-layer":"place",minzoom:11,
      filter:["in",["get","class"],["literal",["suburb","quarter","neighbourhood","village","town"]]],
      layout:{"text-field":NAME,"text-font":FONT_B,"text-size":12,"symbol-sort-key":["coalesce",["get","rank"],20]},
      paint:{"text-color":W+".9)","text-halo-color":"rgba(0,0,0,.55)","text-halo-width":1.3}}
  );
  return{version:8,glyphs:GLYPHS,sources:{omt:{type:"vector",url:TILES}},layers};
}

return{
  style,
  attribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  geo:{sido:"geo/sido.json",sigungu:"geo/sigungu.json",tiny:"geo/sido-tiny.json"},
  korea:[[124.5,33.0],[131.0,38.65]],
  // 구글 지도는 버튼으로 열기만 한다 (화면·장소 정보를 앱에 저장하지 않음)
  google:(lat,lng)=>`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
};
})();
