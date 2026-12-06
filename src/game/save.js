// Saving and restoring the profile, the run (and a missed day's drop) and the board in progress; which buttons get used (analytics).
// ---------- saving: profile (stash, belt, potions), the run, the board in progress ----------
const K_PROFILE='deepcore-profile', K_DAY='deepcore-run', K_BOARD='deepcore-board';   // the run lives under deepcore-run (the old daily key was deepcore-day)
const lsGet=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } };
let noSave=false;   // set just before a reload that has rewritten the saved data (restore / reset), so the closing page cannot overwrite it
const lsSet=(k,v)=>{ if(noSave) return; try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
const lsDel=k=>{ try{ localStorage.removeItem(k); }catch(e){} };
function saveProfile(){ lsSet(K_PROFILE,{bank,belt:specials,fragments,luck,luckLive,prot,protLive,sight,grav}); saveLife(); }
function loadProfile(){ const p=lsGet(K_PROFILE); if(p){ bank=p.bank||{}; specials=Array.isArray(p.belt)?p.belt.slice():Array.isArray(p.specials)?p.specials.filter(m=>RECIPES.some(r=>r.m===m)).sort((x,y)=>(kindOf(x)==='equip'?0:1)-(kindOf(y)==='equip'?0:1)):[];
    // (above: before 2.4.0 the belt was a list, equipment first) v2.9.1 (B-10): this line was swallowed by that comment from 2.4.0 to 2.9.0
    fragments=Math.min(5,p.fragments||0); luck=p.luck||0; luckLive=!!p.luckLive; prot=p.prot||0; protLive=!!p.protLive; sight=p.sight||0; grav=p.grav||0;
    // lapis and quartz were retired: swap any held for copper so nothing is lost
    ['lapis','quartz'].forEach(k=>{ if(bank[k]){ bank.copper=(bank.copper||0)+bank[k]; } delete bank[k]; }); } }
function saveDay(){ lsSet(K_DAY,dayState); }
// the furthest board you can reach: the first one of the descent you have not cleared yet
const frontier=()=>{ for(let i=0;i<BOARD_COUNT;i++) if(!dayState.done.includes(i)) return i; return BOARD_COUNT; };
// Miss a whole Pacific day (no board cleared yesterday or today) and the cave settles: you drop back to the start of the layer
// you are in, or to its camp (the layer's first board, once cleared). Tools and stash are kept.
function settle(today){
  const f=frontier(); if(f>=BOARD_COUNT) return;
  const z=zoneOfIdx(f), camp=z>0&&dayState.done.includes(Z_START[z]), start=Z_START[z]+(camp?1:0);
  const lost=dayState.done.filter(i=>i>=start); if(!lost.length) return;
  dayState.done=dayState.done.filter(i=>i<start);
  dayState.notice={kind:'missed',zone:z,lost:lost.length,camp};
  A.track('run_setback',{zone:z,lost:lost.length,camp});
}
function checkDay(){
  const s=lsGet(K_DAY), today=todayKey();
  if(!s||!s.seed){ dayState=freshRun(today); saveDay(); { const m=modifierFor(today); if(m) life.twists[m.id]=true; } return; }
  dayState=Object.assign(freshRun(today),s);
  if(dayState.day!==today){
    if(dayState.lastClear && dayState.lastClear<Meta.prevDay(today)) settle(today);
    dayState.day=today; dayState.fails={}; dayState.attempts={};
    const b=lsGet(K_BOARD); if(b&&(b.seed!==dayState.seed||!unlocked(b.idx))) lsDel(K_BOARD);
    saveDay();
  }
  { const m=modifierFor(today); if(m) life.twists[m.id]=true; }   // v2.9.0: most days have no boost
}
function saveBoard(){ if(!pieces) return;
  const s={seed:dayState.seed,day:curDay||dayState.day,idx:level-1,reached,reachScore,clearBonus,decided,grid,pieces,nextPiece,nextPiece2,score,combo,streakDim,sinceClear,collected,hand,since,bigNext,moves,over,undo,dealt,dealtN,dodgeUsed,hintsUsed,acUsed,acQueue,diff:curDiff};
  if(midPlace&&undo) Object.assign(s,JSON.parse(JSON.stringify(undo)),{undo:null});   // never a half-played placement (B-20)
  lsSet(K_BOARD,s); saveProfile(); }
function clearBoardSave(){ lsDel(K_BOARD); }
// a saved board is only trusted if it has the right shape; anything else (an old format, a damaged save) is discarded
function validBoard(b){
  try{ return b && Array.isArray(b.grid) && b.grid.length===N && b.grid.every(r=>Array.isArray(r)&&r.length===N) && Array.isArray(b.pieces) && b.pieces.length===3
    && b.pieces.every(p=>!p||(Array.isArray(p.cells)&&Array.isArray(p.mats)&&p.cells.length===p.mats.length&&Number.isInteger(p.sid)&&SHAPES[p.sid])) && Number.isInteger(b.idx) && b.idx>=0 && b.idx<BOARD_COUNT && typeof b.score==='number'; }catch(e){ return false; }
}
function savedBoard(){ const b=lsGet(K_BOARD); if(b&&!validBoard(b)){ lsDel(K_BOARD); return null; } return (b && b.seed===dayState.seed && !b.over && b.moves>0) ? b : null; }
const okMat=m=>MATS[m]?m:(m==='cinnabar'?'ruby':m==='jackhammer'?'sledgehammer':'copper');   // blocks retired since the save was written
function restoreBoard(b){
  curDiff=b.diff||'casual'; curDay=b.day||dayState.day; level=b.idx+1; ({grid,pieces,score,combo,sinceClear,collected}=b); streakDim=!!b.streakDim; updateStreak(combo,false);
  grid=grid.map(row=>row.map(m=>m&&okMat(m))); pieces=pieces.map(p=>p&&{...p,mats:p.mats.map(okMat)});
  hand=b.hand||{}; reached=!!b.reached; reachScore=b.reachScore||0; clearBonus=b.clearBonus||0; decided=b.decided!==false; clearHint(); since=b.since||{}; bigNext=+b.bigNext||0; moves=b.moves||0; over=!!b.over; undo=b.undo||null; dealt=b.dealt||{}; dealtN=b.dealtN||0; dodgeUsed=!!b.dodgeUsed; hintsUsed=+b.hintsUsed||0; acUsed=+b.acUsed||0; acQueue=Array.isArray(b.acQueue)?b.acQueue.filter(Number.isInteger):[]; caveSettled=true; nextPiece=b.nextPiece?{...b.nextPiece,mats:b.nextPiece.mats.map(okMat)}:null; nextPiece2=b.nextPiece2?{...b.nextPiece2,mats:b.nextPiece2.mats.map(okMat)}:null; if(!nextPiece&&!over&&!reached) nextPiece=dealOne();   // a pre-2.3.0 save gets its next piece now
  // a board saved by 2.9.3 or earlier in the middle of a placement has a tray slot empty for good (B-20): the NEXT piece fills it
  if(!over&&!reached) pieces.forEach((p,j)=>{ if(!p&&nextPiece){ pieces[j]=nextPiece; nextPiece=dealOne(); } }); midPlace=false;
  shownCol={...collected}; shown=score; busy=false;
  $('over').hidden=true; buildScoreRow(); updateHUD(); updateStash(); renderBelt(); drawTray();
  updateLuckUI(); renderBelt(); if(reached&&!decided){ busy=true; setTimeout(()=>{ if(reached&&!decided&&curScreen==='game') showResult(); },500); }
  boardT0=lastAct=performance.now(); A.setBoard(boardLabel(b.idx)); A.track('board_resume',{idx:b.idx,label:boardLabel(b.idx),score,moves});
  if(over) showOver();
}
window.addEventListener('pagehide',()=>{ if(curScreen==='game') saveBoard(); saveProfile(); });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'){ if(curScreen==='game') saveBoard(); saveProfile(); } });

// ---------- UI interaction analytics: which buttons get used, and which get mashed ----------
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button'); if(!b) return;
  const id=b.id||(b.className&&String(b.className).split(' ')[0])||'button', label=(b.textContent||'').trim().slice(0,24);
  A.track('ui_click',{id,label}); A.attempt('ui',id,{label},1500);
},true);
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('button'); if(!b||!b.disabled) return;
  const id=b.id||(b.className&&String(b.className).split(' ')[0])||'button';
  A.track('ui_tap_disabled',{id,label:(b.textContent||'').trim().slice(0,24)}); A.attempt('disabled',id,{},4000);
},true);
