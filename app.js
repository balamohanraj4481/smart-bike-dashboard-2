const $=s=>document.querySelector(s);
const labels=$('#dialLabels');
for(let v=0;v<=140;v+=20){const angle=(-135+v/140*270)*Math.PI/180;const x=150+91*Math.cos(angle),y=150+91*Math.sin(angle);const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',x);t.setAttribute('y',y);t.textContent=v;labels.appendChild(t)}
function updateClock(){const d=new Date();$('#headerClock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('#mainClock').innerHTML=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}).replace(/\s?(AM|PM)/,'')+'<span>'+d.toLocaleTimeString([],{hour12:true}).match(/AM|PM/)[0]+'</span>';$('#dateText').textContent=d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric',year:'numeric'})}updateClock();setInterval(updateClock,1000);
// GPS speedometer, estimated gear and persistent GPS odometer.
const ODO_KEY='splendorProOdoKmV14';
const ODO_DEFAULT=24560;
let odo=Number(localStorage.getItem(ODO_KEY));
if(!Number.isFinite(odo)||odo<0) odo=ODO_DEFAULT;
$('#odoValue').textContent=odo.toLocaleString(undefined,{maximumFractionDigits:1})+' km';
let lastSpeed=0,watchId=null,lastFix=null,gear='N';
function setGear(speed){
  // Gear is an estimate from road speed, not a sensor reading from the gearbox.
  const limits={N:3,1:18,2:32,3:48};
  let next=gear;
  if(gear==='N'){if(speed>=4)next='1'}
  else if(gear==='1'){if(speed<2)next='N';else if(speed>=20)next='2'}
  else if(gear==='2'){if(speed<16)next='1';else if(speed>=34)next='3'}
  else if(gear==='3'){if(speed<29)next='2';else if(speed>=50)next='4'}
  else if(gear==='4'&&speed<44)next='3';
  gear=next;$('#gearValue').textContent=gear;
}
function showSpeed(value){
  const speed=Math.max(0,Math.min(180,value));
  // Light smoothing prevents GPS jitter from making the display flicker.
  lastSpeed=lastSpeed===0?speed:(lastSpeed*0.68+speed*0.32);
  $('#speedValue').textContent=Math.round(lastSpeed);
  setGear(lastSpeed);
}
function haversine(a,b){
  const rad=x=>x*Math.PI/180,R=6371000;
  const dLat=rad(b.latitude-a.latitude),dLon=rad(b.longitude-a.longitude);
  const h=Math.sin(dLat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.sqrt(h));
}
function saveOdo(){
  $('#odoValue').textContent=odo.toLocaleString(undefined,{minimumFractionDigits:1,maximumFractionDigits:1})+' km';
  localStorage.setItem(ODO_KEY,String(odo));
}
function gpsSuccess(position){
  const c=position.coords,now=position.timestamp||Date.now();
  if(!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude))return;
  const accuracy=Number(c.accuracy)||9999;
  if(accuracy>60){$('#gpsStatus').textContent='● GPS WEAK';$('#gpsNote').textContent='GPS accuracy is low: ±'+Math.round(accuracy)+' m';return;}
  let speed=Number.isFinite(c.speed)&&c.speed>=0?c.speed*3.6:0;
  if(lastFix){
    const dt=(now-lastFix.time)/1000;
    const distance=haversine(lastFix,c);
    if(dt>0.7&&dt<15&&accuracy<=35&&lastFix.accuracy<=35){
      const derived=distance/dt*3.6;
      if(derived<=180&&distance>=2){
        // Count only plausible, reasonably accurate GPS movement.
        odo+=distance/1000;
        saveOdo();
        if(!Number.isFinite(c.speed)||c.speed<0)speed=derived/3.6*3.6;
      }
    }
  }
  lastFix={latitude:c.latitude,longitude:c.longitude,time:now,accuracy};
  showSpeed(speed);
  $('#gpsStatus').textContent='● GPS ON';
  $('#gpsNote').textContent='GPS accuracy: ±'+Math.round(accuracy)+' m';
}
function gpsError(error){
  lastFix=null;showSpeed(0);
  if(error&&error.code===1){$('#gpsStatus').textContent='● GPS BLOCKED';$('#gpsNote').textContent='Allow location access for GPS speed and ODO';}
  else if(error&&error.code===3){$('#gpsStatus').textContent='● GPS SEARCHING';$('#gpsNote').textContent='Waiting for GPS signal…';}
  else{$('#gpsStatus').textContent='● GPS WEAK';$('#gpsNote').textContent='Move outdoors for a better GPS signal';}
}
$('#gpsStatus').textContent='● GPS SEARCHING';
if('geolocation'in navigator){
  watchId=navigator.geolocation.watchPosition(gpsSuccess,gpsError,{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
}else{gpsError({code:2});}
$('#navBtn').addEventListener('click',()=>{if(navigator.geolocation)navigator.geolocation.getCurrentPosition(p=>window.open(`https://www.google.com/maps/dir/?api=1&destination=${p.coords.latitude},${p.coords.longitude}`,'_blank'),()=>window.open('https://maps.google.com','_blank'));else window.open('https://maps.google.com','_blank')});
const audio=$('#audio');$('#audioFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;audio.src=URL.createObjectURL(f);$('#trackName').textContent=f.name.replace(/\.[^.]+$/,'');audio.play().then(()=>$('#playBtn').textContent='Ⅱ').catch(()=>{});});$('#playBtn').onclick=()=>{if(!audio.src){$('#audioFile').click();return}if(audio.paused){audio.play();$('#playBtn').textContent='Ⅱ'}else{audio.pause();$('#playBtn').textContent='▶'}};audio.addEventListener('ended',()=>$('#playBtn').textContent='▶');audio.addEventListener('timeupdate',()=>{const pct=audio.duration?audio.currentTime/audio.duration*100:0;$('#progressFill').style.width=pct+'%';$('#currentTime').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration)});function fmt(n){if(!Number.isFinite(n))return'0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
$('#prevBtn').onclick=()=>audio.currentTime=0;$('#nextBtn').onclick=()=>audio.currentTime=audio.duration||0;$('#repeatBtn').onclick=()=>{audio.loop=!audio.loop;$('#repeatBtn').style.color=audio.loop?'#00caff':'white'};$('#shuffleBtn').onclick=()=>$('#shuffleBtn').style.color=$('#shuffleBtn').style.color==='cyan'?'white':'#00caff';
$('.shortcut-row').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;if(a==='music')$('#audioFile').click();if(a==='maps')$('#navBtn').click();});document.querySelectorAll('.rail-btn').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.rail-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');const target=b.dataset.target;if(target==='music')$('#audioFile').click();if(target==='maps')$('#navBtn').click()}));
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
