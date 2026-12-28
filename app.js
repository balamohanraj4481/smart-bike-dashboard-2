const $=id=>document.getElementById(id);
function tick(){const d=new Date();$('clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('bigClock').innerHTML=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}).replace(' ','<small> ')+'</small>';$('date').textContent=d.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:'numeric'});}
tick();setInterval(tick,1000);
function weatherDescription(code){
 const map={
  0:['☀️','Clear sky'],1:['🌤️','Mainly clear'],2:['⛅','Partly cloudy'],3:['☁️','Overcast'],
  45:['🌫️','Fog'],48:['🌫️','Depositing rime fog'],
  51:['🌦️','Light drizzle'],53:['🌦️','Drizzle'],55:['🌧️','Dense drizzle'],
  56:['🌧️','Freezing drizzle'],57:['🌧️','Heavy freezing drizzle'],
  61:['🌧️','Slight rain'],63:['🌧️','Moderate rain'],65:['🌧️','Heavy rain'],
  66:['🌧️','Freezing rain'],67:['🌧️','Heavy freezing rain'],
  71:['🌨️','Slight snow'],73:['🌨️','Moderate snow'],75:['❄️','Heavy snow'],
  77:['🌨️','Snow grains'],80:['🌦️','Rain showers'],81:['🌧️','Rain showers'],
  82:['⛈️','Violent rain showers'],85:['🌨️','Snow showers'],86:['❄️','Heavy snow showers'],
  95:['⛈️','Thunderstorm'],96:['⛈️','Thunderstorm with hail'],99:['⛈️','Severe thunderstorm']
 };
 return map[code]||['🌡️','Weather unavailable'];
}
let lastWeatherFetch=0;
async function loadLiveWeather(lat,lon){
 const now=Date.now();
 if(now-lastWeatherFetch<10*60*1000)return;
 lastWeatherFetch=now;
 $('weatherCondition').textContent='Updating weather…';
 try{
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=auto`;
  const response=await fetch(url);
  if(!response.ok)throw new Error('Weather service unavailable');
  const data=await response.json();
  const current=data.current;
  const [icon,label]=weatherDescription(current.weather_code);
  $('weatherIcon').textContent=icon;
  $('weatherTemp').textContent=`${Math.round(current.temperature_2m)}°C`;
  $('weatherCondition').textContent=label;
  $('weatherPlace').textContent=`📍 Current location · Updated ${new Date(current.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`;
 }catch(err){
  $('weatherCondition').textContent='Weather unavailable';
  $('weatherPlace').textContent='📍 Check internet connection';
 }
}
// GPS speed stabilizer: reject poor fixes, smooth small jumps, and estimate from
// position changes only when the device does not provide a speed value.
let smoothedSpeed=0,lastGoodFix=null,lastWeatherCoordsAt=0;
const radians=n=>n*Math.PI/180;
function distanceMeters(a,b){const R=6371000,dLat=radians(b.latitude-a.latitude),dLon=radians(b.longitude-a.longitude);const x=Math.sin(dLat/2)**2+Math.cos(radians(a.latitude))*Math.cos(radians(b.latitude))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
function renderSpeed(kmh){const safe=Math.max(0,Math.min(180,kmh));$('speed').textContent=Math.round(safe);$('gear').textContent=safe<1?'N':safe<=20?'1':safe<=35?'2':safe<=50?'3':'4';}
if(navigator.geolocation){
 navigator.geolocation.watchPosition(p=>{
  const c=p.coords,accuracy=Number(c.accuracy)||999;
  if(accuracy>50){$('gpsStatus').textContent='● GPS WEAK';$('accuracy').textContent=`Weak GPS signal · ±${Math.round(accuracy)} m`;return;}
  $('gpsStatus').textContent='● GPS ON';
  let raw=Number.isFinite(c.speed)&&c.speed>=0?c.speed*3.6:null;
  if(raw===null&&lastGoodFix){const elapsed=(p.timestamp-lastGoodFix.timestamp)/1000;if(elapsed>=0.5&&elapsed<=8)raw=distanceMeters(lastGoodFix,c)/elapsed*3.6;}
  lastGoodFix={latitude:c.latitude,longitude:c.longitude,timestamp:p.timestamp};
  if(raw!==null&&Number.isFinite(raw)){raw=Math.min(raw,180);smoothedSpeed=smoothedSpeed*0.68+raw*0.32;if(smoothedSpeed<1.2)smoothedSpeed=0;renderSpeed(smoothedSpeed);}
  $('accuracy').textContent=`GPS accuracy ±${Math.round(accuracy)} m · Smoothed`;
  if(Date.now()-lastWeatherCoordsAt>10*60*1000){lastWeatherCoordsAt=Date.now();loadLiveWeather(c.latitude,c.longitude);}
 },()=>{$('gpsStatus').textContent='GPS BLOCKED';$('accuracy').textContent='Allow location permission';$('weatherCondition').textContent='Location permission needed';$('weatherPlace').textContent='📍 Enable location to load weather';},{enableHighAccuracy:true,maximumAge:500,timeout:15000});
}else{$('gpsStatus').textContent='GPS UNAVAILABLE';$('accuracy').textContent='This browser does not support GPS';}
const openMaps=()=>{const go=p=>window.open(`https://www.google.com/maps/dir/?api=1&destination=${p.coords.latitude},${p.coords.longitude}&travelmode=driving`,'_blank','noopener');if(navigator.geolocation)navigator.geolocation.getCurrentPosition(go,()=>window.open('https://maps.google.com','_blank'));else window.open('https://maps.google.com','_blank');};
$('openMaps').onclick=openMaps;$('navBtn').onclick=openMaps;$('maps').onclick=e=>{if(e.target.tagName!=='BUTTON')openMaps();};
const audio=$('audio');$('musicBtn').onclick=()=>$('audioFile').click();$('audioFile').onchange=e=>{const f=e.target.files[0];if(f){audio.src=URL.createObjectURL(f);$('trackName').textContent=f.name;audio.play().then(()=>$('play').textContent='Ⅱ').catch(()=>{});}};
$('play').onclick=()=>{if(!audio.src){$('audioFile').click();return;}if(audio.paused){audio.play();$('play').textContent='Ⅱ';}else{audio.pause();$('play').textContent='▶';}};
$('prev').onclick=()=>audio.currentTime=0;$('next').onclick=()=>audio.currentTime=Math.min(audio.duration||0,audio.currentTime+15);
audio.ontimeupdate=()=>{if(audio.duration){$('progress').style.width=audio.currentTime/audio.duration*100+'%';$('elapsed').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration);}};
audio.onended=()=>$('play').textContent='▶';function fmt(n){return `${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;}
$('phone').onclick=()=>location.href='tel:';$('eqBtn').onclick=()=>alert('Equalizer integration will be added in a later version.');$('btBtn').onclick=()=>alert('Connect your Bluetooth headset from Android Settings.');$('appsBtn').onclick=()=>alert('More apps will be added in a later version.');
document.querySelectorAll('.rail-btn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.rail-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');const a=b.dataset.action;if(a==='maps')openMaps();if(a==='music')$('audioFile').click();if(a==='phone')location.href='tel:';if(a==='settings')alert('Dashboard settings will be added later.');if(a==='home')window.scrollTo(0,0);});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});

// V30: welcome, trip computer, voice shortcuts and preferences.
const splash=$('welcomeSplash');
if(splash){
  const hide=()=>splash.classList.add('hide');
  if(document.readyState==='complete') setTimeout(hide,15000);
  else window.addEventListener('load',()=>setTimeout(hide,15000),{once:true});
}
let tripMeters=0,maxObserved=0,tripStarted=Date.now(),lastTripPoint=null;
const originalGpsWatch=navigator.geolocation;
// Track distance from accepted GPS fixes without treating low-quality points as valid.
if(navigator.geolocation){navigator.geolocation.watchPosition(pos=>{const c=pos.coords;if(c.accuracy>35)return; if(lastTripPoint){const d=distanceMeters(lastTripPoint,c);if(d>2&&d<250)tripMeters+=d;}lastTripPoint={latitude:c.latitude,longitude:c.longitude};const kmh=Math.max(0,(c.speed||0)*3.6);maxObserved=Math.max(maxObserved,kmh);const km=tripMeters/1000;$('tripDistance').textContent=km.toFixed(2)+' km';$('maxSpeed').textContent=Math.round(maxObserved)+' km/h';$('avgSpeed').textContent=(Date.now()>tripStarted?((km/((Date.now()-tripStarted)/3600000))||0):0).toFixed(1)+' km/h';const limit=Number(localStorage.getItem('bikeSpeedLimit')||80);if(kmh>limit&&!window._speedWarned){window._speedWarned=true;if('vibrate'in navigator)navigator.vibrate(150);setTimeout(()=>window._speedWarned=false,12000);}},()=>{}, {enableHighAccuracy:true,maximumAge:1000,timeout:12000});}
$('resetTrip')?.addEventListener('click',()=>{tripMeters=0;maxObserved=0;tripStarted=Date.now();lastTripPoint=null;$('tripDistance').textContent='0.00 km';$('avgSpeed').textContent='0 km/h';$('maxSpeed').textContent='0 km/h';});
$('settingsBtn')?.addEventListener('click',()=>{$('speedLimit').value=localStorage.getItem('bikeSpeedLimit')||80;$('themeSelect').value=localStorage.getItem('bikeTheme')||'blue';$('settingsModal').hidden=false;});
$('closeSettings')?.addEventListener('click',()=>{$('settingsModal').hidden=true;localStorage.setItem('bikeSpeedLimit',$('speedLimit').value||80);localStorage.setItem('bikeTheme',$('themeSelect').value);document.documentElement.dataset.theme=$('themeSelect').value;});
$('themeSelect')?.addEventListener('change',e=>document.documentElement.dataset.theme=e.target.value);
$('voiceBtn')?.addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('Voice commands are not supported by this browser.');return;}const r=new SR();r.lang='en-IN';r.onresult=e=>{const cmd=e.results[0][0].transcript.toLowerCase();if(cmd.includes('play'))$('play').click();else if(cmd.includes('pause')){audio.pause();$('play').textContent='▶';}else if(cmd.includes('next'))$('next').click();else if(cmd.includes('map')||cmd.includes('navigation'))openMaps();else if(cmd.includes('home'))window.scrollTo(0,0);else alert('Command not recognized: '+cmd);};r.onerror=()=>alert('Voice input unavailable. Please try again.');r.start();});
// Multiple local audio files: first selection starts playback; next/previous move through the queue.
let playlist=[],playlistIndex=0;const fileInput=$('audioFile');fileInput.multiple=true;
fileInput.addEventListener('change',e=>{playlist=Array.from(e.target.files||[]);playlistIndex=0;if(playlist.length)playTrack(0);});
function playTrack(i){if(!playlist.length)return;playlistIndex=(i+playlist.length)%playlist.length;audio.src=URL.createObjectURL(playlist[playlistIndex]);$('trackName').textContent=playlist[playlistIndex].name;audio.play().then(()=>$('play').textContent='Ⅱ').catch(()=>{});}
$('prev')?.addEventListener('click',()=>{if(playlist.length)playTrack(playlistIndex-1);else audio.currentTime=0;});
$('next')?.addEventListener('click',()=>{if(playlist.length)playTrack(playlistIndex+1);else audio.currentTime=Math.min(audio.duration||0,audio.currentTime+15);});
audio.addEventListener('ended',()=>{if(playlist.length>1)playTrack(playlistIndex+1);});
