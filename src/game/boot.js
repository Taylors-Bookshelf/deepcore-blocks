// Boot: save migration, start-up, and the localhost-only test hooks.
// ---------- boot ----------
// Save format changes between versions. v2: granite zone added (boards renumbered) and cinnabar became ruby.
const SCHEMA=8;
function migrate(){
  let v=0; try{ v=+(localStorage.getItem('deepcore-schema')||0); }catch(e){}
  if(v>=SCHEMA) return;
  const p=lsGet(K_PROFILE);
  if(p&&p.crafted&&!p.specials){ const list=[]; Object.entries(p.crafted).forEach(([m,n])=>{ for(let k=0;k<(n||0);k++) list.push(m==='jackhammer'?'sledgehammer':m); }); p.specials=list.slice(0,3); delete p.crafted; lsSet(K_PROFILE,p); }
  if(p&&p.bank){ if(p.bank.cinnabar){ p.bank.ruby=(p.bank.ruby||0)+p.bank.cinnabar; } delete p.bank.cinnabar; lsSet(K_PROFILE,p); }
  // v4: the daily map became one long descent. Everyone starts a fresh run on the grass (lifetime profile, log and settings are kept).
  if(v<4){ lsDel('deepcore-day'); lsDel(K_DAY); lsDel(K_BOARD); if(p){ p.bank={}; p.specials=[]; lsSet(K_PROFILE,p); } }
  else { const b=lsGet(K_BOARD); if(b){ const fix=m=>m==='jackhammer'?'sledgehammer':m; b.grid=b.grid.map(r=>r.map(m=>m&&fix(m))); b.pieces=(b.pieces||[]).map(p=>p&&{...p,mats:p.mats.map(fix)}); b.undo=null; lsSet(K_BOARD,b); } }
  // v5 (2.1.0): every layer has 8 boards (was 4, 6, 6, 6, 6, 30, 3). The run keeps its depth: layers above the one you were in are
  // cleared, that layer keeps the same share of its boards, and stars and points move to the matching new board. Tools work again.
  if(v===4){ const d=lsGet(K_DAY); if(d&&Array.isArray(d.done)){
    const OLD=[4,6,6,6,6,30,3,1], OS=[]; let n=0; OLD.forEach((b,i)=>{ OS[i]=n; n+=b; });
    const zOf=i=>{ let z=0; while(z+1<OLD.length&&i>=OS[z+1]) z++; return z; };
    const conv=i=>{ const z=zOf(i), j=i-OS[z]; return Z_START[z]+(OLD[z]>1?Math.round(j*(ZONES[z].boards-1)/(OLD[z]-1)):0); };
    const had=new Set(d.done); let f=0; while(had.has(f)) f++;
    const fz=f>=n?OLD.length:zOf(f), share=fz<OLD.length?(f-OS[fz])/OLD[fz]:1, done=[];
    ZONES.forEach((z,i)=>{ const k=i<fz?z.boards:i===fz?Math.floor(share*z.boards):0; for(let j=0;j<k;j++) done.push(Z_START[i]+j); });
    const remap=o=>{ const out={}; Object.entries(o||{}).forEach(([k,v])=>{ const nk=conv(+k); out[nk]=Math.max(out[nk]||0,v); }); return out; };
    d.done=done; d.stars=remap(d.stars); d.scores=remap(d.scores); d.attempts=remap(d.attempts); d.fails={}; d.camp=0;
    d.campsMade=ZONES.map((z,i)=>i).filter(i=>i>0&&!ZONES[i].core&&done.includes(Z_START[i]));
    lsSet(K_DAY,d); } lsDel(K_BOARD); }
  // v6 (2.2.0, F-10): equipment and potion slots. Anyone holding a potion keeps potion-making: their run gets the brewing table.
  // Specials beyond the new slots go back to the stash as their ore (fitDock, at boot).
  if(v>=4&&v<6){ const p6=lsGet(K_PROFILE), d6=lsGet(K_DAY);
    if(p6&&d6&&(p6.specials||[]).some(m=>m==='rescue'||m==='luck')){ d6.wk={...(d6.wk||{}),table:1}; lsSet(K_DAY,d6); } }
  // v7 (2.4.0, F-13/F-14): one shared belt replaces the equipment and potion slots (the profile's list becomes belt slots at boot, in
  // fitDock); a run that had built a second equipment or potion slot gets belt slot 2. Boards in progress are endless now: their
  // old piece count and ore budget are dropped, the board carries on.
  if(v>=4&&v<7){ const d7=lsGet(K_DAY); if(d7&&d7.wk&&(d7.wk.equip2||d7.wk.potion2)){ d7.wk.belt2=1; delete d7.wk.equip2; delete d7.wk.potion2; lsSet(K_DAY,d7); } }
  // v8 (3.0.0, F-23): mining equipment needs the Workbench. A run already past the Forest, or carrying equipment, gets one built, so nobody
  // loses what they could already make.
  if(v>=4&&v<8){ const d8=lsGet(K_DAY), p8=lsGet(K_PROFILE)||{}; const equip=(p8.belt||[]).some(m=>m==='drill'||m==='blast'||m==='sledgehammer');
    if(d8&&((d8.tool||0)>=1||equip)){ d8.wk={...(d8.wk||{}),bench:1}; lsSet(K_DAY,d8); } }
  try{ localStorage.removeItem('deepcore-mode'); localStorage.setItem('deepcore-schema',String(SCHEMA)); }catch(e){}
}
function start(){
  window.__dcReady=true; if(window.DeepcoreNative) DeepcoreNative.gameReady();
  migrate(); loadSettings(); loadLife(); applyDisplaySettings(); setSoundUI(); loadProfile(); checkDay(); fitDock(); buildStash(); renderBelt(); updateLuckUI();
  grid=emptyGrid(); pieces=null; showHome();
  layout(); drawTray(); ensureLoop();
  if(document.fonts&&document.fonts.load) Promise.all(['20px "Jersey 10"','600 16px "Chakra Petch"'].map(f=>document.fonts.load(f))).catch(()=>{});
}
// Test hooks exist only when the page is served from this machine with ?debug; they are never exposed on a published site.
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname) && /[?&]debug\b/.test(location.search)) window.__deepcore={TEX,MATS,ITEM,test:{
  place:(i,r,c)=>place(i,r,c), state:()=>({reached,reachScore,clearBonus,decided,hintInfo,combo,streakDim,sinceClear,grid,pieces,score,busy,over,bank,hand,luck,luckLive,specials,crafted:Object.fromEntries(RECIPES.map(r=>[r.m,dockCount(r.m)])),moves,dodgeUsed,dealt,screen:curScreen,level,dayState}),
  fits:(p,r,c)=>fitsAt(p,r,c), setCell:(r,c,m)=>{grid[r][c]=m;}, setPieces:(ps)=>{pieces=ps; drawTray();},
  give:(b)=>{Object.assign(bank,b); updateStash();}, def:()=>levelDef(level), start:(i)=>{show('game'); startBoard(i);},
  sndKeys:()=>Object.keys(SND), snd:(k,a=3)=>{ SND[k](a); return true; }, blip:(...a)=>blip(...a), saveBoardNow:()=>saveBoard(),
  setScore:(v)=>{score=v;}, bar:()=>{ shown=score; updateBar(); }, deals:()=>({dealt:dealtN,moves,next:nextPiece,grace:levelDef(level).grace,wild:wildOf(moves,levelDef(level).grace,levelDef(level).ramp),diff:levelDef(level).diff}), dodge:()=>luckyDodge(), canDodge:()=>canDodge(), setMoves:(n)=>{ moves=n; updateBar(); }, pl:()=>({...plStats(),shapes:dayState.shapes||{},life:life.shapes||{}}), cart:()=>{ $('cartBar').onclick(); }, leave:()=>{ if(starsNow()>=1&&!reached) reachTarget(); }, openCraft:(f)=>openCraft(f), beltTap:(i)=>beltTap(i), belt:()=>specials.slice(), zonePop:(z)=>openZonePop(z,document.querySelectorAll('.zchip')[z]||document.body), setNext:(p)=>{ nextPiece=p; drawTray(); }, tickPotions:(n=1)=>{ for(let k=0;k<n;k++) tickPotions(); }, setCollected:(o)=>{collected=o;}, collected:()=>collected, tickDay:()=>refreshIfNewDay(), fx:()=>({fxList:fxList.length,fxParts:fxParts.length,particles:particles.length}), setDayRaw:(d)=>{ dayState.day=d; saveDay(); }, musicOn:()=>!!(music&&music.isOn()), life:()=>life, settings:()=>settings, tut:()=>tut, fillHome:()=>fillHome(), showHome:()=>showHome(), resetText:()=>Meta.resetText(), share:()=>doShare(), reach:()=>reachTarget(), hint:()=>useHint(), mod:()=>modifierFor(dayState.day), tcost:(t)=>tcost(t), addSpecial:(m)=>{ const i=specials.findIndex((v,k)=>!v&&k<beltCap()); if(i>=0) specials[i]=m; else specials[beltCap()-1]=m; renderBelt(); }, tilt:()=>mercyTilt(), previewDay:(d)=>{ dayState.day=d; buildMap(); }, setTool:(t)=>{ dayState.tool=t; saveDay(); }, run:()=>dayState, forge:(t)=>forgeTool(t), forgeMoment:(t)=>forgeMoment(t), settle:()=>{ settle(dayState.day); saveDay(); }, setRun:(o)=>{ Object.assign(dayState,o); saveDay(); }, frontier:()=>frontier(), openCore:()=>openCore(), placePortal:()=>placePortal(), fragments:(n)=>{ if(n!==undefined){ fragments=n; saveProfile(); } return fragments; }, markDone:(a)=>{ dayState.done=a.slice(); saveDay(); }, openMap:()=>showMap({}), buildMap:()=>buildMap(), mapInfo:()=>({maxY:mapState().maxY,map:MAP}), newDay:(d)=>{ const s0=lsGet(K_DAY); if(s0){ s0.day=d; lsSet(K_DAY,s0); } checkDay(); }, history:()=>({}), setBank:(b)=>{ bank=b; updateStash(); }, craftTool:(t)=>forgeTool(t),    allClearBonus, gameOver:()=>gameOver(), giveHand:(h)=>{Object.assign(hand,h); updateStash();}, drink:(m)=>drinkPotion(m||'luck'), workshop:(id)=>{ if(id){ const w=WORKSHOP[id]; if(w&&!wk()[id]){ wk()[id]=1; saveDay(); renderBelt(); } } return {...wk()}; }, build:(id)=>buildWorkshop(id), fitDock:()=>fitDock(), potions:()=>({luck,luckLive,prot,protLive}), deal:()=>dealSet(), complete:()=>{ if(!reached){ reached=true; reachScore=score; decided=false; } if(starsNow()<1) score=Math.max(score,starAt()[0]); bankBoard(); }, result:()=>showResult(), retry:()=>retryBoard(), audioState:()=>ac?ac.state:'none',
}};
// ---- the iOS and Android apps (src/native.js): save and go quiet in the background, wake up on return, Android's back button ----
if(window.DeepcoreNative&&DeepcoreNative.isNative){
  DeepcoreNative.onPause(()=>{ if(curScreen==='game') saveBoard(); saveProfile(); if(ac) ac.suspend().catch(()=>{}); });
  DeepcoreNative.onResume(()=>{ wakeAudio(); onResume(); });
  // back closes the top dialog or panel first, pauses a board, and goes from the map or Settings to home; on home it closes the app
  DeepcoreNative.onBack(()=>{ const open=id=>{ const e=$(id); return !!e&&!e.hidden; };
    if(open('askScrim')){ $('askNo').click(); return true; }
    if(open('coach')||open('forgeMoment')||open('core')||open('credits')) return true;
    for(const id of ['info','nodeCard','profile','feedback','soundPop']) if(open(id)){ $(id).hidden=true; return true; }
    if(open('zonePop')){ closeZonePop(); return true; }
    if(open('craftPanel')){ $('craftClose').click(); return true; }
    if(open('sheetScrim')){ if(sheetMode==='pause') closeSheet(); return true; }
    if(curScreen==='game'){ if(!busy) openPause(); return true; }
    if(curScreen==='map'||(curScreen==='home'&&$('homeMain').hidden)){ showHome(); return true; }
    return false; });
}
start();
