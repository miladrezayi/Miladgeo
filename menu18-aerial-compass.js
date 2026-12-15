/* MiladGeo Menu 18: live aerial imagery + sensor compass overlay. */
(function(){
'use strict';
function initMiladGeoAerialCompass(){
  var root=document.getElementById('menu18');
  var panel=document.getElementById('m18PanelCompass');
  if(!root||!panel||root.dataset.m18AerialReady==='1')return;
  var dial=panel.querySelector('.m18-dial-wrap');
  var status=panel.querySelector('#m18Status');
  if(!dial||!status)return;
  root.dataset.m18AerialReady='1';

  var css="\n.m18-view-switch{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:8px 0 10px;direction:rtl}\n.m18-view-btn{min-width:0;min-height:43px;padding:7px 5px;border:2px solid #879482;border-radius:12px;background:linear-gradient(180deg,#f8faf6,#dce5d8);color:#293a2b;font:900 11px Tahoma,Arial,sans-serif;box-shadow:0 2px 5px rgba(0,0,0,.1)}\n.m18-view-btn.active{border-color:#397a43;background:linear-gradient(180deg,#d9f0d2,#a8d19b);color:#183d22;box-shadow:inset 0 0 0 1px rgba(255,255,255,.65),0 2px 7px rgba(30,75,35,.18)}\n#m18DialView.m18-dial-view-hidden{display:none!important}\n.m18-air-shell[hidden]{display:none!important}\n.m18-air-shell{margin-top:9px;padding:9px;border:2px solid #59695a;border-radius:16px;background:linear-gradient(145deg,#e9efe6,#d0dbcd);box-shadow:inset 0 1px #fff,0 4px 11px rgba(20,35,20,.16);direction:rtl;text-align:right}\n.m18-air-top{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:7px}\n.m18-air-top-cell{min-width:0;padding:8px 7px;border:1px solid #748373;border-radius:11px;background:linear-gradient(145deg,#26352a,#17221a);color:#eff7ec;text-align:center}\n.m18-air-top-cell small{display:block;color:#cad9c6;font:800 9px Arial,Tahoma,sans-serif;letter-spacing:.35px}\n.m18-air-top-cell strong{display:block;margin:2px 0;color:#9be19c;font:1000 25px Arial,sans-serif;direction:ltr}\n.m18-air-top-cell span{display:block;color:#e0e9dd;font:800 10px Tahoma,Arial,sans-serif}\n.m18-air-coords{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 7px}\n.m18-air-coords>div{min-width:0;padding:7px 6px;border:1px solid #b0bcae;border-radius:9px;background:rgba(255,255,255,.72);text-align:center}\n.m18-air-coords small{display:block;color:#687566;font:800 8px Arial,Tahoma,sans-serif;letter-spacing:.35px}\n.m18-air-coords b{display:block;margin-top:3px;color:#213b28;font:900 11px Arial,Tahoma,sans-serif;direction:ltr;overflow-wrap:anywhere}\n.m18-air-map{position:relative;width:100%;height:min(62vh,540px);min-height:355px;overflow:hidden;border:2px solid #435346;border-radius:13px;background:radial-gradient(circle at 50% 45%,#425245,#142119 80%);box-shadow:inset 0 0 20px rgba(0,0,0,.38);touch-action:none;isolation:isolate}\n.m18-air-tiles{position:absolute;inset:0;z-index:0;overflow:hidden}\n.m18-air-tiles img{position:absolute;width:256px;height:256px;max-width:none;border:0;margin:0;padding:0;user-select:none;-webkit-user-drag:none;pointer-events:none}\n.m18-air-empty{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;padding:35px;text-align:center;color:#e4eee0;font:900 13px/1.9 Tahoma,Arial,sans-serif;text-shadow:0 2px 4px #000;background:rgba(13,25,17,.4);pointer-events:none}\n.m18-air-user-position{position:absolute;z-index:2;display:none;width:24px;height:24px;transform:translate(-50%,-50%);pointer-events:none}\n.m18-air-user-dot{position:absolute;left:50%;top:50%;width:14px;height:14px;border:3px solid #fff;border-radius:50%;background:#1688ff;transform:translate(-50%,-50%);box-shadow:0 0 0 4px rgba(20,130,255,.25),0 1px 5px #000}\n.m18-air-accuracy-circle{position:absolute;left:50%;top:50%;width:40px;height:40px;border:1px solid rgba(45,147,255,.7);border-radius:50%;background:rgba(37,139,255,.12);transform:translate(-50%,-50%)}\n.m18-air-compass{position:absolute;z-index:3;left:50%;top:50%;width:min(84vw,350px);max-width:90%;aspect-ratio:1;border:2px solid rgba(255,255,255,.76);border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px rgba(10,25,15,.3),inset 0 0 0 1px rgba(255,255,255,.24),0 3px 15px rgba(0,0,0,.35);background:radial-gradient(circle,rgba(13,27,17,.07) 0 55%,rgba(245,250,242,.04) 56% 100%);pointer-events:none}\n.m18-air-tick-ring{position:absolute;inset:2%;border-radius:50%;background:repeating-conic-gradient(from -1deg,rgba(255,255,255,.9) 0deg 1deg,transparent 1deg 5deg);-webkit-mask:radial-gradient(circle,transparent 0 82%,#000 83% 88%,transparent 89%);mask:radial-gradient(circle,transparent 0 82%,#000 83% 88%,transparent 89%)}\n.m18-air-degree-labels{position:absolute;inset:0}\n.m18-air-degree-labels span{position:absolute;display:block;transform:translate(-50%,-50%);color:#fff;font:900 8px Arial,sans-serif;text-shadow:0 1px 3px #000;white-space:nowrap}\n.m18-air-cardinals{position:absolute;inset:0;color:#fff;font:1000 19px Arial,sans-serif;text-shadow:0 2px 4px #000}\n.m18-air-cardinals b{position:absolute;display:block}\n.m18-air-cardinals .north{top:5%;left:50%;transform:translateX(-50%);color:#ff594d;font-size:23px}\n.m18-air-cardinals .east{right:5%;top:50%;transform:translateY(-50%);color:#80c8ff}\n.m18-air-cardinals .south{bottom:5%;left:50%;transform:translateX(-50%)}\n.m18-air-cardinals .west{left:5%;top:50%;transform:translateY(-50%);color:#80c8ff}\n.m18-air-needle{position:absolute;z-index:4;left:50%;top:10%;width:5px;height:40%;border-radius:6px;background:linear-gradient(180deg,#ff3b2e 0 72%,#fff 73% 100%);box-shadow:0 1px 5px rgba(0,0,0,.65);transform:translateX(-50%) rotate(0deg);transform-origin:50% 100%;transition:transform .12s linear}\n.m18-air-needle:before{content:\"\";position:absolute;left:50%;top:-4px;transform:translateX(-50%);border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:25px solid #f04436;filter:drop-shadow(0 1px 2px #111)}\n.m18-air-center{position:absolute;z-index:5;left:50%;top:50%;width:23px;height:23px;border:4px solid #f5f8f2;border-radius:50%;background:#24352a;transform:translate(-50%,-50%);box-shadow:0 2px 6px #000}\n.m18-air-map-controls{position:absolute;z-index:7;right:9px;bottom:35px;display:grid;grid-template-columns:42px 42px;gap:5px;direction:ltr}\n.m18-air-map-controls button{min-width:0;min-height:39px;border:1px solid rgba(255,255,255,.65);border-radius:9px;background:rgba(20,31,23,.88);color:#fff;font:1000 20px Arial,sans-serif;box-shadow:0 2px 5px rgba(0,0,0,.35);touch-action:manipulation}\n.m18-air-map-controls button:last-child{grid-column:1/-1;font:900 10px Tahoma,Arial,sans-serif}\n.m18-air-attribution{position:absolute;z-index:6;left:7px;bottom:6px;padding:3px 5px;border-radius:5px;background:rgba(0,0,0,.58);color:#fff;font:700 8px Arial,sans-serif;direction:ltr;pointer-events:none}\n.m18-air-bottom{display:grid;grid-template-columns:1fr;gap:7px;margin-top:8px}\n.m18-air-gps-status{min-height:34px;padding:7px 8px;border:1px solid #b5c3b0;border-radius:9px;background:rgba(255,255,255,.68);color:#435244;font:800 10px/1.8 Tahoma,Arial,sans-serif;text-align:center}\n.m18-air-bottom .m18-tool{min-height:43px;font:900 12px Tahoma,Arial,sans-serif}\n.m18-air-note{margin-top:7px;color:#59685a;font:9px/1.8 Tahoma,Arial,sans-serif;text-align:center}\n@media(max-width:420px){.m18-air-map{height:56vh;min-height:330px}.m18-air-compass{width:min(82vw,315px)}.m18-air-top-cell strong{font-size:23px}.m18-air-coords b{font-size:10px}.m18-air-map-controls{right:7px;bottom:34px}}";
  var style=document.createElement('style');style.id='m18-aerial-runtime-css';style.textContent=css;document.head.appendChild(style);

  dial.id='m18DialView';
  dial.insertAdjacentHTML('beforebegin',
    '<div class="m18-view-switch" role="group" aria-label="حالت نمایش قطب‌نمای زنده">'+
    '<button class="m18-view-btn active" id="m18DialModeBtn" type="button" aria-pressed="true">🧭 قطب‌نمای معمولی</button>'+
    '<button class="m18-view-btn" id="m18AirModeBtn" type="button" aria-pressed="false">🛰️ تصویر هوایی</button></div>');
  status.insertAdjacentHTML('afterend',
    '<div class="m18-air-shell" id="m18AirShell" hidden>'+
      '<div class="m18-air-top">'+
        '<div class="m18-air-top-cell"><small>HEADING · آزیموت زنده</small><strong id="m18AirHeading">—°</strong><span id="m18AirDirection">در انتظار سنسور جهت</span></div>'+
        '<div class="m18-air-top-cell"><small>GPS · دقت موقعیت</small><strong id="m18AirAccuracy">—</strong><span>متر</span></div>'+
      '</div>'+
      '<div class="m18-air-coords">'+
        '<div><small>LAT · عرض جغرافیایی</small><b id="m18AirLat">—</b></div>'+
        '<div><small>LON · طول جغرافیایی</small><b id="m18AirLng">—</b></div>'+
      '</div>'+
      '<div class="m18-air-map" id="m18AirMap" aria-label="نقشه هوایی زنده">'+
        '<div class="m18-air-tiles" id="m18AirTiles"></div>'+
        '<div class="m18-air-empty" id="m18AirEmpty">برای نمایش تصویر هوایی، موقعیت GPS را دریافت کنید.</div>'+
        '<div class="m18-air-user-position" id="m18AirUserPosition" aria-hidden="true"><span class="m18-air-accuracy-circle" id="m18AirAccuracyCircle"></span><span class="m18-air-user-dot"></span></div>'+
        '<div class="m18-air-compass" aria-hidden="true"><div class="m18-air-tick-ring"></div><div class="m18-air-degree-labels" id="m18AirDegreeLabels"></div>'+
          '<div class="m18-air-cardinals"><b class="north">N</b><b class="east">E</b><b class="south">S</b><b class="west">W</b></div>'+
          '<div class="m18-air-needle" id="m18AirNeedle"></div><div class="m18-air-center"></div>'+
        '</div>'+
        '<div class="m18-air-map-controls"><button id="m18AirZoomIn" type="button" aria-label="بزرگ‌نمایی">＋</button><button id="m18AirZoomOut" type="button" aria-label="کوچک‌نمایی">−</button><button id="m18AirCenter" type="button" aria-label="مرکز روی موقعیت من">◎</button><button id="m18AirFollow" type="button" aria-pressed="true">تعقیب: روشن</button></div>'+
        '<div class="m18-air-attribution">Esri · World Imagery · Maxar</div>'+
      '</div>'+
      '<div class="m18-air-bottom"><div class="m18-air-gps-status" id="m18AirStatus" role="status" aria-live="polite">برای دریافت موقعیت، دکمه GPS را بزنید.</div><button class="m18-tool primary" id="m18AirGps" type="button">📍 دریافت موقعیت دقیق</button></div>'+
      '<div class="m18-air-note">تصویر هوایی به اینترنت نیاز دارد. حلقه مدرج شمال‌بالا است و عقربه، جهت واقعی گوشی را از سنسور قطب‌نما نشان می‌دهد.</div>'+
    '</div>');

  var TILE=256,MAX_ZOOM=19;
  var air={lat:null,lng:null,userLat:null,userLng:null,accuracy:null,zoom:17,watchId:null,follow:true,drag:null,raf:0,started:false,heading:null};
  function q(id){return document.getElementById(id);}
  function setText(id,value){var el=q(id);if(el)el.textContent=String(value);}
  function clampLat(lat){return Math.max(-85.05112878,Math.min(85.05112878,lat));}
  function wrapLng(lng){return ((lng+180)%360+360)%360-180;}
  function worldXY(lat,lng,z){
    var n=Math.pow(2,z)*TILE,la=clampLat(Number(lat)),rad=la*Math.PI/180;
    return {x:(Number(lng)+180)/360*n,y:(1-Math.log(Math.tan(rad)+1/Math.cos(rad))/Math.PI)/2*n};
  }
  function tileUrl(x,y,z){
    var n=Math.pow(2,z),tx=((x%n)+n)%n;
    if(y<0||y>=n)return '';
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+tx;
  }
  function dms(value,isLat){
    if(!Number.isFinite(value))return '—';
    var a=Math.abs(value),d=Math.floor(a),m0=(a-d)*60,m=Math.floor(m0),sec=Math.round((m0-m)*60);
    if(sec===60){sec=0;m++;}if(m===60){m=0;d++;}
    var hemi=isLat?(value>=0?'N':'S'):(value>=0?'E':'W');
    return hemi+' '+d+'°'+String(m).padStart(2,'0')+"'"+String(sec).padStart(2,'0')+'"';
  }
  function airStatus(msg){setText('m18AirStatus',msg);}
  function updateCoordinates(){
    if(air.userLat==null||air.userLng==null){setText('m18AirLat','—');setText('m18AirLng','—');return;}
    setText('m18AirLat',dms(air.userLat,true)+' · '+air.userLat.toFixed(6));
    setText('m18AirLng',dms(air.userLng,false)+' · '+air.userLng.toFixed(6));
  }
  function updateAccuracy(){setText('m18AirAccuracy',air.accuracy==null?'—':Math.max(0,air.accuracy).toFixed(0)+' m');}
  function updateHeading(){
    var az=q('m18Azimuth'),dir=q('m18Direction'),raw=az?parseFloat(az.textContent):NaN;
    if(!Number.isFinite(raw)){setText('m18AirHeading','—°');setText('m18AirDirection','سنسور جهت را فعال کنید');return;}
    air.heading=((raw%360)+360)%360;
    setText('m18AirHeading',air.heading.toFixed(1)+'°');
    setText('m18AirDirection',dir&&dir.textContent?dir.textContent:'جهت زنده');
    var needle=q('m18AirNeedle');if(needle)needle.style.transform='translateX(-50%) rotate('+air.heading+'deg)';
  }
  function buildDegreeLabels(){
    var host=q('m18AirDegreeLabels');if(!host||host.dataset.ready==='1')return;
    host.innerHTML='';
    for(var i=0;i<12;i++){
      var deg=i*30,rad=deg*Math.PI/180,span=document.createElement('span');
      span.textContent=String(deg).padStart(3,'0');
      span.style.left=(50+Math.sin(rad)*42)+'%';span.style.top=(50-Math.cos(rad)*42)+'%';host.appendChild(span);
    }
    host.dataset.ready='1';
  }
  function renderMarker(){
    var map=q('m18AirMap'),marker=q('m18AirUserPosition'),circle=q('m18AirAccuracyCircle');
    if(!map||!marker||air.lat==null||air.lng==null||air.userLat==null||air.userLng==null){if(marker)marker.style.display='none';return;}
    var rect=map.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height);
    var c=worldXY(air.lat,air.lng,air.zoom),p=worldXY(air.userLat,air.userLng,air.zoom),size=Math.pow(2,air.zoom)*TILE;
    var dx=p.x-c.x;if(dx>size/2)dx-=size;else if(dx<-size/2)dx+=size;
    var x=w/2+dx,y=h/2+(p.y-c.y);
    marker.style.left=Math.round(x)+'px';marker.style.top=Math.round(y)+'px';
    marker.style.display=(x>-60&&x<w+60&&y>-60&&y<h+60)?'block':'none';
    if(circle){
      var mpp=Math.max(.02,Math.cos(air.userLat*Math.PI/180)*2*Math.PI*6378137/size);
      var radius=Math.max(8,Math.min(115,(air.accuracy||8)/mpp));
      circle.style.width=(radius*2)+'px';circle.style.height=(radius*2)+'px';
    }
  }
  function render(){
    var map=q('m18AirMap'),tiles=q('m18AirTiles'),empty=q('m18AirEmpty');
    if(!map||!tiles)return;
    if(air.lat==null||air.lng==null){tiles.innerHTML='';if(empty)empty.style.display='flex';renderMarker();return;}
    var rect=map.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height);
    if(w<2||h<2)return;
    var center=worldXY(air.lat,air.lng,air.zoom);
    var startX=Math.floor((center.x-w/2)/TILE)-1,endX=Math.floor((center.x+w/2)/TILE)+1;
    var startY=Math.floor((center.y-h/2)/TILE)-1,endY=Math.floor((center.y+h/2)/TILE)+1;
    var frag=document.createDocumentFragment();
    for(var ty=startY;ty<=endY;ty++){
      for(var tx=startX;tx<=endX;tx++){
        var url=tileUrl(tx,ty,air.zoom);if(!url)continue;
        var img=document.createElement('img');img.src=url;img.alt='تصویر ماهواره‌ای';img.draggable=false;
        img.style.left=Math.round(w/2+(tx*TILE-center.x))+'px';img.style.top=Math.round(h/2+(ty*TILE-center.y))+'px';
        frag.appendChild(img);
      }
    }
    tiles.innerHTML='';tiles.appendChild(frag);if(empty)empty.style.display='none';renderMarker();
  }
  function scheduleRender(){if(air.raf)return;air.raf=requestAnimationFrame(function(){air.raf=0;render();});}
  function acceptPosition(pos){
    var c=pos&&pos.coords;if(!c)return;
    var lat=Number(c.latitude),lng=Number(c.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
    air.userLat=lat;air.userLng=lng;air.accuracy=Number.isFinite(Number(c.accuracy))?Number(c.accuracy):null;
    if(air.follow||air.lat==null){air.lat=lat;air.lng=lng;}
    updateCoordinates();updateAccuracy();scheduleRender();
    airStatus('موقعیت GPS دریافت شد · دقت تقریبی '+(air.accuracy==null?'نامشخص':air.accuracy.toFixed(0)+' متر')+' ✓');
  }
  function locationError(err){
    var msg='دریافت موقعیت ناموفق بود. GPS و اجازه مکان‌یابی را بررسی کنید.';
    if(err&&err.code===1)msg='اجازه دسترسی به موقعیت مکانی داده نشد. مجوز مکان‌یابی MiladGeo را فعال کنید.';
    else if(err&&err.code===2)msg='موقعیت فعلاً در دسترس نیست؛ GPS را روشن کنید و فضای بازتری را امتحان کنید.';
    else if(err&&err.code===3)msg='زمان دریافت GPS تمام شد؛ دوباره تلاش کنید.';
    airStatus(msg);
  }
  function startGPS(){
    if(!navigator.geolocation){airStatus('مکان‌یابی این مرورگر در دسترس نیست.');return;}
    if(air.started)return;
    air.started=true;airStatus('در حال دریافت موقعیت دقیق GPS…');
    navigator.geolocation.getCurrentPosition(acceptPosition,locationError,{enableHighAccuracy:true,timeout:18000,maximumAge:3000});
    try{air.watchId=navigator.geolocation.watchPosition(acceptPosition,function(err){if(air.userLat==null)locationError(err);},{enableHighAccuracy:true,maximumAge:1500,timeout:20000});}catch(e){air.watchId=null;}
  }
  function centerOnUser(){
    if(air.userLat==null||air.userLng==null){startGPS();airStatus('برای مرکزکردن نقشه، منتظر دریافت GPS بمانید.');return;}
    air.lat=air.userLat;air.lng=air.userLng;air.follow=true;updateFollow();scheduleRender();airStatus('نقشه روی موقعیت فعلی شما مرکز شد.');
  }
  function updateFollow(){
    var b=q('m18AirFollow');if(!b)return;
    b.textContent='تعقیب: '+(air.follow?'روشن':'خاموش');b.setAttribute('aria-pressed',air.follow?'true':'false');
  }
  function pan(dx,dy){
    if(air.lat==null||air.lng==null)return;
    var c=worldXY(air.lat,air.lng,air.zoom),size=Math.pow(2,air.zoom)*TILE;
    var nx=((c.x-dx)%size+size)%size,ny=Math.max(0,Math.min(size-1,c.y-dy)),merc=1-2*ny/size;
    air.lat=clampLat(180/Math.PI*Math.atan(Math.sinh(Math.PI*merc)));air.lng=wrapLng(nx/size*360-180);
  }
  function zoom(delta){
    if(air.lat==null||air.lng==null){startGPS();return;}
    air.zoom=Math.max(3,Math.min(MAX_ZOOM,air.zoom+delta));scheduleRender();
  }
  function stopGPS(){
    if(air.watchId!=null&&navigator.geolocation){try{navigator.geolocation.clearWatch(air.watchId);}catch(e){}}
    air.watchId=null;air.started=false;air.drag=null;
  }
  function setMode(isAir){
    var dialView=q('m18DialView'),shell=q('m18AirShell'),dialBtn=q('m18DialModeBtn'),airBtn=q('m18AirModeBtn');
    if(dialView)dialView.classList.toggle('m18-dial-view-hidden',!!isAir);
    if(shell)shell.hidden=!isAir;
    if(dialBtn){dialBtn.classList.toggle('active',!isAir);dialBtn.setAttribute('aria-pressed',isAir?'false':'true');}
    if(airBtn){airBtn.classList.toggle('active',!!isAir);airBtn.setAttribute('aria-pressed',isAir?'true':'false');}
    if(isAir){buildDegreeLabels();updateHeading();updateCoordinates();updateAccuracy();scheduleRender();startGPS();}
    else stopGPS();
  }
  function bind(){
    var map=q('m18AirMap');if(!map)return;
    map.addEventListener('pointerdown',function(e){
      if(e.target&&e.target.closest&&e.target.closest('.m18-air-map-controls'))return;
      if(air.lat==null||air.lng==null)return;
      air.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      if(map.setPointerCapture){try{map.setPointerCapture(e.pointerId);}catch(err){}}
      e.preventDefault();
    });
    map.addEventListener('pointermove',function(e){
      if(!air.drag||e.pointerId!==air.drag.id)return;
      var dx=e.clientX-air.drag.x,dy=e.clientY-air.drag.y;
      if(Math.abs(dx)+Math.abs(dy)<1)return;
      air.follow=false;updateFollow();pan(dx,dy);air.drag.x=e.clientX;air.drag.y=e.clientY;scheduleRender();e.preventDefault();
    });
    function endDrag(e){if(air.drag&&e.pointerId===air.drag.id)air.drag=null;}
    map.addEventListener('pointerup',endDrag);map.addEventListener('pointercancel',endDrag);
    map.addEventListener('wheel',function(e){e.preventDefault();zoom(e.deltaY<0?1:-1);},{passive:false});
    var plus=q('m18AirZoomIn'),minus=q('m18AirZoomOut'),center=q('m18AirCenter'),follow=q('m18AirFollow'),gps=q('m18AirGps');
    if(plus)plus.addEventListener('click',function(e){e.stopPropagation();zoom(1);});
    if(minus)minus.addEventListener('click',function(e){e.stopPropagation();zoom(-1);});
    if(center)center.addEventListener('click',function(e){e.stopPropagation();centerOnUser();});
    if(follow)follow.addEventListener('click',function(e){e.stopPropagation();air.follow=!air.follow;updateFollow();if(air.follow)centerOnUser();});
    if(gps)gps.addEventListener('click',function(){air.started=false;startGPS();});
    var dialBtn=q('m18DialModeBtn'),airBtn=q('m18AirModeBtn');
    if(dialBtn)dialBtn.addEventListener('click',function(){setMode(false);});
    if(airBtn)airBtn.addEventListener('click',function(){setMode(true);});
    var az=q('m18Azimuth');
    if(az&&window.MutationObserver)new MutationObserver(updateHeading).observe(az,{childList:true,characterData:true,subtree:true});
    updateHeading();updateFollow();
    var oldStop=window.m18Stop;
    window.m18Stop=function(){try{if(typeof oldStop==='function')oldStop();}finally{stopGPS();}};
  }
  bind();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initMiladGeoAerialCompass);
else initMiladGeoAerialCompass();
})();