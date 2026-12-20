/* YearProgress interface controller. */
(function (root) {
  'use strict';

  const core = root.YearProgressCore;
  const { parts, bounds, progress, pct, isoWeek, solarInfo, CITIES,
    formatDate: fmt, capitalize: cap, remaining, shift, utcCalendar } = core;
  const { updateCountdowns, updateProgress } = root.YearProgressRendering;
  let language = 'fr';
  let precision = 3;

  function start() {
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const storage=root.YearProgressStorage.createStorage();const stored=(key,fallback)=>storage.get(key,fallback);const save=(key,value)=>storage.set(key,value);
language=stored('language','fr')==='en'?'en':'fr';
const tr=(fr,en)=>language==='en'?en:fr;
const settings=root.YearProgressSettings.readSettings(storage,CITIES[0]);
let location=settings.location;
let period=settings.period;
let immersive=settings.immersive;
let wakeEnabled=settings.wake;
let showRemaining=settings.remaining;
let wakeLock=null,timer,solarCache,moonCache,seasonCache,boundsCache,detailsCacheKey;
let themeMode=settings.themeMode,manualTheme=settings.manualTheme;
precision=settings.precision;
core.setLanguage(language);
core.setPrecision(precision);
function cityName(city){return root.YearProgressLocation.cityName(city,language)}
function time(date){return fmt(date,location.tz,{hour:'2-digit',minute:'2-digit'})}function dateShort(date){return fmt(date,location.tz,{day:'numeric',month:'long'})}
function currentSolar(now){const key=`${location.lat},${location.lon}`;if(!solarCache||solarCache.key!==key||now>=solarCache.info.end){try{solarCache={key,info:solarInfo(now,location.lat,location.lon)}}catch{const hour=parts(now,location.tz).hour;solarCache={key,info:{polar:true,day:hour>=7&&hour<19,end:new Date(+now+60000),unavailable:true}}}}return solarCache.info}
let themeManager;
themeManager=root.YearProgressThemes.createThemeController({document,storage,getSolarDay:()=>currentSolar(new Date()).day,initialMode:themeMode,initialManualTheme:manualTheme,onChange:mode=>{themeMode=mode;manualTheme=themeManager.manualTheme}});
function applyThemeAppearance(light){return themeManager.apply(light)}
function setTheme(mode){themeManager.set(mode);themeMode=themeManager.mode;manualTheme=themeManager.manualTheme;$('#theme-setting').value=themeMode}
function setPeriod(p){period=p;detailsCacheKey=null;boundsCache=null;save('period',p);document.body.dataset.period=p;$$('[data-tab]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.tab===p));b.tabIndex=b.dataset.tab===p?0:-1});positionTab();render()}
function positionTab(){const b=$(`[data-tab="${period}"]`),bar=$('.tab-indicator');bar.style.width=b.offsetWidth+'px';bar.style.transform=`translateX(${b.offsetLeft-4}px)`}
const detailsRenderer=root.YearProgressRendering.createDetailsRenderer({core,translate:tr,getLocation:()=>location,getLanguage:()=>language,currentSolar,time:date=>time(date),dateShort});
function currentBounds(now){const local=parts(now,location.tz);let dateKey;if(period==='year')dateKey=String(local.year);else if(period==='month')dateKey=`${local.year}-${local.month}`;else if(period==='week'){const weekday=(utcCalendar(local.year,local.month,local.day).getUTCDay()+6)%7;dateKey=shift(local.year,local.month,local.day,-weekday).join('-')}else dateKey=`${local.year}-${local.month}-${local.day}`;const key=`${location.tz}:${period}:${dateKey}`;if(!boundsCache||boundsCache.key!==key)boundsCache={key,value:bounds(now,location.tz,period)};return {...boundsCache.value,p:local}}
function render(){const now=new Date(),sun=currentSolar(now),b=currentBounds(now),value=progress(now,b.start,b.end),formatted=pct(value);document.body.classList.toggle('night',!sun.day);if(themeMode==='auto')themeManager.updateForSolarDay(sun.day);updateProgress({ring:$('#progress-fill'),percentage:$('#percentage'),integer:$('#integer'),decimals:$('#decimals'),value,formatted,description:`${formatted} ${tr('pour cent. Double-cliquez pour le mode immersif.','percent. Double-click for immersive mode.')}`});$('#period-label').textContent=period==='day'?cap(fmt(now,location.tz,{weekday:'long',day:'numeric',month:'long',year:'numeric'})):period==='week'?`${tr('Semaine','Week')} ${isoWeek(b.p)}`:period==='month'?cap(fmt(now,location.tz,{month:'long',year:'numeric'})):String(b.p.year);$('#clock').textContent=fmt(now,location.tz,{hour:'2-digit',minute:'2-digit',second:'2-digit',...(language==='fr'?{hourCycle:'h23'}:{})});$('#location-name').textContent=cityName(location);$('#period-remaining').hidden=!showRemaining;$('#period-remaining').textContent=showRemaining?`${tr('Temps restant','Time remaining')} · ${remaining(b.end-now)}`:'';const detailKey=`${period}:${location.lat},${location.lon}:${location.tz}:${language}:${precision}:${Math.floor(+now/60000)}`;if(detailKey!==detailsCacheKey){$('#details').innerHTML=detailsRenderer.render(period,now,b);detailsCacheKey=detailKey}updateCountdowns($('#details'),remaining)}
function tick(){clearTimeout(timer);if(document.hidden)return;render();timer=setTimeout(tick,1000-Date.now()%1000+5)}
let geoRequest=0;
function invalidateGeo(){geoRequest++}
function chooseCity(city){invalidateGeo();location=city;boundsCache=null;detailsCacheKey=null;save('location',city);solarCache=moonCache=seasonCache=null;$('#location-dialog').close();tick()}
let cityDatabase=CITIES;
let cityDatabasePromise;
let cityResults=[], activeCity=-1, selectionLost=false;
function sameCity(a,b){
 if(a.geonameId&&b.geonameId)return a.geonameId===b.geonameId;
 if(a.tz!==b.tz||Math.abs(a.lat-b.lat)>=0.1||Math.abs(a.lon-b.lon)>=0.1)return false;
 const normalize=root.YearProgressLocation.normalize;
 const names=city=>[city.name,city.asciiName,...(city.aliases?.fr||[]),...(city.aliases?.en||[]),...(city.aliases?.other||[])].filter(Boolean).map(name=>normalize(name.split(',')[0]));
 const left=names(a);return names(b).some(name=>left.includes(name));
}
function createCityResult(city, index) {
 const button = document.createElement('button');
 button.type = 'button';
 button.id = `city-result-${index}`;
 button.setAttribute('role', 'option');
 button.setAttribute('aria-selected', String(index === activeCity));
 button.textContent = cityName(city);
 button.addEventListener('click', () => chooseCity(city));
 return button;
}

function showCities(query = '', preserve = false) {
 const previous = preserve && activeCity >= 0 ? cityResults[activeCity] : null;
 const list = $('#city-results');
 const input = $('#city-search');
 const oldScroll = list.scrollTop;
 activeCity = -1;
 if (!preserve) selectionLost = false;
 cityResults = root.YearProgressLocation.search(cityDatabase, query, language, 8);
 if (previous) {
  activeCity = cityResults.findIndex(city => sameCity(previous, city));
  selectionLost = activeCity < 0;
 }
 input.removeAttribute('aria-activedescendant');
 list.replaceChildren(...cityResults.map(createCityResult));
 if (activeCity >= 0) input.setAttribute('aria-activedescendant', `city-result-${activeCity}`);
 if (preserve) list.scrollTop = oldScroll;
 if (!cityResults.length) list.textContent = tr('Aucune ville trouvée.', 'No cities found.');
}

function loadCityDatabase() {
 if (cityDatabasePromise) return cityDatabasePromise;
 cityDatabasePromise = root.YearProgressLocation.load('./data/cities-v16.json')
  .then(cities => {
   cityDatabase = cities;
   showCities($('#city-search').value, true);
  })
  .catch(() => { cityDatabasePromise = null; });
 return cityDatabasePromise;
}
const immersiveController=root.YearProgressImmersive.createImmersiveController({document,button:$('#immersive-button'),checkbox:$('#immersive-setting'),storage,translate:tr});
function activity(){immersiveController.activity()}
function setImmersive(on){immersive=immersiveController.set(on)}
async function requestWake(){if(wakeLock){await wakeLock.release();wakeLock=null}if(wakeEnabled&&!document.hidden&&'wakeLock'in navigator){try{wakeLock=await navigator.wakeLock.request('screen')}catch(e){$('#location-message').textContent=tr('Le maintien de l’écran allumé est indisponible.','Keeping the screen awake is unavailable.')}}}
$$('[data-tab]').forEach(button=>button.addEventListener('click',()=>setPeriod(button.dataset.tab)));
window.addEventListener('resize',positionTab);
root.YearProgressThemes.bindAutoGesture($('#theme-button'),()=>setTheme('auto'),()=>setTheme(document.body.classList.contains('light')?'dark':'light'));
root.YearProgressThemes.bindAutoGesture($('.brand'),()=>setTheme('auto'));
$('.brand').addEventListener('click',event=>event.preventDefault());
$('#fullscreen-button').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()}catch{}});
$('#settings-button').addEventListener('click',()=>$('#settings-dialog').showModal());
function openLocation(){invalidateGeo();$('#city-search').value='';$('#location-message').textContent=tr('Votre position reste sur cet appareil.','Your location stays on this device.');$('#city-results').scrollTop=0;showCities();$('#location-dialog').showModal();loadCityDatabase()}
$('#location-button').addEventListener('click',openLocation);
$('#location-dialog').addEventListener('close',invalidateGeo);
$('#location-dialog').addEventListener('cancel',invalidateGeo);
$('#location-dialog .close-button').addEventListener('click',invalidateGeo);
$('#city-search').addEventListener('input',event=>showCities(event.target.value));
function handleCitySearchKeydown(event) {
 if (event.isComposing) return;

 if (event.key === 'Escape') {
  event.preventDefault();
  invalidateGeo();
  $('#location-dialog').close();
  $('#city-search').value = '';
  showCities();
  $('#location-button').focus();
  return;
 }

 if (event.key === 'Enter') {
  event.preventDefault();
  if (cityResults.length && !selectionLost) {
   chooseCity(cityResults[activeCity < 0 ? 0 : activeCity]);
  }
  return;
 }

 if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
 event.preventDefault();
 if (!cityResults.length) return;
 selectionLost = false;
 const direction = event.key === 'ArrowDown' ? 1 : -1;
 activeCity = activeCity < 0
  ? (direction === 1 ? 0 : cityResults.length - 1)
  : (activeCity + direction + cityResults.length) % cityResults.length;
 Array.from($('#city-results').children).forEach((element, index) => {
  element.setAttribute('aria-selected', String(index === activeCity));
 });
 const selected = $(`#city-result-${activeCity}`);
 $('#city-search').setAttribute('aria-activedescendant', selected.id);
 selected.scrollIntoView({ block: 'nearest' });
}

function requestCurrentLocation() {
 const request = ++geoRequest;
 if (!navigator.geolocation) {
  $('#location-message').textContent = tr(
   'La géolocalisation est indisponible. Choisissez une ville.',
   'Location is unavailable. Choose a city.'
  );
  return;
 }
 $('#location-message').textContent = tr('Recherche de votre position…', 'Finding your location…');
 navigator.geolocation.getCurrentPosition(position => {
  if (request !== geoRequest) return;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  chooseCity({ name: 'Position actuelle', lat: position.coords.latitude, lon: position.coords.longitude, tz });
 }, () => {
  if (request !== geoRequest) return;
  $('#location-message').textContent = tr(
   'Position indisponible. Votre ville actuelle est conservée.',
   'Location unavailable. Your current city has been kept.'
  );
 }, { timeout: 10000, maximumAge: 3600000 });
}

$('#city-search').addEventListener('keydown', handleCitySearchKeydown);
$('#geo-button').addEventListener('click', requestCurrentLocation);
$('#immersive-button').addEventListener('click',()=>setImmersive(!immersive));
root.YearProgressThemes.bindAutoGesture($('#percentage'),()=>setImmersive(!immersive));
$('#immersive-setting').addEventListener('change',event=>setImmersive(event.target.checked));
$('#wake-setting').checked=wakeEnabled;
$('#remaining-setting').checked=showRemaining;
$('#remaining-setting').addEventListener('change',event=>{showRemaining=event.target.checked;save('remaining',showRemaining);render()});
$('#theme-setting').addEventListener('change',event=>setTheme(event.target.value));
$('#precision-setting').addEventListener('change',event=>{precision=Number(event.target.value);core.setPrecision(precision);save('precision',precision);render()});
$('#reset-settings').addEventListener('click',()=>{root.YearProgressSettings.resetSettings(storage);language='fr';core.setLanguage(language);precision=3;core.setPrecision(precision);showRemaining=false;immersive=false;wakeEnabled=false;manualTheme='dark';setImmersive(false);requestWake();setTheme('auto');$('#remaining-setting').checked=false;$('#wake-setting').checked=false;applyLanguage()});
$('#wake-setting').addEventListener('change',event=>{wakeEnabled=event.target.checked;save('wake',wakeEnabled);requestWake()});
['pointermove','touchstart','keydown'].forEach(type=>document.addEventListener(type,activity,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();requestWake()}else clearTimeout(timer)});
$$('[data-tab]').forEach(button=>button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=['day','week','month','year'];let index=tabs.indexOf(period);if(event.key==='ArrowRight')index=(index+1)%tabs.length;else if(event.key==='ArrowLeft')index=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')index=0;else if(event.key==='End')index=tabs.length-1;else return;setPeriod(tabs[index]);$(`[data-tab="${period}"]`).focus()}));
let touchX=0;
$('#main').addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX},{passive:true});
$('#main').addEventListener('touchend',event=>{const delta=event.changedTouches[0].clientX-touchX;if(Math.abs(delta)>70){const tabs=['day','week','month','year'];setPeriod(tabs[(tabs.indexOf(period)+(delta<0?1:3))%tabs.length])}},{passive:true});
function applyLanguage(){
 document.documentElement.lang=language;document.title=tr('YearProgress — Le temps qui passe, en temps réel','YearProgress — Time passing, in real time');const description=tr('Visualisez la progression du jour, de la semaine, du mois et de l’année.','See how far the day, week, month, and year have progressed.');const meta=document.querySelector('meta[name=description]');if(meta)meta.content=description;const socialDescription=document.querySelector('meta[property="og:description"]');if(socialDescription)socialDescription.content=description;const socialTitle=document.querySelector('meta[property="og:title"]');if(socialTitle)socialTitle.content=document.title;const socialLocale=document.querySelector('meta[property="og:locale"]');if(socialLocale)socialLocale.content=language==='en'?'en_US':'fr_FR';
 const text=(selector,fr,en)=>{const el=$(selector);if(el)el.textContent=tr(fr,en)};
 const attr=(selector,name,fr,en)=>{const el=$(selector);if(el)el.setAttribute(name,tr(fr,en))};
 [['day','Jour','Day'],['week','Semaine','Week'],['month','Mois','Month'],['year','Année','Year']].forEach(([key,fr,en])=>text(`[data-tab="${key}"]`,fr,en));
 text('#language-label','Langue','Language');text('#theme-label','Thème','Theme');text('#precision-label','Décimales','Decimal places');text('#remaining-label','Temps restant','Time remaining');text('#remaining-help','Afficher le temps avant la fin de la période','Show time until the period ends');text('#reset-settings','Rétablir les réglages par défaut','Restore default settings');
 text('#settings-dialog .dialog-kicker','À VOTRE RYTHME','AT YOUR OWN PACE');text('#settings-dialog h2','Paramètres','Settings');const rows=$$('#settings-dialog .setting-row');rows[4].querySelector('strong').textContent=tr('Mode immersif','Immersive mode');rows[4].querySelector('small').textContent=tr('Masquer les commandes au repos','Hide controls when idle');rows[5].querySelector('strong').textContent=tr('Garder l’écran allumé','Keep screen awake');rows[5].querySelector('small').textContent=tr('Lorsque le navigateur le permet','When supported by your browser');const themeOptions=$$('#theme-setting option');themeOptions[0].textContent='Auto';themeOptions[1].textContent=tr('Sombre','Dark');themeOptions[2].textContent=tr('Clair','Light');$('#theme-setting').value=themeMode;$('#precision-setting').value=String(precision);$('#remaining-setting').checked=showRemaining;
 text('.settings-note','Vos préférences restent sur cet appareil.','Your preferences stay on this device.');text('#location-dialog .dialog-kicker','VOTRE REPÈRE','YOUR LOCATION');text('#location-dialog h2','Où êtes-vous ?','Where are you?');text('#location-dialog .dialog-card > p','Le temps et le ciel, à votre heure locale.','Time and sky, in your local time.');
 const geo=$('#geo-button');geo.lastChild.textContent=tr(' Utiliser ma position actuelle',' Use my current location');const or=$('#location-dialog .or');or.childNodes[1].textContent=tr('ou choisir une ville','or choose a city');text('.search-label','Rechercher une ville','Search for a city');text('#location-message','Votre position reste sur cet appareil.','Your location stays on this device.');const attribution=$('#city-attribution');if(attribution){const source=document.createElement('a');source.href='https://www.geonames.org/';source.target='_blank';source.rel='noreferrer';source.textContent='GeoNames';const license=document.createElement('a');license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noreferrer';license.textContent='CC BY 4.0';attribution.replaceChildren(document.createTextNode(tr('Villes issues de ','City data from ')),source,document.createTextNode(' · '),license)}
 attr('#location-button','aria-label','Changer de ville','Choose a city');attr('.brand','aria-label','YearProgress, accueil','YearProgress, home');attr('.brand','title','Double-cliquez pour basculer le thème auto','Double-click to toggle auto theme');attr('#city-search','placeholder','Paris, Montréal, Tokyo…','Paris, Montreal, Tokyo…');attr('.period-nav','aria-label','Période','Period');attr('.hero','aria-label','Progression','Progress');attr('.progress-ring svg','aria-label','Progression de la période','Period progress');attr('#theme-button','aria-label','Changer de thème','Change theme');attr('#theme-button','title','Cliquez pour changer de thème, double-cliquez pour Auto','Click to switch themes, double-click for Auto');attr('#fullscreen-button','aria-label','Plein écran','Full screen');attr('#fullscreen-button','title','Plein écran','Full screen');attr('#settings-button','aria-label','Paramètres','Settings');attr('#settings-button','title','Paramètres','Settings');attr('#percentage','title','Double-cliquez pour le mode immersif','Double-click for immersive mode');attr('#remaining-setting','aria-label','Temps restant','Time remaining');attr('#immersive-setting','aria-label','Mode immersif','Immersive mode');attr('#wake-setting','aria-label','Garder l’écran allumé','Keep screen awake');attr('#immersive-button','title','Mode immersif','Immersive mode');$$('.close-button').forEach(el=>el.setAttribute('aria-label',tr('Fermer','Close')));$('#language-setting').value=language;setTheme(themeMode);setImmersive(immersive);showCities($('#city-search').value);positionTab();render();
}
$('#language-setting').addEventListener('change',e=>{language=e.target.value==='en'?'en':'fr';core.setLanguage(language);save('language',language);detailsCacheKey=null;applyLanguage()});
setPeriod(period);applyLanguage();tick();requestWake();try{if('serviceWorker'in navigator&&locationProtocol()){let hadController=Boolean(navigator.serviceWorker.controller);navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)window.location.reload();hadController=true});navigator.serviceWorker.register('./sw.js').catch(()=>{})}}catch{}function locationProtocol(){return window.isSecureContext&&/^https?:$/.test(window.location.protocol)}
if(!root.YearProgressSettings.validCity(stored('location',null))){setTimeout(openLocation,500)}
  }

  root.YearProgressApp = { start };
})(typeof window === 'undefined' ? globalThis : window);
