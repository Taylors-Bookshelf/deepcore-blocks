// Screens: switching between them, home, settings, feedback, install hint, sharing, profile.
// ---------- screens ----------
let curScreen='home';
function show(which){
  if(which!=='game'&&tut.active){ tut.active=false; $('tutor').hidden=true; }
  if(curScreen!==which||which==='home') A.track('screen_view',{screen:which});
  curScreen=which; A.setScreen(which); if(which!=='game') closeSheet();
  $('home').hidden = which!=='home'; $('map').hidden = which!=='map'; $('craftPanel').hidden=true; if(coachSteps){ $('coach').hidden=true; coachSteps=null; coachEndFn=null; } closeBeltPop(); $('info').hidden=true;
  if(which==='game'){ layout(); drawTray(); ensureLoop(); }
}
function homeView(v){ ['homeMain','homeSettings'].forEach(id=>$(id).hidden = id!==v); $('home').classList.toggle('sub',v!=='homeMain'); }
// 3.0.0 (F-25): five sockets for core fragments at the top of home, the filled ones glowing. Each fragment held adds 3% ore and gems
// on every board (FRAG_BONUS in data.js, up to +15%), on top of the day's boost. A tap says what a socket is.
function fillFragments(){ const box=$('homeFrag'); box.innerHTML=''; const pct=Math.round(DeepcoreData.FRAG_BONUS*100);
  for(let k=0;k<DeepcoreData.FRAG_MAX;k++){ const on=k<fragments, b=document.createElement('button'); b.type='button'; b.className='sock'+(on?' on':''); b.textContent='✦';
    b.setAttribute('aria-label',on?`Core fragment ${k+1}`:'Empty fragment socket');
    b.onclick=()=>say(on?'Core fragment':'An empty socket',on?`You brought this back from the Ancient Core. Each fragment adds ${pct}% ore and gems on every board. You hold ${fragments}: +${fragments*pct}%.`+(fragments>=DeepcoreData.FRAG_MAX?' All five: Legendary!':'')
      :`Reach the Ancient Core to bring back a core fragment. Each one adds ${pct}% ore and gems on every board, up to five.`);
    box.append(b); }
  box.title=fragments>=DeepcoreData.FRAG_MAX?'Legendary':''; }
function showHome(){
  if(curScreen==='game') saveBoard();
  checkDay(); homeView('homeMain'); fillHome(); show('home'); showInstallHintIfDue();
}
const sbStr=sb=>sb?`Continue ${boardLabel(sb.idx)}`:'';
function fillHome(){
  const sb=savedBoard(), cont=$('contBtn'); cont.hidden=!sb; cont.textContent=sb?`Continue board ${boardLabel(sb.idx)}`:'';
  $('mapBtn').textContent=sb?'Map':'Play'; $('mapBtn').classList.toggle('go',!sb);
  $('hcWarn').hidden=!(dayState.lastClear&&dayState.lastClear!==dayState.day);
  { const m=modifierFor(dayState.day), t=$('homeTwist'); t.hidden=!m; t.textContent=m?`Today: ${m.name}. ${m.desc}`:''; }   // the daily twist (shown here and on each board's card since 2.4.0)
  fillFragments();
}
// the Pacific day can end while the app sits open on the home or map screen: refresh into the new day
function refreshIfNewDay(){
  if(curScreen==='game'||dayState.day===todayKey()) return;
  if(curScreen==='map') showMap({}); else { checkDay(); fillHome(); }
}
setInterval(refreshIfNewDay,30000);
// coming back from sleep or another app: drop any drag the phone cut short, and rebuild the map's scroll area (iOS can leave it ignoring taps)
function onResume(){
  if(drag){ const d=drag; drag=null; ghost.hidden=true; ghost.style.transition=''; slots[d.i].firstElementChild.style.opacity=''; }
  if(spDrag){ spDrag=null; spAim=null; ghost.hidden=true; }
  slots.forEach(sl=>{ sl.firstElementChild.style.opacity=''; });
  refreshIfNewDay();
  if(curScreen==='map'){ const sc=$('mapScroll'), top=sc.scrollTop; sc.style.overflowY='hidden'; void sc.offsetHeight; buildMap(); requestAnimationFrame(()=>{ sc.style.overflowY=''; void sc.offsetHeight; sc.scrollTop=top; }); }
  if(curScreen==='game'){ layout(); drawTray(); }
}
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') onResume(); });
window.addEventListener('pageshow',e=>{ if(e.persisted) onResume(); });
window.addEventListener('focus',()=>{ if(curScreen==='map') onResume(); });
$('mapBtn').onclick=()=>showMap({});
$('contBtn').onclick=()=>{ const sb=savedBoard(); if(!sb){ showMap({}); return; } show('game'); restoreBoard(sb); A.track('continue_board',{idx:sb.idx}); };
$('settingsBtn').onclick=()=>{ homeView('homeSettings'); syncSettingsUI(); A.setScreen('settings'); };
$('settingsBack').onclick=()=>showHome();
$('privacyRow').hidden=!A.canConfigure(); $('shareData').checked=A.isOn(); $('verLine').textContent='Version '+(self.APP_VERSION||'dev');
$('shareData').addEventListener('change',e=>{ if(e.target.checked){ A.setOptOut(false); A.track('analytics_opt',{on:true}); } else { A.track('analytics_opt',{on:false}); A.setOptOut(true); } });

// ---- first-time tips: each one shows once per player (life.tips), the first time its moment comes up ----
function tipOnce(key,show){ if(!life.tips) life.tips={}; if(life.tips[key]) return false; life.tips[key]=true; saveLife(); A.track('tip_shown',{tip:key}); show(); return true; }
// what the next tools still need, for the map's top bar: "Copper tools · copper 12/20 · wood 10/10"
function nextToolsText(){ const t=tool(); if(t>=TOOLS.length-1) return depthText(); const c=tcost(t+1);
  return `${TOOLS[t+1].name} · `+Object.entries(c).map(([k,v])=>`${DROPS[k][0].toLowerCase()} ${Math.min(bank[k]||0,v)}/${v}`).join(' · '); }
// ---- toast ----
let toastTimer=0;
function toast(msg,ms=2200){ let t=document.getElementById('toast'); if(!t){ t=document.createElement('div'); t.id='toast'; t.style.cssText='position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 30px);transform:translateX(-50%);z-index:60;background:#2f3136;color:#fff;box-shadow:inset 0 0 0 1px #ffcf5c;border-radius:10px;padding:10px 16px;font-size:calc(15px * var(--ts));font-weight:600;max-width:90%;text-align:center;pointer-events:none'; document.body.append(t); }
  t.textContent=msg; t.hidden=false; clearTimeout(toastTimer); toastTimer=setTimeout(()=>{ t.hidden=true; },ms); }

// ---- settings screen ----
function syncSettingsUI(){ syncDiffUI(); $('reduceOn').checked=!!settings.reduce; $('largeOn').checked=!!settings.large; $('codeBox').hidden=true; }
// difficulty (v2.6.0): Casual (default) or Challenging; a board in progress keeps the one it started with
const DIFF_NOTE={casual:'The dealer is forgiving: pieces almost always fit with your tray.',challenging:'Careless placements cave in fast, and the star lines are set for it.'};
function syncDiffUI(){ const d=settings.diff||'casual'; document.querySelectorAll('.diffRow .seg button').forEach(b=>{ const on=b.dataset.d===d; b.classList.toggle('on',on); b.setAttribute('aria-checked',on); }); $('diffNote').textContent=DIFF_NOTE[d]+(savedBoard()?' Your board in progress keeps its difficulty.':''); }
document.querySelectorAll('.diffRow .seg button').forEach(b=>b.addEventListener('click',()=>{ if(settings.diff===b.dataset.d) return; settings.diff=b.dataset.d; saveSettings(); syncDiffUI(); A.track('setting_change',{setting:'difficulty',value:settings.diff}); }));
$('reduceOn').addEventListener('change',e=>{ settings.reduce=e.target.checked; saveSettings(); applyDisplaySettings(); A.track('setting_change',{setting:'reduce_motion',value:settings.reduce}); });
$('largeOn').addEventListener('change',e=>{ settings.large=e.target.checked; saveSettings(); applyDisplaySettings(); A.track('setting_change',{setting:'large_text',value:settings.large}); });
$('tutorBtn').onclick=()=>replayTutorial();
// v2.9.4 (B-22): asks first, like every other step that loses progress (it used to erase on a second tap)
$('resetBtn').onclick=async()=>{
  if(!await ask('Erase all progress?','Your run, stash, tools, stars and records are deleted from this phone, and this cannot be undone. To keep a copy, cancel and tap Back up first.','Erase everything','Cancel')) return;
  A.track('progress_reset'); noSave=true; try{ Object.keys(localStorage).filter(k=>k.startsWith('deepcore-')&&k!=='deepcore-aid'&&k!=='deepcore-analytics').forEach(k=>localStorage.removeItem(k)); }catch(e){}
  location.reload();
};
// ---- back up and restore with a save code ----
$('backupBtn').onclick=()=>{ saveProfile(); const code=Meta.encodeSave({profile:lsGet(K_PROFILE),life,settings,day:lsGet(K_DAY),schema:SCHEMA}); $('codeText').value=code; $('codeText').readOnly=true; $('codeApply').hidden=true; $('codeCopy').hidden=false; $('codeMsg').textContent='Copy this code and keep it somewhere safe. Pasting it into Restore on any device brings your progress back.'; $('codeBox').hidden=false; A.track('save_backup'); };
$('restoreBtn').onclick=()=>{ $('codeText').value=''; $('codeText').readOnly=false; $('codeApply').hidden=false; $('codeCopy').hidden=true; $('codeMsg').textContent='Paste a save code here. This replaces the progress on this device.'; $('codeBox').hidden=false; };
$('codeCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText($('codeText').value); toast('Code copied'); }catch(e){ $('codeText').select(); toast('Select the code and copy it'); } };
let restoreArmed=false;
$('codeApply').onclick=()=>{
  const data=Meta.decodeSave($('codeText').value); if(!data){ $('codeMsg').textContent="That code didn't look right. Check that you copied all of it."; return; }
  if(!restoreArmed){ restoreArmed=true; $('codeApply').textContent='Tap again to replace this device'; setTimeout(()=>{ restoreArmed=false; $('codeApply').textContent='Restore from this code'; },4000); return; }
  try{ lsSet(K_PROFILE,data.profile); if(data.life) lsSet(K_LIFE,data.life); if(data.settings) lsSet(K_SET,data.settings); if(data.day) lsSet(K_DAY,data.day); lsDel(K_BOARD); localStorage.setItem('deepcore-schema',String(data.schema||SCHEMA)); }catch(e){}
  noSave=true; A.track('save_restore'); location.reload();
};
// ---- feedback ----
let fbKind='Idea';
function openFeedback(){
  const chips=$('fbChips'); chips.innerHTML=''; ['Bug','Idea','Love it'].forEach(k=>{ const b=document.createElement('button'); b.type='button'; b.textContent=k; b.setAttribute('role','radio'); b.setAttribute('aria-checked',k===fbKind); b.onclick=()=>{ fbKind=k; chips.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===b)); }; chips.append(b); });
  $('fbText').value=''; $('fbSend').disabled=false;
  const msg=$('fbMsg'); msg.textContent=''; if(!A.isOn()){ msg.innerHTML='Sending needs "Share anonymous play data" switched on in Settings. You can also open an issue on <a href="https://github.com/Taylors-Bookshelf/deepcore-blocks/issues/new" target="_blank" rel="noopener" style="color:#ffcf5c">GitHub</a>.'; }
  $('feedback').hidden=false;
}
$('feedbackBtn').onclick=openFeedback; $('fbClose').onclick=()=>{ $('feedback').hidden=true; };
$('fbSend').onclick=()=>{ const text=$('fbText').value.trim(); if(text.length<3){ $('fbMsg').textContent='Please write a few words first.'; return; } if(!A.isOn()){ openFeedback(); return; }
  A.track('feedback',{kind:fbKind,message:text.slice(0,500),version:self.APP_VERSION,screen:curScreen,board:curScreen==='game'?boardLabel(level-1):'',day:dayState.day}); A.flush();
  $('fbSend').disabled=true; $('fbMsg').textContent='Thank you! Your note was sent.'; setTimeout(()=>{ $('feedback').hidden=true; },1400); };
// ---- add to home screen / install ----
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferredInstall=e; });
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function showInstallHintIfDue(){
  const box=$('installHint'); box.hidden=true; if(standalone()) return;
  let last=0; try{ last=+localStorage.getItem(K_INST)||0; }catch(e){} if(Date.now()-last<14*86400000) return;
  if(isIOS()){ $('installText').textContent='Add Deepcore to your Home Screen to play full-screen and keep your progress safe: tap the Share button, then "Add to Home Screen".'; $('installBtn').hidden=true; box.hidden=false; A.track('install_hint_shown',{kind:'ios'}); }
  else if(deferredInstall){ $('installText').textContent='Install Deepcore for full-screen play and offline use.'; $('installBtn').hidden=false; box.hidden=false; A.track('install_hint_shown',{kind:'prompt'}); }
}
$('installClose').onclick=()=>{ try{ localStorage.setItem(K_INST,String(Date.now())); }catch(e){} $('installHint').hidden=true; A.track('install_hint_dismissed'); };
$('installBtn').onclick=async()=>{ if(!deferredInstall) return; deferredInstall.prompt(); try{ await deferredInstall.userChoice; }catch(e){} deferredInstall=null; $('installHint').hidden=true; };
window.addEventListener('beforeinstallprompt',()=>{ if(curScreen==='home'&&!$('homeMain').hidden) showInstallHintIfDue(); });
// ---- share ----
async function doShare(){
  const text=Meta.shareText({day:dayState.day,run:dayState,zone:ZONES[curZone()].name,tool:TOOLS[tool()].name,total:runScore(),streak:Meta.streakNow(life,dayState.day),fragments,url:location.origin+location.pathname.replace(/index\.html$/,'')});
  A.track('share',{boards:dayState.done.length,total:runScore()});
  if(navigator.share){ try{ await navigator.share({text}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  try{ await navigator.clipboard.writeText(text); toast('Copied to your clipboard'); }catch(e){ window.prompt('Copy your result:',text); }
}
$('shareBtn').onclick=doShare;
// ---- profile: rank, stats, records and the discovery log ----
let profTab='Stats';
function logIcon(e){
  const cv=document.createElement('canvas'); cv.width=cv.height=T; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false;
  let src=null;
  if(e.kind==='mined') src=ITEM[e.id]||TEX[e.id]; else if(e.kind==='seen'||e.kind==='start') src=SPR[e.id]||TEX[e.id]||ITEM[e.id];   // tools live in ITEM (v2.9.1, B-11)
  else if(e.kind==='zones') src=ZONES[+e.id].core?ITEM.portal:TEX[+e.id===0?'grass':ZONES[+e.id].rock];
  else { const m={ore_10:ITEM.copper,ore_20:ITEM.gold,gem_5:ITEM.emerald,gem_10:ITEM.diamond,find_5:SPR.fossil,find_10:SPR.treasure}[e.id]; src=m||TEX.treasure; }   // one icon per boost (v2.9.1)
  if(src) x.drawImage(src,0,0); return cv;
}
const PROF_TABS={
  Stats(b){
    const pts=life.points, rk=Meta.rankFor(pts), st=Meta.streakNow(life,dayState.day), deep=Math.max(life.records.deepest||0,curZone());
    // v2.9.1 (I-53): the rank box is hidden until miner levels (F-29) give rank a meaning; Meta.rankFor stays for the share text
    void rk;
    const hero=infoEl('div',undefined,'heroTiles');
    [[pts.toLocaleString(),'Points'],[life.stars.toLocaleString(),'Stars'],[st,'Day streak']].forEach(([v,k])=>{ const d=infoEl('div',undefined,'stat'); d.append(infoEl('b',String(v)),infoEl('span',k)); hero.append(d); });
    b.append(hero,infoEl('h3','RECORDS'));
    const recs=infoEl('div',undefined,'recs'), icon=src=>{ const cv=document.createElement('canvas'); cv.width=cv.height=T; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false; if(src) x.drawImage(src,0,0); return cv; };
    [[ZONES[deep].core?ITEM.portal:TEX[ZONES[deep].rock==='dirt'?'grass':ZONES[deep].rock],'Deepest layer',ZONES[deep].name.replace('The ','')],[ITEM.gold,'Best board',life.records.bestBoard.toLocaleString()],
     [ITEM.coal,'Longest streak of clears',life.records.bestCombo],[ITEM.iron,'Most lines at once',life.records.bestLines],[ITEM.wood,'Boards cleared',life.cleared.toLocaleString()],
     [ITEM.prismore,'Core fragments',fragments]].forEach(([src,k,v])=>{ const r=infoEl('div',undefined,'recRow'); r.append(icon(src),infoEl('span',k),infoEl('b',String(v))); recs.append(r); });
    b.append(recs);
  },
  Log(b){
    const total=Meta.LOG.length, got=Meta.LOG.filter(e=>Meta.discovered(life,e)).length;
    b.append(infoEl('p',`${got} of ${total} discovered. Mine, craft and dig deeper to fill the log.`));
    let group=''; let wrap=null;
    Meta.LOG.forEach(e=>{ if(e.group!==group){ group=e.group; b.append(infoEl('h3',group.toUpperCase())); wrap=infoEl('div',undefined,'logGrid'); b.append(wrap); }
      const have=Meta.discovered(life,e), it=infoEl('div',undefined,'logItem'+(have?'':' no')); it.append(logIcon(e),infoEl('span',have?e.name:'???'));
      if(have&&e.kind==='mined') it.append(infoEl('small',`×${(life.mined[e.id]||0).toLocaleString()}`)); wrap.append(it); });
  },
};
function renderProfile(tab){
  profTab=tab; const tabs=$('profTabs'); tabs.innerHTML='';
  Object.keys(PROF_TABS).forEach(t=>{ const bt=document.createElement('button'); bt.type='button'; bt.textContent=t==='Log'?'Discovery log':t; bt.setAttribute('role','tab'); bt.setAttribute('aria-selected',t===tab); bt.onclick=()=>{ A.track('profile_tab',{tab:t}); renderProfile(t); }; tabs.append(bt); });
  const body=$('profBody'); body.innerHTML=''; body.scrollTop=0; PROF_TABS[tab](body);
}
$('profileBtn').onclick=()=>{ renderProfile('Stats'); $('profile').hidden=false; A.track('profile_open'); };
$('profClose').onclick=()=>{ $('profile').hidden=true; };
(function homeStrip(){ const x=$('homeStrip').getContext('2d'); x.imageSmoothingEnabled=false;
  ['grass','stone','coal@stone','iron@deep','diamond@deep'].forEach((k,i)=>x.drawImage(TEX[k],i*16,0)); })();
