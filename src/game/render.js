// Drawing the board: special glows, the piece outline, the Hint button, and the render loop.
// ---------- render ----------
function drawSpecialGlow(ctx,x,y,cs,m,now,seed,glow){
  const [c1,c2]=FX[m];
  ctx.save(); ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(x+cs/2,y+cs/2,cs*.1,x+cs/2,y+cs/2,cs*.85);
  g.addColorStop(0,hexA(c1,0)); g.addColorStop(.55,hexA(c1,(40+60*glow)/255)); g.addColorStop(1,hexA(c2,0));
  ctx.fillStyle=g; ctx.fillRect(x-cs*.35,y-cs*.35,cs*1.7,cs*1.7);
  const step=Math.floor(now/260);
  for(let k=0;k<3;k++){
    const h=Math.sin(seed*13.7+k*91.3+step*7.1)*43758.5453, fr=h-Math.floor(h);
    const h2=Math.sin(seed*3.1+k*17.9+step*3.3)*12345.678, fr2=h2-Math.floor(h2);
    const sx=x+cs*(.1+.8*fr), sy=y+cs*(.1+.8*fr2), sz=Math.max(2,cs/16), life=1-((now/260)%1);
    ctx.fillStyle=`rgba(255,255,240,${.9*life})`; ctx.fillRect(sx-sz/2,sy-sz*1.5,sz,sz*3); ctx.fillRect(sx-sz*1.5,sy-sz/2,sz*3,sz);
  }
  ctx.restore();
  ctx.strokeStyle=`rgba(255,226,140,${glow})`; ctx.lineWidth=2; ctx.strokeRect(x+1,y+1,cs-2,cs-2);
}
function outlinePiece(ctx,p,ox,oy,pitch,size,color,w){
  const set=new Set(p.cells.map(([r,c])=>r+','+c)); ctx.save(); ctx.strokeStyle=color; ctx.lineWidth=w; ctx.lineJoin='round'; ctx.beginPath();
  p.cells.forEach(([r,c])=>{ const x=ox+c*pitch, y=oy+r*pitch;
    if(!set.has((r-1)+','+c)){ ctx.moveTo(x,y); ctx.lineTo(x+size,y); } if(!set.has((r+1)+','+c)){ ctx.moveTo(x,y+size); ctx.lineTo(x+size,y+size); }
    if(!set.has(r+','+(c-1))){ ctx.moveTo(x,y); ctx.lineTo(x,y+size); } if(!set.has(r+','+(c+1))){ ctx.moveTo(x+size,y); ctx.lineTo(x+size,y+size); } });
  ctx.stroke(); ctx.restore();
}
// ---- hint: costs a little coal, glows the tray piece and outlines where the best placement is for a few seconds ----
let hintFlying=false;
// v2.9.2 (I-47): hints climb in price on the same board, 5, 10, then 20 coal, and stop after three (was 5 coal each, unlimited)
const HINT_COSTS=[5,10,20]; let hintsUsed=0;
const hintCost=()=>HINT_COSTS[hintsUsed]||0, hintsLeft=()=>HINT_COSTS.length-hintsUsed;
function clearHint(){ hintInfo=null; if(typeof slots!=='undefined') slots.forEach(sl=>sl.classList.remove('hint')); }
function updateHintBtn(){ const b=$('hintBtn'); if(!b) return; const HINT_COST=hintCost(); const off=!(hintsLeft()>0&&(bank.coal||0)>=HINT_COST&&!busy&&!over&&!hintFlying&&pieces&&pieces.some(Boolean)&&curScreen==='game'); if(b.disabled!==off) b.disabled=off; b.title=hintsLeft()>0?`Hint (${HINT_COST} coal, ${hintsLeft()} left on this board)`:'No hints left on this board'; b.setAttribute('aria-label',hintsLeft()>0?`Hint: show a good move for ${HINT_COST} coal`:'No hints left on this board'); }
// asks first; on yes the coal flies from the stash into the Hint button, and the hint shows when the last piece lands
async function askHint(){
  if(busy||over||uiOpen()||!pieces||hintFlying) return;
  if(hintsLeft()<=0){ showCombo('No hints left on this board'); return; }
  const HINT_COST=hintCost();
  if((bank.coal||0)<HINT_COST){ showCombo(`A hint costs ${HINT_COST} coal`); return; }
  if(!await ask(`Use a hint for ${HINT_COST} coal?`,`You have ${bank.coal} coal. The best move glows for a few seconds. ${hintsLeft()===1?'This is your last hint on this board.':`Hints on this board cost 5, 10, then 20 coal.`}`,'Use hint')) return;
  if(busy||over||uiOpen()||!pieces||(bank.coal||0)<HINT_COST) return;
  hintFlying=true; bank.coal-=HINT_COST; hintsUsed++; saveProfile();
  const from=document.querySelector('.si[data-k="coal"] canvas')||$('stash'), to=$('hintBtn');
  let landed=0; const n=REDUCE?1:Math.min(HINT_COST,10);
  for(let q=0;q<n;q++) flyBetween(ITEM.coal,from,to,q*70,'#ffd27a',()=>{ if(q===0) updateStash(['coal']); SND.coal(q);
    if(++landed===n){ hintFlying=false; to.classList.remove('gulp'); void to.offsetWidth; to.classList.add('gulp'); useHint(true); } });
}
function useHint(paid){
  if(busy||over||(!paid&&uiOpen())||!pieces) return;
  if(!paid){ const HINT_COST=hintCost(); if(hintsLeft()<=0||(bank.coal||0)<HINT_COST){ showCombo(hintsLeft()>0?`A hint costs ${HINT_COST} coal`:'No hints left on this board'); return; } bank.coal-=HINT_COST; hintsUsed++; updateStash(['coal']); saveProfile(); }
  const [lo,hi]=occBits(grid), ranked=rankMoves(lo,hi,pieces.map(p=>p?SHAPES[p.sid]:null),nextPiece&&SHAPES[nextPiece.sid]); if(!ranked.length) return;
  const best=ranked[0]; clearHint();
  hintInfo={i:best.i,r0:best.pl.r0,c0:best.pl.c0}; slots[best.i].classList.add('hint'); updateHintBtn(); SND.hint();
  life.hints++; A.track('hint_used',{idx:level-1,score,moves,sid:pieces[best.i].sid,lines:best.nb[2]}); setTimeout(()=>{ if(hintInfo&&hintInfo.i===best.i) clearHint(); },4500);
}
$('hintBtn').onclick=askHint;
// ---- the render loop: draws the board, the ghost, effects and glows every frame while anything moves ----
let looping=false;
function ensureLoop(){ if(!looping){ looping=true; requestAnimationFrame(render); } }
function render(now){
  if(curScreen!=='game' && !fxList.length && !fxParts.length && !particles.length){ looping=false; fx.setTransform(dpr,0,0,dpr,0,0); fx.clearRect(0,0,innerWidth,innerHeight); return; }
  now=now||0;
  const px=cell*N; bx.setTransform(dpr,0,0,dpr,0,0); bx.imageSmoothingEnabled=false; bx.clearRect(0,0,px,px);
  const pv = drag&&drag.target ? drag.target : null;
  const hl = pv ? previewLines(drag.p,pv.r0,pv.c0) : new Set();
  const glow=.45+.35*Math.sin(now/220), specials=[]; const scr=scrAnim;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    const m0=grid[r][c], x=c*cell, y=r*cell; bx.fillStyle='#35383d'; bx.fillRect(x,y,bs,bs);
    const m = (scr && scr.targets.has(r*N+c)) ? null : m0;
    if(m){ bx.drawImage(texOf(m),x,y,bs,bs); overlayGlow(bx,m,x,y,bs,now,dpr);
      if(MATS[m].kind==='special') specials.push([x,y,m,r,c]);
      if(hl.has(r*N+c)){ bx.fillStyle='rgba(255,230,170,.28)'; bx.fillRect(x,y,bs,bs); } }
  }
  specials.forEach(([x,y,m,r,c])=>drawSpecialGlow(bx,x,y,bs,m,now,r*N+c,glow));
  if(fuse){ const q=(now-fuse.t0)/420, x=fuse.c*cell, y=fuse.r*cell, s=cell*(1+.15*Math.sin(now/30)*q);
    bx.save(); bx.globalCompositeOperation='lighter'; const g=bx.createRadialGradient(x+cell/2,y+cell/2,0,x+cell/2,y+cell/2,cell*(1+q*1.4));
    g.addColorStop(0,`rgba(255,240,180,${.5+.5*q})`); g.addColorStop(1,'rgba(255,120,30,0)'); bx.fillStyle=g; bx.fillRect(x-cell*2,y-cell*2,cell*5,cell*5); bx.restore();
    bx.drawImage(TEX.blast,x+cell/2-s/2,y+cell/2-s/2,s,s); }
  if(boardFlash){ const q=(now-boardFlash.t0)/350; if(q>=1) boardFlash=null; else {
    bx.fillStyle=`rgba(255,230,160,${.7*(1-q)})`; bx.fillRect((boardFlash.c-1)*cell,(boardFlash.r-1)*cell,cell*3,cell*3); } }
  if(scr){ const t=Math.min(1,(now-scr.t0)/scr.D), e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
    scr.moves.forEach(mv=>{ const x=(mv.fc+(mv.tc-mv.fc)*e)*cell, y=(mv.fr+(mv.tr-mv.fr)*e)*cell-Math.sin(Math.PI*t)*cell*.6*mv.lift;
      bx.drawImage(texOf(mv.m),x,y,bs,bs); });
    if(t>=1) scrAnim=null; }
  if(pv){ const pu=.75+.25*Math.sin(now/110);
    if(hl.size){ bx.fillStyle='rgba(255,226,110,.34)'; bx.strokeStyle=`rgba(255,250,200,${pu})`; bx.lineWidth=3;
      hl.forEach(k=>{ const r=Math.floor(k/N), c=k%N; bx.fillRect(c*cell,r*cell,bs,bs); bx.strokeRect(c*cell+2,r*cell+2,bs-4,bs-4); }); }
    bx.fillStyle='rgba(255,238,170,.4)'; drag.p.cells.forEach(([r,c])=>bx.fillRect((pv.c0+c)*cell,(pv.r0+r)*cell,bs,bs));
    drawPiece(bx,drag.p,cell,pv.c0*cell,pv.r0*cell,.92,bs);
    outlinePiece(bx,drag.p,pv.c0*cell,pv.r0*cell,cell,bs,'#000',Math.max(6,cell*.16));
    outlinePiece(bx,drag.p,pv.c0*cell,pv.r0*cell,cell,bs,`rgba(255,250,215,${pu})`,Math.max(3,cell*.08)); }
  if(spAim){ const pu3=.55+.45*Math.sin(now/120); bx.fillStyle=spAim.m==='blast'?`rgba(255,120,40,${.28*pu3})`:`rgba(160,190,220,${.18*pu3})`;
    if(spAim.m==='blast'){ for(let a2=spAim.r-1;a2<=spAim.r+1;a2++)for(let b2=spAim.c-1;b2<=spAim.c+1;b2++) if(a2>=0&&b2>=0&&a2<N&&b2<N) bx.fillRect(b2*cell,a2*cell,bs,bs);
      bx.strokeStyle=`rgba(255,200,90,${pu3})`; bx.lineWidth=Math.max(2,cell*.06); bx.strokeRect(Math.max(0,spAim.c-1)*cell,Math.max(0,spAim.r-1)*cell,(Math.min(N-1,spAim.c+1)-Math.max(0,spAim.c-1)+1)*cell-SEAM,(Math.min(N-1,spAim.r+1)-Math.max(0,spAim.r-1)+1)*cell-SEAM); }
    else if(spAim.m==='drill'){ bx.fillStyle=`rgba(255,226,140,${.3*pu3})`; const row=spAim.line==='row', k=spAim.k;
      for(let j=0;j<N;j++) bx.fillRect((row?j:k)*cell,(row?k:j)*cell,bs,bs);
      bx.strokeStyle=`rgba(255,226,140,${pu3})`; bx.lineWidth=Math.max(2,cell*.06); bx.strokeRect(row?0:k*cell,row?k*cell:0,row?N*cell-SEAM:bs,row?bs:N*cell-SEAM); }
    else if(spAim.m==='sledgehammer'){ const band=hammerBand(spAim.c), c0=band[0][1]; bx.fillStyle=`rgba(255,210,63,${.22*pu3})`;
      band.forEach(([y,x])=>bx.fillRect(x*cell,y*cell,bs,bs)); bx.strokeStyle=`rgba(255,210,63,${pu3})`; bx.lineWidth=Math.max(2,cell*.06); bx.strokeRect(c0*cell,0,3*cell-SEAM,N*cell-SEAM); }
    else if(spAim.m==='extractor'){ const cl=extractorCluster(spAim.r,spAim.c); bx.fillStyle=`rgba(255,90,74,${.3*pu3})`;
      cl.forEach(([y,x])=>bx.fillRect(x*cell,y*cell,bs,bs)); bx.strokeStyle=`rgba(255,138,122,${pu3})`; bx.lineWidth=Math.max(2,cell*.06); cl.forEach(([y,x])=>bx.strokeRect(x*cell,y*cell,bs,bs)); }
    else bx.fillRect(0,0,N*cell-SEAM,N*cell-SEAM); }
  if(hintInfo&&pieces&&pieces[hintInfo.i]){ const hp=pieces[hintInfo.i], pu2=.6+.4*Math.sin(now/180);
    bx.fillStyle=`rgba(255,207,92,${.2*pu2})`; hp.cells.forEach(([r,c])=>bx.fillRect((hintInfo.c0+c)*cell,(hintInfo.r0+r)*cell,bs,bs));
    drawPiece(bx,hp,cell,hintInfo.c0*cell,hintInfo.r0*cell,.4,bs); outlinePiece(bx,hp,hintInfo.c0*cell,hintInfo.r0*cell,cell,bs,`rgba(255,207,92,${pu2})`,Math.max(3,cell*.08)); }
  flashes=flashes.filter(f=>(f.life-=.06)>0);
  flashes.forEach(f=>{ bx.fillStyle=`rgba(255,240,200,${f.life*.7})`; bx.fillRect(f.c*cell,f.r*cell,bs,bs); });
  particles=particles.filter(q=>(q.life-=.022)>0);
  particles.forEach(q=>{ q.x+=q.vx; q.y+=q.vy; q.vy+=.35; bx.globalAlpha=Math.min(1,q.life*1.5); bx.fillStyle=q.col; bx.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s); });
  if(drag) placeGhost(now);
  bx.globalAlpha=1; tickScore(); renderFx(now); requestAnimationFrame(render);
}
