// Game flow on a board: start, place, clear, score, stars, the pause card and yes/no dialog, results, cave-in, Lucky Dodge, the Sledgehammer shuffle.
// ---------- game flow ----------
const sleep=ms=>new Promise(res=>setTimeout(res,ms));
// the long celebrations (blast, specials, all-clear) can be skipped with a tap: waiting stops and their overlays end at once
let skipFlag=false, skipWaiters=[];
function skippable(ms){ return new Promise(res=>{ let to; const done=()=>{ clearTimeout(to); skipWaiters=skipWaiters.filter(w=>w!==done); res(); }; to=setTimeout(done,skipFlag?0:ms); skipWaiters.push(done); }); }
function requestSkip(){ if(!busy||curScreen!=='game'||skipFlag||!$('sheetScrim').hidden||!$('info').hidden) return; if(!$('skipHint').hidden){ skipFlag=true; $('skipHint').hidden=true; A.track('animation_skipped'); skipWaiters.slice().forEach(w=>w()); } }
document.addEventListener('pointerdown',requestSkip,true);
const showSkip=()=>{ if(!skipFlag) $('skipHint').hidden=false; };
function startBoard(idx){
  tut.active=!life.tutorialDone&&idx===0; tut.stage=0; tut.placed=0; $('tutor').hidden=true;
  reached=false; reachScore=0; clearBonus=0; decided=true; clearHint(); closeSheet();   // replays give ore again: the stash is kept for the whole descent
  life.zones[boardDef(idx).zone]=true;
  const att=dayState.attempts=dayState.attempts||{}; att[idx]=(att[idx]||0)+1; saveDay();
  curDiff=settings.diff||'casual'; curDay=dayState.day; undo=null; hand={}; dealt={}; meterLit=0; dealtN=0; nextPiece=null; nextPiece2=null; acUsed=0; acQueue=[]; dodgeUsed=false; hintsUsed=0; caveSettled=true; level=idx+1; score=0; shown=0; collected={}; shownCol={}; since={}; bigNext=0; grid=emptyGrid(); pieces=null; combo=0; streakDim=false; sinceClear=0; updateStreak(0); over=false; moves=0; busy=false;
  prefill();
  updateStash(); $('over').hidden=true; buildScoreRow(); updateHUD(); dealSet(); drawTray(); showBanner(); saveBoard();
  if(tut.active) setTimeout(()=>{ if(tut.active&&curScreen==='game') tutorStart(); },2300);
  boardT0=lastAct=performance.now(); A.setBoard(boardLabel(idx));
  const d=levelDef(level); A.track('board_start',{idx,label:boardLabel(idx),zone:d.zoneName,tier:tierOf(d.d),target:d.target,mod:(modifierFor(dayState.day)||{}).id||null,   /* v2.9.1 hotfix: most days have no boost since 2.9.0 */attempt:att[idx],starter_blocks:d.pre});
}

function linesNow(){ const rows=[],cols=[]; for(let i=0;i<N;i++){ if(grid[i].every(Boolean)) rows.push(i); if(grid.every(row=>row[i])) cols.push(i);} return {rows,cols}; }
function previewLines(p,r0,c0){
  const o=grid.map(r=>r.map(Boolean)); p.cells.forEach(([r,c])=>o[r0+r][c0+c]=true); const hl=new Set();
  for(let i=0;i<N;i++){ if(o[i].every(Boolean)) for(let j=0;j<N;j++) hl.add(i*N+j); if(o.every(row=>row[i])) for(let j=0;j<N;j++) hl.add(j*N+i); }
  return hl;
}
// mining one block: debris, resource credit, and (for ore/gems) the item flying to the resource strip
function mineCtx(){ return {instant:[], stash:[], flyers:0, gems:0, msgs:[]}; }
function credit(ctx,res,amt,showNow){
  collected[res]=(collected[res]||0)+amt;
  if(showNow){ shownCol[res]=(shownCol[res]||0)+amt; if(!ctx.instant.includes(res)) ctx.instant.push(res); }
}
function mineCell(r,c,ctx){
  const m=grid[r][c]; if(!m) return; const M=MATS[m]; { const lm=m==='grass'?'dirt':m; life.mined[lm]=(life.mined[lm]||0)+1; }
  burst(r,c,m,7); flashes.push({r,c,life:1});
  dayState.mined[m]=(dayState.mined[m]||0)+1;   // mining gives no points (v2.0.4): points come from play
  if(M.drop&&!ctx.noLoot){
    const item=(M.kind==='ore'||M.kind==='gem'||M.drop==='wood'), res=M.drop;
    credit(ctx,res,1,true);
    if(item){
      hand[res]=(hand[res]||0)+1;
      if(M.kind!=='base'&&!tut.active) tipOnce('haul',()=>toast('Ore and gems go to your haul (the green +numbers). Finish the board to keep them: they forge your next tools.',5200));
      if(ctx.flyers<16){ const [x,y]=cellScreen(r,c);
        flyItem(ITEM[res==='wood'?'wood':m],res,x,y,ctx.flyers*35,FX[m][1]||'#fff',()=>{ updateStash([res]); blip(880+Math.random()*300,.05,'sine',.035); });
        ctx.flyers++; }
      else ctx.stash.push(res);
    }
    if(M.kind==='gem'&&!ORES[res]){ ctx.gems++; ctx.msgs.push(`${DROPS[res][0]}!`); }
  }
  grid[r][c]=null;
}
function flushCtx(ctx){ updateStash(ctx.stash);
  if(ctx.gems) SND.gem(); }
// a non-blast special caught in a clear: work out its reward now, celebrate after
function specialHit(m,r,c,ctx){
  life.seen[m]=true;
  const M=MATS[m], sp={m,r,c,title:M.name,sub:'',pts:0};
  if(m==='treasure'||m==='fossil'){ const h=specialHaul(m,levelDef(level).zone); credit(ctx,h.k,h.n); hand[h.k]=(hand[h.k]||0)+h.n;
    sp.res=h.k; sp.n=h.n; sp.pts=0; sp.sub=`+${h.n} ${DROPS[h.k][0]}`; }   // random specials: resources, no points
  if(m==='sledgehammer'){ sp.pts=0; sp.sub='Board shaken up'; }
  score+=sp.pts; burst(r,c,m,18); grid[r][c]=null;
  return sp;
}
// blast charge: fuse flare on the board, then it bursts and breaks the 8 blocks around it
let fuse=null;
async function detonate(r,c,hit){
  fuse={r,c,t0:performance.now()}; blip(1400,.05,'square',.04); blip(1600,.05,'square',.04,.12); blip(1900,.05,'square',.05,.24);
  await skippable(REDUCE?120:420);
  fuse=null;
  const [sx,sy]=cellScreen(r,c), look=SPECIAL_LOOK.blast;
  ring(sx,sy,'#fff6b8',cell*1.6,300); ring(sx,sy,'#ffd23f',cell*2.6,480); ring(sx,sy,'#ff6a1f',cell*3.6,650);
  spawnFxParts('ember',sx,sy,55,look.cols); shake(true);
  SND.blastBoom();
  boardFlash={r,c,t0:performance.now()};
  grid[r][c]=null; burst(r,c,'blast',24);
  const ctx=mineCtx(), chain=[];   // v2.4.0: what the blast breaks is mined into the haul (it used to be lost)
  for(let a=r-1;a<=r+1;a++)for(let b=c-1;b<=c+1;b++){
    if(a<0||b<0||a>=N||b>=N||!grid[a][b]) continue;
    const m=grid[a][b];
    if(m==='blast'){ chain.push([a,b]); continue; }
    if(MATS[m].kind==='special'){ hit.push(specialHit(m,a,b,ctx)); continue; }
    mineCell(a,b,ctx);
  }
  flushCtx(ctx);
  let count=1;
  for(const [a,b] of chain){ await skippable(160); count+=await detonate(a,b,hit); }
  return count;
}
// All Clear: a flat bonus on top of the clear's own points (SCORE.allClear)
const allClearBonus=()=>DeepcoreData.allClearBonus(levelDef(level).starAt);   // 3.0.0 (I-57): 5% of the board's 3-star line
let boardFlash=null;
// how special was that placement? counts the spots that keep the rest of the tray playable
function rateMove(i,r0,c0){
  const p=pieces[i], s=SHAPES[p.sid]; if(!s) return null;
  const [lo,hi]=occBits(grid), base=countHoles(lo,hi);
  const rest=pieces.filter((q,j)=>q&&j!==i).concat(nextPiece?[nextPiece]:[]).map(q=>SHAPES[q.sid]).filter(Boolean);   // the next piece drops in after this placement
  const fits=s.pl.filter(q=>!(lo&q.lo)&&!(hi&q.hi));
  if(fits.length<4) return null;
  let good=[];
  if(rest.length){ for(const q of fits){ const nb=applyMove(lo,hi,q.lo,q.hi); if(countHoles(nb[0],nb[1])>base) continue; if(solveCount(nb[0],nb[1],rest,1,3000,true,false).count) good.push(q); } }
  else { let maxL=0; const ls=fits.map(q=>{ const nb=applyMove(lo,hi,q.lo,q.hi); const l=countHoles(nb[0],nb[1])>base?-1:nb[2]; if(l>maxL) maxL=l; return l; });
    if(maxL<1) return null; good=fits.filter((q,k)=>ls[k]===maxL); }
  const chosen=fits.find(q=>q.r0===r0&&q.c0===c0);
  if(!chosen||!good.includes(chosen)||good.length>3) return null;
  return good.length===1 ? {word:'Perfect!',col:'#ffe36a'} : {word:'Great fit!',col:'#9fe8ff'};   // praise only: no points since v2.0.4
}
// points and bonuses that rise from a clear: crisp text on a dark plate, so it reads on any block colour
function floatText(x,y,text,col){
  const t0=performance.now(), D=1000;
  fxList.push({draw(ctx,now){ const t=(now-t0)/D; if(t>=1) return false;
    const pop=1+.25*Math.max(0,1-t/.12), fs=Math.round(cell*.62*pop);
    ctx.save(); ctx.globalAlpha=t>.75?(1-t)/.25:1; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font=`400 ${fs}px ${FONT_D}`;
    const yy=y-cell*.8*easeOut(t), w=ctx.measureText(text).width+fs*.7, h=fs*1.15;
    ctx.fillStyle='rgba(18,19,23,.86)'; const rx=x-w/2, ry=yy-h/2, rr=h*.3;
    ctx.beginPath(); ctx.moveTo(rx+rr,ry); ctx.arcTo(rx+w,ry,rx+w,ry+h,rr); ctx.arcTo(rx+w,ry+h,rx,ry+h,rr); ctx.arcTo(rx,ry+h,rx,ry,rr); ctx.arcTo(rx,ry,rx+w,ry,rr); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=col; ctx.globalAlpha*=.55; ctx.lineWidth=1.5; ctx.stroke(); ctx.globalAlpha=t>.75?(1-t)/.25:1;
    ctx.fillStyle='#000'; ctx.fillText(text,x,yy+2); ctx.fillStyle=col; ctx.fillText(text,x,yy); ctx.restore(); return true; }});
}
// placement stats (F-14): this run's placements by board (every attempt), by layer and in all; by shape (each rotation) placed and
// line-clearing, for this run and for the lifetime profile. Not shown yet apart from the counts on the board, the pause card and the map.
function countPlacement(sid,cleared){
  const pl=plStats(), idx=level-1, z=zoneOfIdx(idx); pl.t++; pl.z[z]=(pl.z[z]||0)+1; pl.b[idx]=(pl.b[idx]||0)+1;
  for(const o of [dayState.shapes||(dayState.shapes={}), life.shapes||(life.shapes={})]){ const r=o[sid]||(o[sid]=[0,0]); r[0]++; if(cleared) r[1]++; }
  saveDay();
}
let undo=null;
// v2.9.4 (B-20): while a placement is still playing out (a clear, a Blast, an All Clear), the tray slot is empty and the points and the
// refill are not in yet. A save in that time (the phone switching away) writes the board as it was before the placement instead.
let midPlace=false;
async function place(i,r0,c0){
  skipFlag=false; $('skipHint').hidden=true;
  const p=pieces[i];
  const rating=rateMove(i,r0,c0);
  undo=JSON.parse(JSON.stringify({grid,pieces,nextPiece,nextPiece2,score,combo,streakDim,sinceClear,collected,hand,since,bigNext,moves,dealt,dealtN})); midPlace=true;
  p.cells.forEach(([r,c],k)=>grid[r0+r][c0+c]=p.mats[k]);
  score+=SCORE.block*p.cells.length; pieces[i]=null; SND.place(); moves++;
  if(rating){ const B=boardC.getBoundingClientRect(); floatText(B.left+(c0+p.w/2)*cell,B.top+(r0+p.h/2)*cell,rating.word,rating.col); SND.praise(); }
  const {rows,cols}=linesNow(), n=rows.length+cols.length;
  countPlacement(p.sid,n>0);
  if(combo>life.records.bestCombo) life.records.bestCombo=combo; if(n>life.records.bestLines) life.records.bestLines=n;
  { const now=performance.now(); let filled=0; grid.forEach(row=>row.forEach(v=>{ if(v) filled++; }));
    A.track('piece_place',{sid:p.sid,cells:p.cells.length,r:r0,c:c0,slot:i,lines:n,combo,rating:rating?rating.word:null,
      has_special:p.mats.some(m=>MATS[m].kind==='special'),think_ms:Math.round(now-lastAct),moves,filled,score_after:score});
    lastAct=now; }
  if(n){
    busy=true;
    ({st:combo,dim:streakDim}=stepStreak(combo,streakDim,n)); sinceClear=0;
    const kill=new Set(); rows.forEach(r=>{for(let c=0;c<N;c++)kill.add(r*N+c)}); cols.forEach(c=>{for(let r=0;r<N;r++)kill.add(r*N+c)});
    const ctx=mineCtx(), blasts=[], hit=[]; const clearStart=score;
    kill.forEach(k=>{ const r=Math.floor(k/N), c=k%N, m=grid[r][c]; if(!m) return;
      if(m==='blast'){ blasts.push([r,c]); return; }
      if(MATS[m].kind==='special'){ hit.push(specialHit(m,r,c,ctx)); return; }
      mineCell(r,c,ctx); });
    // combo = clearing placements in a row, this one included (the streak); placePoints adds lines, the multi-line combo and the streak
    const pp=placePoints(0,n,combo,false); score+=pp.total;
    flushCtx(ctx);
    if(n<2){ const B=boardC.getBoundingClientRect(); const cr=rows.length?rows.reduce((a,b)=>a+b,0)/rows.length:3.5, cc=cols.length?cols.reduce((a,b)=>a+b,0)/cols.length:3.5;   // combos show their points on the banner
      floatText(B.left+(cc+.5)*cell,B.top+(cr+.5)*cell,`+${score-clearStart}${combo>1?'  streak '+combo:''}`,'#fff3c4'); }
    const msgs=ctx.msgs.slice();
    if(!hit.length && !blasts.length) msgs.slice(0,3).forEach(showCombo);
    const emptied=grid.every(row=>row.every(v=>!v));   // an All Clear has its own, bigger moment
    // v2.9.0: one sound per placement, so the soundscape never piles up: All Clear > Double/Triple/Quad > streak milestone > the line clear
    if(!emptied&&n<2&&!STREAK_CALL[combo]) [392,494,587,784].slice(0,Math.min(4,1+n)).forEach((f,j)=>blip(f*(1+Math.min(combo,8)*.06),.12,'triangle',.06,j*.06));   // the line clear (kept as it was): the pitch climbs with the streak
    if(n>1&&!emptied) playCombo(n,rows,cols,score-clearStart); else shake(n>1);
    updateStreak(combo,true,emptied||n>1);
    if(blasts.length){
      life.seen.blast=true; let count=0; for(const [r,c] of blasts) if(grid[r][c]==='blast') count+=await detonate(r,c,hit);
      A.track('special_triggered',{m:'blast',count});
      await skippable(REDUCE?100:350);
      showSkip(); await skippable(playSplash(count>1?`Blast Charge ×${count}`:'Blast Charge','Mined the blocks around it','blast'));
    }
    for(const sp of hit){
      A.track('special_triggered',{m:sp.m,pts:sp.pts,res:sp.res||null,n:sp.n||0});
      showSkip(); await skippable(playSpecial(sp));
      if(sp.m==='sledgehammer'){ doShake(); await skippable(REDUCE?400:900); }
    }
    if(grid.every(row=>row.every(v=>!v))){
      const ac=allClearBonus(); score+=ac; bigNext=3; A.track('all_clear',{bonus:ac,score_after:score,target:levelDef(level).target});
      showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300);
    }
  } else {   // v2.8.0: a placement that clears nothing dims a streak of 2+ once (the grace); a second one in a row ends it
    sinceClear++; const had=combo; ({st:combo,dim:streakDim}=stepStreak(combo,streakDim,0));
    if(had>=2&&!combo) SND.lost(); else if(streakDim) SND.dim(); updateStreak(combo,false); }
  if(grav>0&&Math.random()<GRAVITY_CHANCE) await gravityCollapse(p,r0,c0);
  busy=false; midPlace=false; $('skipHint').hidden=true; skipFlag=false;
  // the rolling tray: the emptied slot takes the next piece and a new next piece is dealt; the third star ends the board (F-14)
  // with a Potion of Sight the piece after next was dealt already; it moves up, and a new one is dealt behind it while Sight lasts
  pieces[i]=nextPiece; if(nextPiece2){ nextPiece=nextPiece2; nextPiece2=null; } else nextPiece=dealOne(); dealAhead(); if(pieces[i]) dropIn(i);
  if(starAt().length&&starsNow()>=3){ tickPotions(); drawTray(); updateHUD(); tutorAfterPlace(n); reachTarget(); return; }
  updateHUD(); drawTray(); clearHint(); updateHintBtn(); tutorAfterPlace(n);
  if(pieces.every(q=>!q||!canPlaceAnywhere(q))){ gameOver(); saveBoard(); saveProfile(); return; }   // a protected cave-in is undone before the potion ticks
  tickPotions(); saveBoard(); saveProfile();
}
// Potion of Gravity (3.0.0, F-24): the piece just placed and every block touching it (by an edge) are mined at once. No points, as for
// every special (topic 5); what it mines goes into the haul, Fossils and Treasure pay out, a Blast Charge goes off.
async function gravityCollapse(p,r0,c0){
  const hit=new Set(); p.cells.forEach(([r,c])=>{ const R=r0+r, C=c0+c;
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const y=R+a, x=C+b; if(y>=0&&x>=0&&y<N&&x<N&&grid[y][x]) hit.add(y*N+x); }); });
  if(!hit.size) return;
  busy=true; const ctx=mineCtx(), sp=[], blasts=[];
  hit.forEach(k=>{ const r=Math.floor(k/N), c=k%N, m=grid[r][c]; if(m==='blast'){ blasts.push([r,c]); return; }
    if(MATS[m].kind==='special'){ sp.push(specialHit(m,r,c,ctx)); return; } mineCell(r,c,ctx); });
  flushCtx(ctx); SND.drill(); shake(false); showCombo('Gravity!'); A.track('gravity_collapse',{idx:level-1,cells:hit.size});
  for(const [r,c] of blasts) if(grid[r][c]==='blast') await detonate(r,c,sp);
  for(const s of sp){ showSkip(); await skippable(playSpecial(s)); }
  await skippable(REDUCE?150:450);
  if(grid.every(row=>row.every(v=>!v))){ const ac=allClearBonus(); score+=ac; bigNext=3; showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300); }
}
// Placing every piece of the board's last deal ends it (v2.0.4). Its stars come from its points against the layer's star lines.
// The results sheet offers CONTINUE (bank the haul, the points and the stars) or RETRY, a clean restart: this run's ore, points
// and stars are discarded. Below the 1-star line the board is not cleared: retry it, or leave for the map without the haul.
function reachTarget(){
  if(tut.active) tutorFinish(false);
  const dd=levelDef(level), stars=starsNow(); reached=true; reachScore=score; decided=false; busy=true; clearHint();
  A.track('board_target',{idx:level-1,label:boardLabel(level-1),stars,yield:yieldNow(),star_at:starAt(),score,target:dd.target,moves,duration_ms:Math.round(performance.now()-boardT0),attempt:(dayState.attempts||{})[level-1]||1});
  saveBoard();
  // v2.6.1: one celebration: the words, the jingle and the blocks breaking happen here, once; CONTINUE then goes straight to the map
  if(stars){ showCombo('Cave mined!'); SND.mined();
    for(let r=0;r<N;r++)for(let c=0;c<N;c++) if(grid[r][c]){ burst(r,c,grid[r][c],4); grid[r][c]=null; } shake(); }
  else { showCombo('Not enough points'); SND.noStar(); }
  const lv=level, still=()=>level===lv&&reached&&!decided&&curScreen==='game';   // the player may have left for another board in the meantime
  setTimeout(()=>{ if(still()) showResult(); },REDUCE?250:700);
}
function showResult(){
  const sh=$('sheet'); sh.innerHTML=''; sheetMode='result'; busy=true;
  const el=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!==undefined) e.textContent=txt; return e; };
  const at=starAt(), y=score, stars=starsFromScore(y,at);
  sh.append(el('div','shLabel',stars?'CAVE MINED':'NOT ENOUGH POINTS'),el('div','shTitle',stars?undefined:`${score.toLocaleString()} points`));
  if(stars){ const t=sh.lastChild; t.classList.add('shTitleStars'); t.setAttribute('aria-label',`${stars} of 3 stars`); t.append(el('span','on','★'.repeat(stars)),el('span','off','★'.repeat(3-stars))); }
  sh.append(el('div','shBody',stars
    ?`${score.toLocaleString()} points in ${moves} placements. Continue to keep your haul and stars, or retry for more stars: a retry starts over and this board's haul is not kept.`
    :`You placed every piece but scored too few points for a star, so the board is not cleared. Retry it: clear several lines at once and keep clearing on back-to-back moves. This run's haul is not kept.`));
  // v2.9.2 (B-12): the map keeps a board's best stars this run (also through a missed day's drop back to camp), so say so on a lower replay
  { const prev=(dayState.stars||{})[level-1]||0; if(stars&&prev>stars) sh.append(el('div','shKept',`You earned ${prev}★ on this board earlier in this run. The map keeps ${prev}★.`)); }
  const row=el('div','shStars'); at.forEach((x,k)=>{ const b=el('div','shStar'+(y>=x?' got':'')); b.style.animationDelay=(.15+.18*k)+'s'; b.append(el('b',undefined,'★'.repeat(k+1)),el('span',undefined,`${x.toLocaleString()} pts`)); row.append(b); }); sh.append(row);
  const got=sortedEntries(hand).filter(([,v])=>v>0);
  if(got.length){ const hr=el('div','shHaul'); hr.setAttribute('aria-label','Haul from this run'); got.forEach(([k,v])=>{ const c=el('span'); c.title=DROPS[k][0]; c.append(iconOf(ITEM[k]),document.createTextNode(` ${v}`)); hr.append(c); }); sh.append(hr); }
  const btns=el('div','shBtns'), retry=el('button',stars?'alt':'go','RETRY'), other=stars?el('button','go','CONTINUE'):el('button','alt','MAP');
  retry.id='resRetry'; other.id=stars?'resGo':'resMap'; retry.type=other.type='button';
  if(stars){ other.style.flex='1.4'; btns.append(retry,other); } else { retry.style.flex='1.4'; btns.append(other,retry); }
  sh.append(btns);
  retry.onclick=retryBoard; other.onclick=stars?()=>{ closeSheet(); bankBoard(); }:leaveBoard;
  $('sheetScrim').classList.add('center'); sh.classList.add('pop'); sh.classList.add('result');   // v2.6.1: a centred card, no grab handle: it needs a choice, so it can't be swiped away
  $('sheetScrim').hidden=false;
}
// ---- pause (v2.1.1): a centred card with the board, the layer's stars, the next star line and three icon buttons ----
const ICON={
  play:'<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  restart:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
  exit:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3.5h6.5v17H13"/><path d="M13 3.5 7.5 5v14l5.5 1.5z" fill="currentColor" fill-opacity=".18"/><path d="M10.5 12H2.5M5.5 9l-3 3 3 3"/></svg>'};
function openPause(){
  if(curScreen!=='game'||sheetMode||busy&&!over||!$('info').hidden||!$('askScrim').hidden) return;
  const sh=$('sheet'); sh.innerHTML=''; sheetMode='pause'; A.track('pause_open',{idx:level-1});
  const el=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!==undefined) e.textContent=txt; return e; };
  const dd=levelDef(level), z=zoneOfIdx(level-1), zs=zoneStars(z), at=dd.starAt, k=starsFromScore(score,at);
  sh.append(el('div','shLabel','PAUSED'),el('div','shTitle',dd.name));
  const info=el('div','pauseInfo');
  const line=(k,v)=>{ const p=el('div'); p.append(document.createTextNode(k+' '),el('b',undefined,v)); info.append(p); };
  if(!dd.core) line('Placements on this board:',moves.toLocaleString());
  if(at.length&&k<3) line('Next star at:',at[k].toLocaleString()+' points');
  if(zs.max) line(`Stars in ${dd.zoneName.replace(/^The /,'')}:`,`${zs.got} of ${zs.max}`);
  sh.append(info);
  // v2.7.0: a legend of what this board is made of (rock, ore, gems), with names
  { const seen=new Set(); Object.keys(dd.base||{}).forEach(k=>seen.add(k)); grid.forEach(row=>row.forEach(m=>{ if(m&&MATS[m]&&MATS[m].kind!=='special'&&MATS[m].kind!=='potion') seen.add(m); }));
    [...(dd.ores||[]),...Object.keys(dd.gems||{})].forEach(k=>seen.add(k));
    const leg=el('div','legend'); leg.append(el('div','legLabel','ON THIS BOARD'));
    const box=el('div','legItems'); [...seen].sort((a,b)=>(MATS[a].kind==='base'?0:1)-(MATS[b].kind==='base'?0:1)||stashOrder(MATS[a].drop||a,MATS[b].drop||b)).forEach(m=>{ const it=el('span','legIt'); it.title=blockWhat(m); it.append(iconOf(texOf(m)||TEX[m]),document.createTextNode(blockName(m))); box.append(it); });
    leg.append(box,el('div','legHint','Tap any block on the board to see what it is.')); sh.append(leg); }
  const btns=el('div','pauseBtns');
  const mk=(id,icon,label,cls)=>{ const w=el('div','pbWrap'), b=el('button','pbtn '+cls); b.id=id; b.type='button'; b.innerHTML=ICON[icon]; b.setAttribute('aria-label',label); w.append(b,el('span',undefined,label)); btns.append(w); return b; };
  const quit=mk('pauseQuit','exit','Map','alt'), rst=mk('pauseRestart','restart','Restart','alt'), res=mk('pauseResume','play','Resume','go');   // v2.4.0: Map, Restart, Resume from left to right
  sh.append(btns);
  res.onclick=closeSheet;
  rst.onclick=async()=>{ if(!await ask('Restart this board?','Your points on this board start again from zero.','Restart')) return;
    closeSheet(); A.track('board_restart',{idx:level-1,score,moves}); startBoard(level-1); };
  quit.onclick=async()=>{ if(!await ask('Exit to map?','Your board is saved. Tap it on the map to carry on.','Exit')) return; closeSheet(); showMap({}); };
  $('sheetScrim').classList.add('center'); sh.classList.add('pop');
  $('sheetScrim').hidden=false; res.focus();
}
// a small centred yes/no dialog above everything else; resolves true for yes
let askDone=null;
function ask(title,text,yes='Yes',no='Cancel'){
  if(askDone) askDone(false);
  $('askTitle').textContent=title; $('askText').textContent=text||''; $('askText').hidden=!text; $('askYes').textContent=yes; $('askNo').textContent=no||''; $('askNo').hidden=!no;
  $('askScrim').hidden=false; $('askYes').focus();
  return new Promise(res=>{ askDone=v=>{ askDone=null; $('askScrim').hidden=true; res(v); }; });
}
$('askYes').onclick=()=>askDone&&askDone(true);
$('askNo').onclick=()=>askDone&&askDone(false);
$('askScrim').addEventListener('click',e=>{ if(e.target===$('askScrim')&&askDone) askDone(false); });
$('pauseBtn').onclick=openPause;
// RETRY: a clean restart, nothing from this run is kept
function retryBoard(){ if(!reached||decided) return; decided=true; closeSheet(); A.track('board_retry',{idx:level-1,stars:starsNow(),score,yield:yieldNow()}); hand={}; startBoard(level-1); }
// 0 stars, back to the map: the board stays uncleared and the haul is dropped
function leaveBoard(){ if(!reached||decided) return; decided=true; closeSheet(); A.track('board_leave_unstarred',{idx:level-1,score,yield:yieldNow()}); hand={}; busy=false; reached=false; pieces=null; clearBoardSave(); showMap({}); }
function recordClear(stars,pts){
  const idx=level-1, today=dayState.day; dayState.stars=dayState.stars||{};
  if(!life.firstDay) life.firstDay=today; Meta.touchStreak(life,today);
  if(!dayState.done.includes(idx)){ dayState.done.push(idx); life.cleared++; }
  if(dayState.lastClear!==today){ dayState.lastClear=today; dayState.days=(dayState.days||0)+1; life.days++; }
  { const prev=dayState.stars[idx]||0; if(stars>prev){ life.stars+=stars-prev; dayState.stars[idx]=stars; } }   // stars already earned stay
  { const before=dayState.scores[idx]||0; if(pts>before){ life.points+=pts-before; dayState.scores[idx]=pts; } }   // the banked total (with the clear and star bonuses) counts toward the run
  { const b=dayState.boardBest=dayState.boardBest||{}; if(score>(b[idx]||0)) b[idx]=score; }   // v2.9.4 (B-24): the board's own points, the number its results card showed, for the map card
  life.records.deepest=Math.max(life.records.deepest||0,zoneOfIdx(idx)); life.records.bestBoard=Math.max(life.records.bestBoard,pts);
  // the first board of every layer below the Forest is its camp: a missed day never sends you back past it
  const z=zoneOfIdx(idx), j=jOfIdx(idx), camps=dayState.campsMade=dayState.campsMade||[]; if(j===0&&z>0&&!ZONES[z].core&&!camps.includes(z)){ camps.push(z); campReached=z; }
}
let campReached=0;
function bankHand(){ const haul={...hand}; Object.entries(hand).forEach(([k,v])=>{ bank[k]=(bank[k]||0)+v; }); hand={}; updateStash(Object.keys(haul)); return haul; }
let banking=false;
// CONTINUE: the board is cleared with its stars, and the haul joins the stash
function bankBoard(){
  const stars=starsNow(); if(banking||!reached||stars<1) return; banking=true; setTimeout(()=>{ banking=false; },2500);
  decided=true; busy=true; const idx=level-1, dd=levelDef(level);
  clearBonus=150+100*zoneOfIdx(idx); const sb=starBonus(stars,dd.target), pts=score+clearBonus+sb, haul=bankHand();
  recordClear(stars,pts);
  A.track('board_complete',{stars,star_bonus:sb,haul:Object.values(haul).reduce((a,b)=>a+b,0),yield:yieldNow(),idx,label:boardLabel(idx),score,target:dd.target,moves,duration_ms:Math.round(performance.now()-boardT0),attempt:(dayState.attempts||{})[idx]||1});
  saveDay(); saveProfile(); clearBoardSave();
  shownCol={...collected}; 
  setTimeout(()=>{ busy=false; pieces=null; const camp=campReached; campReached=0; showMap({justDone:idx, camp}); },REDUCE?100:300);
}
const completeBoard=bankBoard;
// a cave-in without a Potion of Protection: whatever you hauled on this attempt spills back out of the stash
function loseHand(){
  const entries=Object.entries(hand).filter(([,v])=>v>0); if(!entries.length) return 0;
  let total=0, topY=innerHeight;
  entries.forEach(([res,n])=>{ total+=n; const el=document.querySelector(`.si[data-k="${res}"] canvas`); if(!el) return; const R=el.getBoundingClientRect(); topY=Math.min(topY,R.top);
    const x0=R.left+R.width/2, y0=R.top+R.height/2;
    for(let q=0;q<Math.min(n,8);q++){ const t0=performance.now()+q*70, vx=(Math.random()-.5)*6; let x=x0,y=y0,vy=-(4+Math.random()*6);
      fxList.push({draw(ctx,now){ if(now<t0) return true; const age=(now-t0)/1000; if(age>1.2) return false; x+=vx; vy+=.55; y+=vy;
        ctx.save(); ctx.globalAlpha=Math.max(0,1-age/1.2); ctx.imageSmoothingEnabled=false; ctx.drawImage(ITEM[res],x-14,y-14,28,28); ctx.restore(); return true; }}); } });
  hand={}; updateStash(entries.map(e=>e[0]));
  floatText(innerWidth/2,topY-8,'Haul lost','#ff8a7a');   // v2.9.0: silent; the cave-in sound carries the moment
  return total;
}
// a cave-in (v2.5.0): a failure. No stars, no haul: retry the board to earn them. Once per board a Lucky Dodge (F-15) trades half the haul
// for undoing the last placement with fresh pieces, so the haul only spills once the player decides.
let dodgeUsed=false, caveSettled=true;
const haulCount=()=>Object.values(hand).reduce((a,b)=>a+(b||0),0);
const canDodge=()=>!dodgeUsed&&!!undo&&haulCount()>0;
function gameOver(){
  if(protLive&&!reached){ busy=true; setTimeout(()=>useRescue('potion'),450); return; }
  if(reached) return;   // the board already ended at its target
  { const f=dayState.fails=dayState.fails||{}; f[level-1]=(f[level-1]||0)+1; saveDay(); life.caveIns++; }
  const tg=levelDef(level).target||1, st=starsNow();
  A.track('board_fail',{hand:haulCount(),stars:st,idx:level-1,label:boardLabel(level-1),score,target:tg,pct:Math.round(100*score/tg),moves,duration_ms:Math.round(performance.now()-boardT0),can_dodge:canDodge(),attempt:(dayState.attempts||{})[level-1]||1});
  over=true; caveSettled=false; if(!canDodge()) settleCaveIn(); saveBoard(); setTimeout(()=>{ if(over) showOver(); },650);
}
// the haul spills for good (on the cave-in itself, or once the player passes up the Lucky Dodge)
function settleCaveIn(){ if(caveSettled) return 0; caveSettled=true; const lost=loseHand(); saveProfile(); return lost; }
function luckyDodge(){
  if(!over||!canDodge()) return; dodgeUsed=true; const before={...hand};
  A.track('lucky_dodge',{idx:level-1,score,moves,haul:haulCount()});
  useRescue('dodge');
  // half the board's haul (rounded in your favour where it's odd) is the price: undo restored the haul from before the last placement
  const pay={}; Object.keys(before).forEach(k=>{ const v=hand[k]||0, give=Math.floor(v/2); if(give){ hand[k]=v-give; pay[k]=give; } });
  updateStash(Object.keys(pay)); saveBoard(); saveProfile(); life.seen.dodge=true;
}
const RESCUE=()=>RECIPES.find(r=>r.m==='rescue');
// a cave-in while protected: free (the potion paid its points when drunk), and the protection carries on.
// Nothing saves you after a cave-in has happened (v2.2.0): the cave-in screen offers only Retry and Map.
function useRescue(mode){
  A.track('rescue_used',{idx:level-1,score,moves,mode}); life.seen.rescue=true;
  if(undo){ ({grid,pieces,score,combo,sinceClear,collected,hand,since,bigNext,moves,dealt}=JSON.parse(JSON.stringify(undo))); streakDim=!!undo.streakDim; updateStreak(combo,false); nextPiece=undo.nextPiece||null; dealtN=undo.dealtN??dealtN; hand=hand||{}; shownCol={...collected}; }
  shown=score; undo=null; over=false; caveSettled=true; $('over').hidden=true; 
  dealSet();   // fresh pieces replace the tray and the next piece
  buildScoreRow(); updateHUD(); updateStash(); renderBelt(); drawTray();
  busy=true; const d=mode==='dodge'?playSaved('Lucky Dodge · half your haul for a second chance'):playSaved('Last move undone · fresh pieces'); setTimeout(()=>{ busy=false; },d);
  saveBoard(); saveProfile();
}
// the "saved you" moment: a shield snaps over the board, glows and fades, with a big SAVED!
function playSaved(sub){
  const B=boardC.getBoundingClientRect(), cx=B.left+B.width/2, cy=B.top+B.height/2, R=B.width*.62, t0=performance.now(), D=REDUCE?500:1500;
  fxList.push({draw(ctx,now){ const t=(now-t0)/D; if(t>=1) return false; if(t<0) return true;
    const pop=t<.18?easeOut(t/.18)*1.08:t<.3?1.08-.08*((t-.18)/.12):1, a=t<.7?1:1-(t-.7)/.3, r=R*pop;
    ctx.save(); ctx.globalAlpha=a; ctx.translate(cx,cy);
    const path=()=>{ ctx.beginPath(); ctx.moveTo(0,-r); ctx.quadraticCurveTo(r*.95,-r*.95,r*.9,-r*.25); ctx.quadraticCurveTo(r*.8,r*.55,0,r); ctx.quadraticCurveTo(-r*.8,r*.55,-r*.9,-r*.25); ctx.quadraticCurveTo(-r*.95,-r*.95,0,-r); ctx.closePath(); };
    path(); ctx.fillStyle='rgba(255,154,184,.16)'; ctx.fill();
    ctx.shadowColor='#ff9ab8'; ctx.shadowBlur=24+12*Math.sin(now/90); ctx.lineWidth=5; ctx.strokeStyle='#ffd0e0'; ctx.stroke();
    ctx.shadowBlur=0; ctx.lineWidth=2; ctx.strokeStyle='#ffffff'; ctx.globalAlpha=a*.7; ctx.stroke();
    const sweep=(now-t0)/700%1; ctx.save(); path(); ctx.clip(); const g=ctx.createLinearGradient(-r,-r+2*r*sweep-40,r,-r+2*r*sweep+40); g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,.35)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.fillRect(-r,-r,2*r,2*r); ctx.restore();
    ctx.restore(); return true; }});
  [[cx,cy-R*.9],[cx-R*.8,cy-R*.2],[cx+R*.8,cy-R*.2],[cx,cy+R*.9]].forEach(([x,y])=>spawnFxParts('spark',x,y,REDUCE?2:8,['#ffffff','#ff9ab8','#ffd0e0']));
  SND.saved();
  return Math.max(D,playSplash('Saved!',sub,'rescue'));
}
const TIPS=['Look at all three pieces before you place the first one.','A bright outline means that drop will clear a line.','Clear lines on back-to-back moves to build a combo.','A crafted Blast Charge or Sledgehammer can rescue a crowded board.'];
function caveInTip(){
  const [lo,hi]=occBits(grid); let filled=0; grid.forEach(r=>r.forEach(v=>{ if(v) filled++; }));
  const holes=countHoles(lo,hi), big=(pieces||[]).some(p=>p&&p.cells.length>=5);
  if(holes>=2) return 'Sealed single gaps ate your space. Try not to wall in lonely empty cells.';
  if(big&&filled>=36) return 'Long and wide pieces need open room. Keep one row or column free for them.';
  if(sinceClear>=4) return 'It had been several moves since your last clear. Build rows toward full so they clear before the board fills.';
  if(filled>=44) return 'The board was almost full. Clear lines earlier, even small ones, to keep room.';
  return TIPS[(moves+level)%TIPS.length];
}
function showOver(){
  const dd=levelDef(level), st=starsNow(), fails=(dayState.fails||{})[level-1]||0; $('finalScore').textContent=score.toLocaleString();
  $('overWhy').textContent=`The cave gave way after ${moves} placement${moves===1?'':'s'}.`;
  $('overBar').hidden=true;
  $('finalNote').textContent=st?`The board isn't cleared and your ${'★'.repeat(st)} and the ore you mined on it are lost: next time, haul out with the mine cart before it gets risky. Your stash and belt are safe.`:'The board isn\'t cleared and the ore you mined on it is lost. Your stash and belt are safe.';
  $('overTip').textContent=caveInTip()+(fails>=2?' The dealer will go easier on your next try.':'');
  if(dockCount('rescue')) $('overTip').textContent='You had a Potion of Protection on your belt. Tap it to drink it before you get stuck: it guards you for '+POTION_MOVES+' placements.';
  $('retry').textContent='Retry'; $('again').textContent='Return to map';
  const dg=$('dodge'), can=canDodge()&&!caveSettled; dg.hidden=!can; $('over').classList.toggle('dodging',can);
  if(can){ const h=haulCount(), give=Object.values(hand).reduce((a,v)=>a+Math.floor((v||0)/2),0); $('dodgeTxt').textContent=give?`Costs ${give} of your ${h} ore · undoes your last placement`:'Undoes your last placement'; }
  $('over').hidden=false; SND.caveIn();
}
$('dodge').onclick=()=>luckyDodge();
$('retry').onclick=()=>{ settleCaveIn(); A.attempt('retry_board',level-1,{score},120000); startBoard(level-1); };
$('again').onclick=()=>{ settleCaveIn(); clearBoardSave(); pieces=null; const camp=campReached; campReached=0; showMap(camp?{camp}:{}); };
// ---------- Hammer: shake the remaining blocks into a fresh, gap-free arrangement ----------
let scrAnim=null;
function shakeLayout(count){
  // Grow random clusters that favour busy rows/columns (but never fill one), then keep the best gap-free layout
  let best=null;
  const trayShapes=(pieces||[]).filter(Boolean).map(p=>SHAPES[p.sid]).filter(Boolean);
  for(let t=0;t<260;t++){
    const occ=new Uint8Array(64), rowN=new Array(N).fill(0), colN=new Array(N).fill(0); let placed=0;
    while(placed<count){
      const cand=[]; let tot=0;
      for(let k=0;k<64;k++){ if(occ[k]) continue; const r=k>>3, c=k&7; if(rowN[r]>=N-1||colN[c]>=N-1) continue;
        let adj=0; if(r>0&&occ[k-8]) adj++; if(r<N-1&&occ[k+8]) adj++; if(c>0&&occ[k-1]) adj++; if(c<N-1&&occ[k+1]) adj++;
        const w=(placed===0?1:.15)+adj*1.6+(rowN[r]+colN[c])*.35+Math.random()*.6; cand.push([k,w]); tot+=w; }
      if(!cand.length) break;
      let v=Math.random()*tot, pick=cand[0][0]; for(const [k,w] of cand){ v-=w; if(v<=0){ pick=k; break; } }
      occ[pick]=1; rowN[pick>>3]++; colN[pick&7]++; placed++;
    }
    if(placed<count) continue;
    let lo=0,hi=0; for(let k=0;k<64;k++) if(occ[k]){ const [a,b]=bitOf(k>>3,k&7); lo|=a; hi|=b; }
    lo>>>=0; hi>>>=0;
    if(countHoles(lo,hi)>0) continue;
    if(trayShapes.length && !solveCount(lo,hi,trayShapes,1,6000,true,false).count) continue;
    let sc=Math.random()*2;
    for(let i=0;i<N;i++){ if(rowN[i]>=5) sc+=rowN[i]*rowN[i]*.25; if(colN[i]>=5) sc+=colN[i]*colN[i]*.25; }
    if(!best||sc>best.sc) best={sc,occ};
  }
  return best && best.occ;
}
function doShake(){
  const cells=[]; for(let r=0;r<N;r++)for(let c=0;c<N;c++) if(grid[r][c]) cells.push({m:grid[r][c],r,c});
  const occ=shakeLayout(cells.length);
  if(!occ){ showCombo('The board holds steady'); return; }
  const targets=[]; for(let k=0;k<64;k++) if(occ[k]) targets.push([k>>3,k&7]);
  const mats=cells.map(c=>c.m).sort(()=>Math.random()-.5);
  const ng=emptyGrid(), mv=[], tset=new Set();
  targets.forEach(([tr,tc],i)=>{ ng[tr][tc]=mats[i]; tset.add(tr*N+tc); const src=cells[i]; mv.push({m:mats[i],fr:src.r,fc:src.c,tr,tc,lift:.4+Math.random()*.8}); });
  grid=ng; scrAnim={moves:mv,targets:tset,t0:performance.now(),D:REDUCE?350:900};
  shake(true); SND.sledge();
}
