from pathlib import Path
import subprocess
import tempfile

FILE = Path("Indexxx149.html")
src = FILE.read_text(encoding="utf-8")

if 'id="m18AerialMode"' in src or "m18AerialStartGps18" in src:
    print("Menu 18 aerial compass patch is already present.")
    raise SystemExit(0)

panel_start = '''<div class="m18-panel-head"><span>🧭 قطب‌نمای زنده</span><em>۱</em></div>
<div class="m18-dial-wrap">'''
panel_start_new = '''<div class="m18-panel-head"><span>🧭 قطب‌نمای زنده</span><em>۱</em></div>
<div class="m18-compass-mode-switch" role="group" aria-label="حالت نمایش قطب‌نما">
  <button class="active" id="m18ModeClassic" type="button" aria-pressed="true">🧭 قطب‌نمای عقربه‌ای</button>
  <button id="m18ModeAerial" type="button" aria-pressed="false">🛰️ موقعیت روی تصویر هوایی</button>
</div>
<div class="m18-classic-mode" id="m18ClassicMode">
<div class="m18-dial-wrap">'''
if panel_start not in src:
    raise SystemExit("Menu 18 compass panel start marker not found.")
src = src.replace(panel_start, panel_start_new, 1)

panel_end = '''<div class="m18-status" id="m18Status">برای شروع، دکمه «شروع قطب‌نما» را بزنید.</div>
</div>
<div class="m18-panel-card" id="m18PanelAzimuth">'''
panel_end_new = '''<div class="m18-status" id="m18Status">برای شروع، دکمه «شروع قطب‌نما» را بزنید.</div>
</div>
<div class="m18-aerial-mode" id="m18AerialMode" hidden>
  <div class="m18-aerial-readouts">
    <div><small>HEADING</small><strong id="m18AerialHeading">—°</strong><span>جهت گوشی</span></div>
    <div><small>GPS POSITION</small><b id="m18AerialCoord">منتظر موقعیت</b><span id="m18AerialDecimal" class="m18-aerial-decimal">LAT / LON: —</span><span id="m18AerialAccuracy">دقت GPS: —</span></div>
  </div>
  <div class="m18-aerial-utm" id="m18AerialUtm">UTM: منتظر مختصات</div>
  <div class="m18-aerial-mapbar">
    <button id="m18AerialLayer" type="button">🛰️ تصویر هوایی + برچسب</button>
    <span>نمای شمال‌بالا · حلقه هم‌جهت با گوشی</span>
  </div>
  <div class="m18-aerial-map" id="m18AerialMap" aria-label="نقشه هوایی موقعیت فعلی">
    <div class="m18-aerial-tiles" id="m18AerialTiles"></div>
    <div class="m18-aerial-reference-tiles" id="m18AerialReferenceTiles"></div>
    <svg class="m18-aerial-rose" id="m18AerialRose" viewBox="0 0 360 360" role="img" aria-label="حلقه قطب‌نمای ۳۶۰ درجه">
      <g id="m18AerialRoseRot">
        <circle cx="180" cy="180" r="169" fill="rgba(13,20,16,.22)" stroke="rgba(255,255,255,.82)" stroke-width="2"/>
        <circle cx="180" cy="180" r="154" fill="rgba(12,20,15,.20)" stroke="rgba(255,255,255,.72)" stroke-width="1.5"/>
        <g id="m18AerialTicks"></g><g id="m18AerialDegreeLabels"></g><g id="m18AerialCardinals"></g>
      </g>
      <g id="m18AerialPointer">
        <path d="M180 87 L162 190 L180 180 L198 190 Z" fill="#ef3c25" stroke="#fff" stroke-width="2"/>
        <path d="M180 273 L162 171 L180 180 L198 171 Z" fill="#202820" stroke="#fff" stroke-width="1.5"/>
        <circle cx="180" cy="180" r="18" fill="#f3f5ef" stroke="#18231b" stroke-width="6"/>
      </g>
    </svg>
    <div class="m18-aerial-user-dot" id="m18AerialUserDot" title="موقعیت GPS شما"><i></i></div>
    <div class="m18-aerial-map-controls">
      <button id="m18AerialLocate" type="button" title="بازگشت به موقعیت من">◎</button>
      <button id="m18AerialZoomIn" type="button" title="بزرگ‌نمایی">＋</button>
      <button id="m18AerialZoomOut" type="button" title="کوچک‌نمایی">−</button>
    </div>
    <div class="m18-aerial-scale" id="m18AerialScale">مقیاس تقریبی</div>
    <div class="m18-aerial-loading" id="m18AerialLoading">برای دریافت موقعیت، GPS را روشن کنید.</div>
  </div>
  <button class="m18-tool primary m18-wide" id="m18AerialStart" type="button">📍 شروع قطب‌نما و تعیین موقعیت</button>
  <div class="m18-status" id="m18AerialStatus">با شروع، موقعیت GPS و جهت سنسور روی تصویر هوایی نمایش داده می‌شود.</div>
  <div class="m18-aerial-note">تصویر هوایی از سرویس نقشه آنلاین دریافت می‌شود و تصویر زنده دوربین نیست. برای برداشت و پیاده‌سازی دقیق، مختصات و کنترل زمینی ملاک است.</div>
  <div class="m18-aerial-attribution">Imagery © Esri · World Imagery</div>
</div>
<div class="m18-panel-card" id="m18PanelAzimuth">'''
if panel_end not in src:
    raise SystemExit("Menu 18 compass panel end marker not found.")
src = src.replace(panel_end, panel_end_new, 1)

css = r'''
/* M18 AERIAL COMPASS — satellite position overlay */
.m18-compass-mode-switch{display:grid;grid-template-columns:1fr 1.25fr;gap:7px;margin:8px 0 10px;padding:4px;border:1px solid #879387;border-radius:13px;background:rgba(35,48,38,.10)}
.m18-compass-mode-switch button{min-height:43px;border:1px solid #819080;border-radius:10px;background:linear-gradient(#f7f9f5,#d8e1d5);color:#29372b;font:900 12px Tahoma,Arial,sans-serif;padding:7px 5px}
.m18-compass-mode-switch button.active{background:linear-gradient(#d5f1cb,#82bd79);border-color:#397641;box-shadow:inset 0 1px #fff,0 2px 6px rgba(20,50,20,.17)}
.m18-aerial-mode[hidden]{display:none!important}.m18-aerial-mode{margin-top:4px;direction:rtl}
.m18-aerial-readouts{display:grid;grid-template-columns:.75fr 1.5fr;gap:7px;margin:5px 0 8px}
.m18-aerial-readouts>div{min-width:0;padding:8px 9px;border-radius:10px;border:1px solid #748373;background:linear-gradient(145deg,#28392e,#17251c);color:#f5fff3;text-align:center;box-shadow:inset 0 1px rgba(255,255,255,.14)}
.m18-aerial-readouts small{display:block;font:900 9px Arial,sans-serif;letter-spacing:1px;color:#bed3bd}
.m18-aerial-readouts strong{display:block;font:1000 27px Arial,sans-serif;color:#8ee18b;direction:ltr}
.m18-aerial-readouts b{display:block;font:900 12px Tahoma,Arial,sans-serif;color:#fff;direction:ltr;overflow-wrap:anywhere;margin-top:3px}
.m18-aerial-readouts span{display:block;font:700 9px Tahoma,Arial,sans-serif;color:#d4dfd1;margin-top:3px}
.m18-aerial-readouts .m18-aerial-decimal{font:700 8px Arial,sans-serif;direction:ltr;unicode-bidi:isolate;color:#c8d8c7;overflow-wrap:anywhere}.m18-aerial-utm{margin:-2px 0 8px;padding:6px 8px;border:1px solid #728271;border-radius:8px;background:rgba(255,255,255,.55);color:#354b38;font:800 9px Tahoma,Arial,sans-serif;direction:ltr;text-align:center;overflow-wrap:anywhere}
.m18-aerial-mapbar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:5px 0 7px}
.m18-aerial-mapbar button{min-height:37px;padding:6px 10px;border:1px solid #536a56;border-radius:9px;background:linear-gradient(#f6f8f2,#cdd8c9);font:900 11px Tahoma,Arial,sans-serif;color:#1c2b1f}
.m18-aerial-mapbar span{font:800 9px Tahoma,Arial,sans-serif;color:#596557;text-align:left}
.m18-aerial-map{position:relative;width:100%;height:clamp(340px,55vh,520px);min-height:340px;overflow:hidden;border:3px solid #39483a;border-radius:15px;background:#aeb8a9;box-shadow:inset 0 0 24px rgba(0,0,0,.26),0 4px 12px rgba(0,0,0,.2);touch-action:none;isolation:isolate}
.m18-aerial-tiles,.m18-aerial-reference-tiles{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.m18-aerial-tiles img,.m18-aerial-reference-tiles img{position:absolute!important;width:256px!important;height:256px!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;display:block!important;pointer-events:none!important;user-select:none!important}
.m18-aerial-reference-tiles{z-index:2;opacity:.92}
.m18-aerial-rose{position:absolute;z-index:4;left:50%;top:50%;width:min(94%,440px);height:auto;max-height:96%;transform:translate(-50%,-50%);overflow:visible;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.52))}
#m18AerialRoseRot{transform-box:view-box;transform-origin:180px 180px}
.m18-aerial-user-dot{position:absolute;z-index:5;left:50%;top:50%;width:18px;height:18px;transform:translate(-50%,-50%);border:3px solid white;border-radius:50%;background:#1674ee;box-shadow:0 0 0 7px rgba(22,116,238,.22),0 2px 7px rgba(0,0,0,.5);pointer-events:none}
.m18-aerial-user-dot i{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:#fff;transform:translate(-50%,-50%)}
.m18-aerial-map-controls{position:absolute;z-index:8;right:9px;bottom:32px;display:grid;gap:5px}
.m18-aerial-map-controls button{width:37px;height:37px;border:1px solid rgba(255,255,255,.8);border-radius:8px;background:rgba(20,29,23,.82);color:white;font-size:23px;font-weight:900;line-height:1;box-shadow:0 2px 5px rgba(0,0,0,.3)}
.m18-aerial-map-controls button:first-child{font-size:25px;color:#9be2ff}
.m18-aerial-scale{position:absolute;z-index:7;left:8px;bottom:8px;padding:4px 7px;border-radius:6px;background:rgba(16,25,19,.72);color:#fff;font:800 9px Tahoma,Arial,sans-serif;pointer-events:none}
.m18-aerial-loading{position:absolute;z-index:6;left:50%;top:12px;transform:translateX(-50%);max-width:85%;padding:6px 10px;border-radius:20px;background:rgba(17,29,21,.78);color:#fff;text-align:center;font:800 10px Tahoma,Arial,sans-serif;pointer-events:none;white-space:normal}
.m18-aerial-note{margin-top:8px;padding:8px 9px;border:1px solid #aeb9a8;border-radius:9px;background:rgba(255,255,255,.55);font:700 10px/1.8 Tahoma,Arial,sans-serif;color:#465245}
.m18-aerial-attribution{margin-top:4px;text-align:left;direction:ltr;font:9px Arial,sans-serif;color:#697468}
@media(max-width:420px){.m18-compass-mode-switch button{font-size:10px;min-height:41px}.m18-aerial-map{height:clamp(320px,53vh,460px);min-height:320px}.m18-aerial-readouts strong{font-size:24px}.m18-aerial-readouts b{font-size:10px}.m18-aerial-mapbar span{font-size:8px}}
'''
style_start = src.find('<style id="m18v2-style">')
if style_start < 0:
    raise SystemExit("m18v2-style block not found.")
style_end = src.find("</style>", style_start)
if style_end < 0:
    raise SystemExit("m18v2-style closing tag not found.")
src = src[:style_end] + css + src[style_end:]

js = r'''
var m18AerialWatch=null,m18AerialCurrent=null,m18AerialCenter=null,m18AerialZoom=18,m18AerialLayer='hybrid',m18AerialFollow=true,m18AerialDrag=null,m18AerialRoseReady=false,m18LastLat=null,m18LastLng=null;
function m18AerialLatLonToWorld18(lat,lon,z){var n=Math.pow(2,z),size=256*n,clamped=Math.max(-85.05112878,Math.min(85.05112878,lat)),rad=clamped*Math.PI/180;return{x:(lon+180)/360*size,y:(1-Math.log(Math.tan(rad)+1/Math.cos(rad))/Math.PI)/2*size};}
function m18AerialWorldToLatLon18(x,y,z){var size=256*Math.pow(2,z),lon=x/size*360-180,n=Math.PI-2*Math.PI*y/size;return{lat:180/Math.PI*Math.atan(Math.sinh(n)),lon:lon};}
function m18AerialDms18(value,pos,neg){var a=Math.abs(Number(value)),d=Math.floor(a),mf=(a-d)*60,m=Math.floor(mf),sec=(mf-m)*60;if(Math.round(sec*10)>=600){sec=0;m++;}if(m>=60){m=0;d++;}return d+'° '+String(m).padStart(2,'0')+'′ '+sec.toFixed(1).padStart(4,'0')+'″ '+(Number(value)>=0?pos:neg);}
function m18AerialUtm18(lat,lon){var a=6378137,e=0.0066943799901413165,k0=0.9996,latR=lat*Math.PI/180,lonR=lon*Math.PI/180,zone=Math.floor((lon+180)/6)+1,lon0=((zone-1)*6-180+3)*Math.PI/180,ep=e/(1-e),N=a/Math.sqrt(1-e*Math.sin(latR)*Math.sin(latR)),T=Math.tan(latR)*Math.tan(latR),C=ep*Math.cos(latR)*Math.cos(latR),A=Math.cos(latR)*(lonR-lon0),M=a*((1-e/4-3*e*e/64-5*e*e*e/256)*latR-(3*e/8+3*e*e/32+45*e*e*e/1024)*Math.sin(2*latR)+(15*e*e/256+45*e*e*e/1024)*Math.sin(4*latR)-(35*e*e*e/3072)*Math.sin(6*latR));var x=k0*N*(A+(1-T+C)*A*A*A/6+(5-18*T+T*T+72*C-58*ep)*A*A*A*A*A/120)+500000;var y=k0*(M+N*Math.tan(latR)*(A*A/2+(5-T+9*C+4*C*C)*A*A*A*A/24+(61-58*T+T*T+600*C-330*ep)*A*A*A*A*A*A/720)),hemisphere=lat<0?'S':'N';if(lat<0)y+=10000000;return{zone:zone,hemisphere:hemisphere,easting:x,northing:y};}
function m18AerialTileUrl18(x,y,z,reference){var n=Math.pow(2,z),tx=((x%n)+n)%n;if(y<0||y>=n)return'';if(reference)return'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/'+z+'/'+y+'/'+tx;return'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+tx;}
function m18AerialBuildRose18(){
 if(m18AerialRoseReady)return;var ticks=q18('m18AerialTicks'),nums=q18('m18AerialDegreeLabels'),dirs=q18('m18AerialCardinals');if(!ticks||!nums||!dirs)return;var ns='http://www.w3.org/2000/svg';
 function el(name,attrs,parent){var e=document.createElementNS(ns,name);Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});parent.appendChild(e);return e;}
 for(var deg=0;deg<360;deg+=5){var rad=(deg-90)*Math.PI/180,major=deg%30===0,mid=deg%10===0,r1=major?137:(mid?145:151),r2=160;el('line',{x1:(180+r1*Math.cos(rad)).toFixed(2),y1:(180+r1*Math.sin(rad)).toFixed(2),x2:(180+r2*Math.cos(rad)).toFixed(2),y2:(180+r2*Math.sin(rad)).toFixed(2),stroke:major?'#ffffff':'rgba(255,255,255,.82)','stroke-width':major?2.8:(mid?1.8:1),'stroke-linecap':'round'},ticks);if(major){var rr=119,x=180+rr*Math.cos(rad),y=180+rr*Math.sin(rad);el('text',{x:x.toFixed(2),y:(y+4).toFixed(2),'text-anchor':'middle','font-size':'10','font-weight':'900',fill:'#ffffff','paint-order':'stroke',stroke:'rgba(20,29,22,.75)','stroke-width':'2'},nums).textContent=String(deg);}}
 [['N',0],['E',90],['S',180],['W',270]].forEach(function(d){var rad=(d[1]-90)*Math.PI/180,rr=174,x=180+rr*Math.cos(rad),y=180+rr*Math.sin(rad);el('text',{x:x.toFixed(2),y:(y+6).toFixed(2),'text-anchor':'middle','font-size':'17','font-weight':'1000',fill:d[0]==='N'?'#ff3e2d':'#ffffff','paint-order':'stroke',stroke:'rgba(15,24,17,.8)','stroke-width':'3'},dirs).textContent=d[0];});m18AerialRoseReady=true;
}
function m18AerialSetStatus18(msg,loading){var st=q18('m18AerialStatus'),ld=q18('m18AerialLoading');if(st)st.textContent=msg||'';if(ld){ld.textContent=loading||'';ld.style.display=loading?'block':'none';}}
function m18AerialRender18(){
 var box=q18('m18AerialMap'),tiles=q18('m18AerialTiles'),refs=q18('m18AerialReferenceTiles');if(!box||!tiles||!m18AerialCenter)return;
 var z=Math.max(3,Math.min(19,m18AerialZoom)),w=box.clientWidth||360,h=box.clientHeight||380,center=m18AerialLatLonToWorld18(m18AerialCenter.lat,m18AerialCenter.lon,z),left=center.x-w/2,top=center.y-h/2,x0=Math.floor(left/256)-1,x1=Math.floor((left+w)/256)+1,y0=Math.floor(top/256)-1,y1=Math.floor((top+h)/256)+1,out='',refOut='',n=Math.pow(2,z);
 for(var x=x0;x<=x1;x++){for(var y=y0;y<=y1;y++){if(y<0||y>=n)continue;var px=x*256-left,py=y*256-top,url=m18AerialTileUrl18(x,y,z,false);out+='<img alt="" draggable="false" style="left:'+px.toFixed(1)+'px;top:'+py.toFixed(1)+'px" src="'+url+'">';if(m18AerialLayer==='hybrid')refOut+='<img alt="" draggable="false" style="left:'+px.toFixed(1)+'px;top:'+py.toFixed(1)+'px" src="'+m18AerialTileUrl18(x,y,z,true)+'">';}}
 tiles.innerHTML=out;refs.innerHTML=refOut;
 var dot=q18('m18AerialUserDot');if(dot&&m18AerialCurrent){var user=m18AerialLatLonToWorld18(m18AerialCurrent.lat,m18AerialCurrent.lon,z),sx=w/2+(user.x-center.x),sy=h/2+(user.y-center.y),visible=sx>-14&&sx<w+14&&sy>-14&&sy<h+14;dot.style.display=visible?'block':'none';dot.style.left=sx.toFixed(1)+'px';dot.style.top=sy.toFixed(1)+'px';}else if(dot)dot.style.display='none';
 var scale=q18('m18AerialScale');if(scale){var mpp=156543.03392*Math.cos((m18AerialCenter.lat||0)*Math.PI/180)/Math.pow(2,z),metres=mpp*Math.min(w,240);scale.textContent=metres>=1000?(metres/1000).toFixed(1)+' km across':'≈ '+Math.round(metres)+' m across';}
}
function m18AerialUpdateCoords18(pos){var c=pos.coords,lat=Number(c.latitude),lon=Number(c.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lon))return;m18AerialCurrent={lat:lat,lon:lon,accuracy:Number(c.accuracy)||0,altitude:Number(c.altitude)};m18LastLat=lat;m18LastLng=lon;var co=q18('m18AerialCoord'),dec=q18('m18AerialDecimal'),utm=q18('m18AerialUtm'),ac=q18('m18AerialAccuracy');if(co)co.textContent=m18AerialDms18(lat,'N','S')+'  |  '+m18AerialDms18(lon,'E','W');if(dec)dec.textContent='LAT '+lat.toFixed(6)+'  ·  LON '+lon.toFixed(6);if(utm){var u=m18AerialUtm18(lat,lon);utm.textContent='UTM Zone '+u.zone+u.hemisphere+'  ·  E '+u.easting.toFixed(2)+' m  ·  N '+u.northing.toFixed(2)+' m';}if(ac)ac.textContent='دقت GPS: ±'+Math.round(m18AerialCurrent.accuracy)+' متر';if(m18AerialFollow||!m18AerialCenter)m18AerialCenter={lat:lat,lon:lon};m18AerialRender18();m18AerialSetStatus18('موقعیت GPS دریافت شد ✓  دقت اعلامی دستگاه: ±'+Math.round(m18AerialCurrent.accuracy)+' متر','');}
function m18AerialGpsError18(err){var msg='دریافت موقعیت GPS ناموفق بود. مجوز مکان و روشن بودن GPS را بررسی کنید.';if(err&&err.code===1)msg='مجوز موقعیت مکانی رد شده است؛ دسترسی Location را برای MiladGeo فعال کنید.';else if(err&&err.code===2)msg='موقعیت در دسترس نیست؛ GPS یا خدمات مکان‌یابی گوشی را بررسی کنید.';else if(err&&err.code===3)msg='زمان دریافت موقعیت تمام شد؛ فضای باز یا آنتن GPS بهتر را امتحان کنید.';m18AerialSetStatus18(msg,'');}
function m18AerialStartGps18(){if(!navigator.geolocation){m18AerialSetStatus18('این محیط از GPS مرورگر پشتیبانی نمی‌کند.','');return;}if(m18AerialWatch!==null)return;m18AerialSetStatus18('در حال دریافت موقعیت دقیق GPS…','در حال دریافت موقعیت GPS…');try{m18AerialWatch=navigator.geolocation.watchPosition(m18AerialUpdateCoords18,m18AerialGpsError18,{enableHighAccuracy:true,maximumAge:1000,timeout:20000});}catch(e){m18AerialWatch=null;m18AerialSetStatus18('شروع GPS انجام نشد؛ مجوز و تنظیمات مکان‌یابی را بررسی کنید.','');}}
function m18AerialStopGps18(){if(m18AerialWatch!==null&&navigator.geolocation){try{navigator.geolocation.clearWatch(m18AerialWatch);}catch(e){}}m18AerialWatch=null;}
function m18AerialLocate18(){if(!m18AerialCurrent){m18AerialSetStatus18('هنوز موقعیت GPS دریافت نشده است. ابتدا شروع GPS را بزنید.','');return;}m18AerialFollow=true;m18AerialCenter={lat:m18AerialCurrent.lat,lon:m18AerialCurrent.lon};m18AerialRender18();m18AerialSetStatus18('نقشه روی موقعیت فعلی شما متمرکز شد ✓','');}
function m18AerialZoom18(delta){if(!m18AerialCenter)return;m18AerialZoom=Math.max(3,Math.min(19,m18AerialZoom+delta));m18AerialRender18();}
function m18AerialToggleLayer18(){m18AerialLayer=m18AerialLayer==='hybrid'?'satellite':'hybrid';var b=q18('m18AerialLayer');if(b)b.textContent=m18AerialLayer==='hybrid'?'🛰️ تصویر هوایی + برچسب':'🛰️ تصویر هوایی خالص';m18AerialRender18();}
function m18AerialUpdateHeading18(deg){var out=q18('m18AerialHeading'),rose=q18('m18AerialRoseRot');if(out)out.textContent=normDeg(deg).toFixed(1)+'°';if(rose)rose.setAttribute('transform','rotate('+(-normDeg(deg)).toFixed(2)+' 180 180)');}
function m18AerialBindDrag18(){var box=q18('m18AerialMap');if(!box||box.dataset.dragBound)return;box.dataset.dragBound='1';box.addEventListener('pointerdown',function(e){if(e.target&&e.target.closest&&e.target.closest('button'))return;if(!m18AerialCenter)return;var p=m18AerialLatLonToWorld18(m18AerialCenter.lat,m18AerialCenter.lon,m18AerialZoom);m18AerialDrag={x:e.clientX,y:e.clientY,world:p,zoom:m18AerialZoom,moved:false};m18AerialFollow=false;try{box.setPointerCapture(e.pointerId);}catch(_){};});box.addEventListener('pointermove',function(e){if(!m18AerialDrag)return;var dx=e.clientX-m18AerialDrag.x,dy=e.clientY-m18AerialDrag.y;if(Math.abs(dx)+Math.abs(dy)>3)m18AerialDrag.moved=true;var p=m18AerialWorldToLatLon18(m18AerialDrag.world.x-dx,m18AerialDrag.world.y-dy,m18AerialDrag.zoom);m18AerialCenter={lat:p.lat,lon:p.lon};m18AerialRender18();});function end(){if(m18AerialDrag){var moved=m18AerialDrag.moved;m18AerialDrag=null;if(moved)m18AerialSetStatus18('نقشه جابه‌جا شد؛ برای بازگشت به GPS دکمه ◎ را بزنید.','');}}box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);box.addEventListener('lostpointercapture',end);}
function m18AerialSetMode18(aerial){var classic=q18('m18ClassicMode'),map=q18('m18AerialMode'),bc=q18('m18ModeClassic'),ba=q18('m18ModeAerial');if(!classic||!map)return;classic.hidden=!!aerial;map.hidden=!aerial;if(bc){bc.classList.toggle('active',!aerial);bc.setAttribute('aria-pressed',aerial?'false':'true');}if(ba){ba.classList.toggle('active',!!aerial);ba.setAttribute('aria-pressed',aerial?'true':'false');}if(aerial){m18AerialBuildRose18();m18AerialBindDrag18();start18();m18AerialStartGps18();if(m18Heading!==null)m18AerialUpdateHeading18(m18Heading);if(m18AerialCenter)m18AerialRender18();else m18AerialSetStatus18('در انتظار موقعیت GPS و بارگذاری تصویر هوایی…','در انتظار GPS و نقشه هوایی…');setTimeout(function(){m18AerialRender18();},180);}else m18AerialStopGps18();}
function m18AerialBindControls18(){var pairs=[['m18ModeClassic',function(){m18AerialSetMode18(false)}],['m18ModeAerial',function(){m18AerialSetMode18(true)}],['m18AerialStart',function(){start18();m18AerialStartGps18();}],['m18AerialLocate',m18AerialLocate18],['m18AerialZoomIn',function(){m18AerialZoom18(1)}],['m18AerialZoomOut',function(){m18AerialZoom18(-1)}],['m18AerialLayer',m18AerialToggleLayer18]];pairs.forEach(function(p){var b=q18(p[0]);if(b&&!b.dataset.bound){b.dataset.bound='1';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();p[1]();});}});}
'''
js_marker = "function extractHeading(e){"
if js_marker not in src:
    raise SystemExit("Menu 18 orientation handler marker not found.")
src = src.replace(js_marker, js + "\n" + js_marker, 1)

update_old = """function update18(deg){if(!Number.isFinite(deg))return;deg=normDeg(deg);m18Heading=deg;setText('m18Azimuth',deg.toFixed(1)+'°');setText('m18Dms',dms(deg));setText('m18Direction',dirName(deg));var dial=q18('m18Dial');if(dial&&!m18Locked)dial.style.transform='rotate('+(-deg)+'deg)';updateDelta()}"""
update_new = """function update18(deg){if(!Number.isFinite(deg))return;deg=normDeg(deg);m18Heading=deg;setText('m18Azimuth',deg.toFixed(1)+'°');setText('m18Dms',dms(deg));setText('m18Direction',dirName(deg));var dial=q18('m18Dial');if(dial&&!m18Locked)dial.style.transform='rotate('+(-deg)+'deg)';updateDelta();if(typeof m18AerialUpdateHeading18==='function')m18AerialUpdateHeading18(deg)}"""
if update_old not in src:
    raise SystemExit("update18 function marker not found.")
src = src.replace(update_old, update_new, 1)

init_old = """window.m18Init=function(){if(window.m18CardsInit)window.m18CardsInit();var ids=['m18Start','m18Cal','m18Lock','m18Save','m18SetTarget','m18ClearRecords','m18QiblaStart','m18SpeedStart','m18FlashToggle','m18MetalStart','m18MetalCal'];var f=[start18,cal18,lock18,save18,setTarget18,clear18,startQibla18,startSpeed18,m18ToggleFlash,m18StartMetal,m18CalMetal];for(var i=0;i<ids.length;i++){var el=q18(ids[i]);if(el&&!el.dataset.bound){el.dataset.bound='1';el.addEventListener('click',f[i])}}loadRecords();updateDelta();var zr=q18('m18ZoomRange');if(zr&&!zr.dataset.bound){zr.dataset.bound='1';zr.addEventListener('input',m18ApplyZoom18);}};"""
init_new = """window.m18Init=function(){if(window.m18CardsInit)window.m18CardsInit();var ids=['m18Start','m18Cal','m18Lock','m18Save','m18SetTarget','m18ClearRecords','m18QiblaStart','m18SpeedStart','m18FlashToggle','m18MetalStart','m18MetalCal'];var f=[start18,cal18,lock18,save18,setTarget18,clear18,startQibla18,startSpeed18,m18ToggleFlash,m18StartMetal,m18CalMetal];for(var i=0;i<ids.length;i++){var el=q18(ids[i]);if(el&&!el.dataset.bound){el.dataset.bound='1';el.addEventListener('click',f[i])}}m18AerialBindControls18();loadRecords();updateDelta();var zr=q18('m18ZoomRange');if(zr&&!zr.dataset.bound){zr.dataset.bound='1';zr.addEventListener('input',m18ApplyZoom18);}};"""
if init_old not in src:
    raise SystemExit("m18Init marker not found.")
src = src.replace(init_old, init_new, 1)

stop_old = """window.m18Stop=function(){if(!document.getElementById('menu18')||!document.getElementById('menu18').classList.contains('active')){stop18();m18StopMetal();}};"""
stop_new = """window.m18Stop=function(){if(!document.getElementById('menu18')||!document.getElementById('menu18').classList.contains('active')){stop18();m18StopMetal();m18AerialStopGps18();}};"""
if stop_old not in src:
    raise SystemExit("m18Stop marker not found.")
src = src.replace(stop_old, stop_new, 1)

script_start = src.find('<script id="menu18-runtime">')
if script_start < 0:
    raise SystemExit("menu18-runtime script not found.")
script_body_start = src.find(">", script_start) + 1
script_end = src.find("</script>", script_body_start)
if script_end < 0:
    raise SystemExit("menu18-runtime closing script tag not found.")
runtime_js = src[script_body_start:script_end]
with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tmp:
    tmp.write(runtime_js)
    tmp_path = tmp.name
subprocess.run(["node", "--check", tmp_path], check=True)

required = [
    'id="m18AerialMode"',
    'id="m18AerialLayer"',
    "navigator.geolocation.watchPosition(m18AerialUpdateCoords18",
    "World_Imagery/MapServer/tile/",
    "World_Boundaries_and_Places/MapServer/tile/",
    "m18AerialUpdateHeading18(deg)",
]
for item in required:
    if item not in src:
        raise SystemExit("Post-patch validation failed: " + item)

FILE.write_text(src, encoding="utf-8")
print("Menu 18 aerial satellite compass applied and JavaScript syntax validated.")
