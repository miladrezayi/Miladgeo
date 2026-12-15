#!/usr/bin/env python3
from pathlib import Path

path = Path("Indexxx149.html")
if not path.is_file():
    raise SystemExit("Indexxx149.html is missing from the repository root.")
src = path.read_text(encoding="utf-8")

if 'id="m18AerialStage"' in src:
    print("Menu 18 aerial map patch is already present.")
    raise SystemExit(0)

html_anchor = '<div class="m18-dial-wrap">'
start_anchor = '<button class="m18-tool primary m18-wide" id="m18Start" type="button">🧭 شروع قطب‌نما</button>'
css_anchor = '<style id="m19c-camera-style">'
js_anchor = '/* MENU 13 — PROFESSIONAL HEIGHT & LEVELLING ENGINE */'
old_update = "function update18(deg){if(!Number.isFinite(deg))return;deg=normDeg(deg);m18Heading=deg;setText('m18Azimuth',deg.toFixed(1)+'°');setText('m18Dms',dms(deg));setText('m18Direction',dirName(deg));var dial=q18('m18Dial');if(dial&&!m18Locked)dial.style.transform='rotate('+(-deg)+'deg)';updateDelta()}"

for marker, label in ((html_anchor, "compass markup"), (start_anchor, "compass start button"), (css_anchor, "Menu 19 style anchor"), (js_anchor, "Menu 13 script anchor"), (old_update, "compass heading updater")):
    if src.count(marker) != 1:
        raise SystemExit("Expected exactly one " + label + "; found " + str(src.count(marker)))

switch_html = r"""
<div class="m18-live-switch" role="group" aria-label="حالت نمایش قطب‌نمای زنده">
<button class="active" id="m18ViewCompass" type="button" aria-pressed="true">🧭 قطب‌نما</button>
<button id="m18ViewAerial" type="button" aria-pressed="false">🛰️ تصویر هوایی</button>
</div>
"""

aerial_html = r"""
<div class="m18-aerial-stage" id="m18AerialStage" hidden>
  <div class="m18-aerial-top">
    <div class="m18-aerial-read"><small>HEADING</small><strong id="m18AerialHeading">—°</strong></div>
    <div class="m18-aerial-read"><small>GPS POSITION · WGS84</small><strong class="m18-aerial-coordinate" id="m18AerialCoords">موقعیت دریافت نشده</strong></div>
  </div>
  <div class="m18-aerial-map" id="m18AerialMap" aria-label="نقشه هوایی موقعیت فعلی">
    <div id="m18AerialTiles"></div>
    <div class="m18-aerial-compass" id="m18AerialRose"><svg id="m18AerialRoseSvg" viewBox="0 0 300 300" role="img" aria-label="حلقه درجه‌بندی قطب‌نما"></svg></div>
    <div class="m18-aerial-pin" id="m18AerialPin"></div>
    <div class="m18-aerial-map-hint" id="m18AerialHint">برای نمایش تصویر هوایی، «موقعیت من» را بزنید.</div>
    <div class="m18-aerial-attrib" id="m18AerialAttrib">Imagery © Esri, Maxar, Earthstar Geographics</div>
  </div>
  <div class="m18-aerial-controls">
    <button id="m18AerialLocate" type="button">📍 موقعیت من</button>
    <button id="m18AerialZoomIn" type="button" aria-label="بزرگ‌نمایی">＋</button>
    <button id="m18AerialZoomOut" type="button" aria-label="کوچک‌نمایی">−</button>
    <select id="m18AerialLayer" aria-label="نوع تصویر نقشه">
      <option value="satellite">ماهواره‌ای</option>
      <option value="hybrid">ترکیبی + نام معابر</option>
    </select>
  </div>
  <div class="m18-aerial-status" id="m18AerialStatus">GPS هنوز فعال نشده است.</div>
  <div class="m18-aerial-note">تصویر هوایی به اینترنت نیاز دارد. حلقه جهت با سنسور گوشی می‌چرخد؛ نقشه در حالت شمال‌بالا باقی می‌ماند.</div>
</div>
"""

css = r"""
<style id="m18-aerial-map-style">
.m18-live-switch{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:0 0 9px}
.m18-live-switch button{min-height:43px;border:2px solid #596657;border-radius:11px;background:linear-gradient(#f7faf6,#c8d1c5);font:900 13px Tahoma,Arial,sans-serif;color:#263126}
.m18-live-switch button.active{background:linear-gradient(145deg,#c7f1bc,#65a957);border-color:#376c36;box-shadow:inset 0 1px #fff,0 2px 6px #0002}
.m18-aerial-stage[hidden]{display:none!important}
.m18-aerial-stage{margin:0 0 9px;padding:8px;border-radius:14px;background:linear-gradient(145deg,#e7ece4,#cbd5c9);border:2px solid #6b7769}
.m18-aerial-top{display:grid;grid-template-columns:.7fr 1.3fr;gap:7px;margin-bottom:7px}
.m18-aerial-read{min-width:0;padding:7px 8px;border-radius:10px;background:#17231b;color:#eaf4e9;border:1px solid #687c68;text-align:center}
.m18-aerial-read small{display:block;font:800 9px Arial,Tahoma,sans-serif;letter-spacing:1px;color:#c3d6c1}
.m18-aerial-read strong{display:block;margin-top:3px;color:#8fe087;font:1000 21px Arial,Tahoma,sans-serif;direction:ltr;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m18-aerial-read .m18-aerial-coordinate{font-size:11px;color:#fff;letter-spacing:0}
.m18-aerial-map{position:relative;width:100%;height:clamp(390px,62dvh,620px);min-height:390px;overflow:hidden;border-radius:11px;background:linear-gradient(145deg,#65745c,#303d32);border:2px solid #344537;touch-action:none;isolation:isolate}
#m18AerialTiles{position:absolute;inset:0;overflow:hidden}
#m18AerialTiles img{position:absolute;width:256px;height:256px;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none}
.m18-aerial-compass{position:absolute;left:50%;top:50%;width:min(78vw,300px);aspect-ratio:1/1;transform:translate(-50%,-50%);pointer-events:none;filter:drop-shadow(0 3px 7px rgba(0,0,0,.5));z-index:3}
.m18-aerial-compass svg{display:block;width:100%;height:100%;overflow:visible}
.m18-aerial-compass .rose-disc{fill:rgba(15,24,17,.32);stroke:rgba(255,255,255,.82);stroke-width:2}
.m18-aerial-compass .rose-inner{fill:none;stroke:rgba(255,255,255,.72);stroke-width:1.2}
.m18-aerial-compass .rose-tick{stroke:rgba(255,255,255,.9);stroke-width:1.4}
.m18-aerial-compass .rose-major{stroke:#fff;stroke-width:2.4}
.m18-aerial-compass .rose-label{font:900 10px Arial,Tahoma,sans-serif;fill:#fff;text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:2px}
.m18-aerial-compass .rose-cardinal{font:1000 17px Arial,Tahoma,sans-serif;fill:#fff;text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:rgba(0,0,0,.65);stroke-width:2.5px}
.m18-aerial-compass .rose-north{fill:#ff4a32;stroke:#fff;stroke-width:1}
.m18-aerial-compass .rose-south{fill:#f4f6ed;stroke:#263126;stroke-width:1}
.m18-aerial-pin{position:absolute;left:50%;top:50%;width:18px;height:18px;border-radius:50%;border:4px solid #fff;background:#e83f30;box-shadow:0 1px 5px #000;transform:translate(-50%,-50%);z-index:4;pointer-events:none}
.m18-aerial-pin:after{content:'';position:absolute;left:50%;top:8px;width:2px;height:23px;background:#fff;transform:translateX(-50%);box-shadow:0 1px 2px #000}
.m18-aerial-attrib{position:absolute;left:5px;bottom:4px;z-index:5;padding:3px 5px;border-radius:5px;background:rgba(0,0,0,.58);color:#fff;font:9px Arial,sans-serif;direction:ltr;pointer-events:none}
.m18-aerial-map-hint{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:6;max-width:90%;padding:7px 11px;border-radius:20px;background:rgba(0,0,0,.72);color:#fff;font:800 11px Tahoma,Arial,sans-serif;text-align:center;white-space:normal;pointer-events:none}
.m18-aerial-controls{display:grid;grid-template-columns:1.2fr .55fr .55fr 1.15fr;gap:6px;margin-top:8px;align-items:stretch}
.m18-aerial-controls button,.m18-aerial-controls select{min-width:0;min-height:42px;border:2px solid #596657;border-radius:9px;background:linear-gradient(#f7faf6,#c8d1c5);color:#1d2b1f;font:900 12px Tahoma,Arial,sans-serif;padding:4px}
.m18-aerial-controls button:first-child{background:linear-gradient(#b8edaa,#78bd68)}
.m18-aerial-controls select{direction:rtl;font-size:10px}
.m18-aerial-status{margin-top:7px;min-height:20px;text-align:center;color:#28392b;font:800 11px/1.7 Tahoma,Arial,sans-serif}
.m18-aerial-note{margin-top:5px;text-align:center;color:#536052;font:10px/1.7 Tahoma,Arial,sans-serif}
@media(max-width:390px){.m18-aerial-controls{grid-template-columns:1.15fr .5fr .5fr 1.1fr;gap:4px}.m18-aerial-controls button,.m18-aerial-controls select{font-size:10px;padding:3px}.m18-aerial-map{height:clamp(370px,60dvh,560px);min-height:370px}.m18-aerial-compass{width:min(76vw,270px)}}
</style>
"""

js = r"""
<script id="m18-aerial-runtime">
(function(){
'use strict';
var a18={lat:null,lng:null,gpsLat:null,gpsLng:null,zoom:18,layer:'satellite',watch:null,follow:true,drag:null};
function el(id){return document.getElementById(id)}
function status(t){var e=el('m18AerialStatus');if(e)e.textContent=t}
function mapWorld(lat,lng,z){
 var n=Math.pow(2,z),r=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
 return {x:(lng+180)/360*n*256,y:(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n*256};
}
function worldGeo(x,y,z){
 var n=Math.pow(2,z)*256,lon=x/n*360-180,merc=1-2*y/n;
 return {lat:180/Math.PI*Math.atan(Math.sinh(Math.PI*merc)),lng:((lon+540)%360)-180};
}
function tileUrl(x,y,z){
 var n=Math.pow(2,z),tx=((x%n)+n)%n;
 if(y<0||y>=n)return '';
 if(a18.layer==='hybrid')return 'https://mt1.google.com/vt/lyrs=s,h&x='+tx+'&y='+y+'&z='+z;
 return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+tx;
}
function placeAerialPin(){
 var box=el('m18AerialMap'),rose=el('m18AerialRose'),pin=el('m18AerialPin');
 if(!box||!rose||!pin||a18.lat==null||a18.gpsLat==null)return;
 var c=mapWorld(a18.lat,a18.lng,a18.zoom),p=mapWorld(a18.gpsLat,a18.gpsLng,a18.zoom),world=Math.pow(2,a18.zoom)*256,dx=p.x-c.x,dy=p.y-c.y;
 if(dx>world/2)dx-=world;if(dx<-world/2)dx+=world;
 var x=box.clientWidth/2+dx,y=box.clientHeight/2+dy;
 pin.style.left=x+'px';pin.style.top=y+'px';rose.style.left=x+'px';rose.style.top=y+'px';
 var visible=x>-35&&x<box.clientWidth+35&&y>-35&&y<box.clientHeight+35;
 rose.style.display=visible?'block':'none';pin.style.display=visible?'block':'none';
}
function renderTiles(){
 var box=el('m18AerialMap'),tiles=el('m18AerialTiles');
 if(!box||!tiles||a18.lat==null||a18.lng==null)return;
 var w=Math.max(1,box.clientWidth),h=Math.max(1,box.clientHeight),c=mapWorld(a18.lat,a18.lng,a18.zoom);
 var left=c.x-w/2,top=c.y-h/2,x0=Math.floor(left/256),x1=Math.floor((left+w)/256),y0=Math.floor(top/256),y1=Math.floor((top+h)/256);
 var frag=document.createDocumentFragment();
 for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
  var url=tileUrl(x,y,a18.zoom);if(!url)continue;
  var im=document.createElement('img');im.alt='';im.draggable=false;im.loading='lazy';im.decoding='async';
  im.style.left=(x*256-left)+'px';im.style.top=(y*256-top)+'px';im.src=url;frag.appendChild(im);
 }
 tiles.innerHTML='';tiles.appendChild(frag);placeAerialPin();
}
function fmtCoord(lat,lng){return lat.toFixed(5)+'° '+(lat>=0?'N':'S')+'  ·  '+lng.toFixed(5)+'° '+(lng>=0?'E':'W')}
function startGPS(){
 if(!navigator.geolocation){status('این محیط به GPS دسترسی ندارد.');return}
 if(a18.watch!==null){try{navigator.geolocation.clearWatch(a18.watch)}catch(e){}a18.watch=null}
 a18.follow=true;status('در حال دریافت موقعیت دقیق GPS…');
 var hint=el('m18AerialHint');if(hint){hint.style.display='block';hint.textContent='در حال دریافت موقعیت GPS…'}
 a18.watch=navigator.geolocation.watchPosition(function(pos){
  var lat=Number(pos.coords.latitude),lng=Number(pos.coords.longitude),acc=Number(pos.coords.accuracy);
  if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
  a18.gpsLat=lat;a18.gpsLng=lng;
  if(a18.follow||a18.lat===null){a18.lat=lat;a18.lng=lng}
  var coord=el('m18AerialCoords');if(coord)coord.textContent=fmtCoord(lat,lng);
  if(hint)hint.style.display='none';
  status('GPS زنده فعال · دقت موقعیت '+(Number.isFinite(acc)?Math.round(acc)+' متر':'نامشخص')+' · نقشه را لمس و جابه‌جا کن.');
  renderTiles();
 },function(err){
  var msg=err&&err.code===1?'مجوز مکان داده نشد؛ دسترسی Location را برای MiladGeo فعال کن.':err&&err.code===2?'موقعیت GPS پیدا نشد؛ GPS و فضای باز را بررسی کن.':'دریافت GPS زمان‌بر شد؛ دوباره موقعیت من را بزن.';
  status(msg);if(hint){hint.style.display='block';hint.textContent=msg}
 },{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
}
function stopGPS(){if(a18.watch!==null){try{navigator.geolocation.clearWatch(a18.watch)}catch(e){}a18.watch=null}}
function setView(which){
 var compass=el('m18CompassDialWrap'),stage=el('m18AerialStage'),b1=el('m18ViewCompass'),b2=el('m18ViewAerial'),isMap=which==='aerial';
 if(compass)compass.style.display=isMap?'none':'block';
 if(stage)stage.hidden=!isMap;
 if(b1){b1.classList.toggle('active',!isMap);b1.setAttribute('aria-pressed',String(!isMap))}
 if(b2){b2.classList.toggle('active',isMap);b2.setAttribute('aria-pressed',String(isMap))}
 if(isMap){if(a18.lat!==null)setTimeout(renderTiles,50);if(a18.watch===null)startGPS()}
 else stopGPS();
}
function zoom(delta){if(a18.lat===null){status('ابتدا موقعیت من را دریافت کن.');return}a18.zoom=Math.max(14,Math.min(20,a18.zoom+delta));renderTiles()}
function buildRose(){
 var svg=el('m18AerialRoseSvg');if(!svg||svg.dataset.built==='1')return;
 var ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g');g.id='m18AerialRoseGroup';
 function add(tag,attrs,parent){var n=document.createElementNS(ns,tag);Object.keys(attrs).forEach(function(k){n.setAttribute(k,attrs[k])});(parent||g).appendChild(n);return n}
 add('circle',{cx:150,cy:150,r:143,class:'rose-disc'});
 add('circle',{cx:150,cy:150,r:119,class:'rose-inner'});
 for(var d=0;d<360;d+=5){
  var rad=d*Math.PI/180,len=d%30===0?18:d%10===0?11:5;
  add('line',{x1:(150+Math.sin(rad)*128).toFixed(2),y1:(150-Math.cos(rad)*128).toFixed(2),x2:(150+Math.sin(rad)*(128-len)).toFixed(2),y2:(150-Math.cos(rad)*(128-len)).toFixed(2),class:d%30===0?'rose-major':'rose-tick'});
  if(d%30===0){
   var tx=150+Math.sin(rad)*103,ty=150-Math.cos(rad)*103,t=add('text',{x:tx.toFixed(2),y:ty.toFixed(2),class:([0,90,180,270].indexOf(d)>=0?'rose-cardinal':'rose-label')});
   t.textContent=d===0?'N':d===90?'E':d===180?'S':d===270?'W':String(d);
  }
 }
 add('path',{d:'M150 31 L138 76 L150 66 L162 76 Z',class:'rose-north'});
 add('path',{d:'M150 269 L139 228 L150 237 L161 228 Z',class:'rose-south'});
 add('circle',{cx:150,cy:150,r:7,fill:'#fff',stroke:'#263126','stroke-width':3});
 svg.appendChild(g);svg.dataset.built='1';
}
function applyHeading(deg){
 var g=el('m18AerialRoseGroup');if(g)g.setAttribute('transform','rotate('+(-deg)+' 150 150)');
 var h=el('m18AerialHeading');if(h)h.textContent=deg.toFixed(1)+'°';
}
function bindMapPan(){
 var map=el('m18AerialMap');if(!map||map.dataset.panBound==='1')return;map.dataset.panBound='1';
 map.addEventListener('pointerdown',function(e){
  if(e.target.closest&&e.target.closest('button,select'))return;
  if(a18.lat===null)return;
  var c=mapWorld(a18.lat,a18.lng,a18.zoom);a18.drag={x:e.clientX,y:e.clientY,cx:c.x,cy:c.y,id:e.pointerId};
  try{map.setPointerCapture(e.pointerId)}catch(_){}
 });
 map.addEventListener('pointermove',function(e){
  if(!a18.drag||a18.drag.id!==e.pointerId)return;
  a18.follow=false;
  var c=worldGeo(a18.drag.cx-(e.clientX-a18.drag.x),a18.drag.cy-(e.clientY-a18.drag.y),a18.zoom);
  a18.lat=c.lat;a18.lng=c.lng;renderTiles();
 });
 function finish(e){if(a18.drag&&a18.drag.id===e.pointerId)a18.drag=null}
 map.addEventListener('pointerup',finish);map.addEventListener('pointercancel',finish);
}
function init(){
 buildRose();bindMapPan();
 var b=el('m18ViewCompass'),v=el('m18ViewAerial'),loc=el('m18AerialLocate'),zi=el('m18AerialZoomIn'),zo=el('m18AerialZoomOut'),layer=el('m18AerialLayer');
 if(layer)a18.layer=layer.value;
 if(b&&!b.dataset.bound){b.dataset.bound='1';b.addEventListener('click',function(){setView('compass')})}
 if(v&&!v.dataset.bound){v.dataset.bound='1';v.addEventListener('click',function(){setView('aerial')})}
 if(loc&&!loc.dataset.bound){loc.dataset.bound='1';loc.addEventListener('click',function(){a18.follow=true;if(a18.gpsLat!==null){a18.lat=a18.gpsLat;a18.lng=a18.gpsLng;renderTiles()}if(a18.watch===null)startGPS();else status('نقشه روی GPS زنده متمرکز شد.')})}
 if(zi&&!zi.dataset.bound){zi.dataset.bound='1';zi.addEventListener('click',function(){zoom(1)})}
 if(zo&&!zo.dataset.bound){zo.dataset.bound='1';zo.addEventListener('click',function(){zoom(-1)})}
 if(layer&&!layer.dataset.bound){layer.dataset.bound='1';layer.addEventListener('change',function(){
  a18.layer=layer.value;var att=el('m18AerialAttrib');if(att)att.textContent=a18.layer==='hybrid'?'Map data © Google':'Imagery © Esri, Maxar, Earthstar Geographics';renderTiles();
 })}
 window.addEventListener('resize',function(){if(el('m18AerialStage')&&!el('m18AerialStage').hidden)renderTiles()});
}
window.m18AerialApplyHeading=applyHeading;
window.m18AerialStopGPS=stopGPS;
window.m18AerialInit=init;
var prevStop=window.m18Stop;
window.m18Stop=function(){if(typeof prevStop==='function')prevStop();var m=el('menu18');if(!m||!m.classList.contains('active'))stopGPS()};
init();
})();
</script>
"""

new_update = old_update[:-1] + ";if(window.m18AerialApplyHeading)window.m18AerialApplyHeading(deg)}"

src = src.replace(html_anchor, switch_html + '<div class="m18-dial-wrap" id="m18CompassDialWrap">', 1)
src = src.replace(start_anchor, aerial_html + start_anchor, 1)
src = src.replace(css_anchor, css + css_anchor, 1)
src = src.replace(js_anchor, js + "\n" + js_anchor, 1)
src = src.replace(old_update, new_update, 1)

path.write_text(src, encoding="utf-8")
print("Patched Indexxx149.html with Menu 18 compass/aerial mode.")
