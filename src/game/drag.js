// Dragging tray pieces onto the board.
// ---------- drag ----------
let drag=null;
slots.forEach(s=>s.addEventListener('pointerdown',e=>{
  const i=+s.dataset.i; if(over||busy||uiOpen()||!pieces||!pieces[i]) return;
  e.preventDefault(); unlockAudio();
  // a piece still gliding back to its slot must reappear now: cancelling that glide used to leave its slot looking empty until tapped
  clearTimeout(returnTimer); slots.forEach(sl=>{ sl.firstElementChild.style.opacity=''; }); ghost.style.transition=''; if(!tut.active) clearHint();
  const p=pieces[i]; drag={i,p,touch:e.pointerType!=='mouse',target:null,t0:performance.now(),x0:e.clientX,y0:e.clientY,moved:0,raw:null};
  { const cr=s.firstElementChild.getBoundingClientRect(); drag.cx=cr.left+cr.width/2; drag.cy=cr.top+cr.height/2; drag.k0=(trayCell+2)/cell; }
  const gw=p.w*cell-SEAM, gh=p.h*cell-SEAM; ghost.width=Math.round(gw*dpr); ghost.height=Math.round(gh*dpr); ghost.style.width=gw+'px'; ghost.style.height=gh+'px';
  gx.setTransform(dpr,0,0,dpr,0,0); gx.clearRect(0,0,gw,gh); drawPiece(gx,p,cell,0,0,1,bs);
  ghost.hidden=false; s.firstElementChild.style.opacity='0'; moveDrag(e);
}));
// pick-up animation: the piece grows from its tray size to board size while gliding from its slot to your finger (140ms)
let returnTimer=0;
function placeGhost(now){
  if(!drag||drag.tx===undefined) return;
  const k=easeOut(Math.min(1,Math.max(0,(now-drag.t0)/140)));
  const sx=drag.cx-drag.gw/2, sy=drag.cy-drag.gh/2;
  ghost.style.transform=`translate(${sx+(drag.tx-sx)*k}px,${sy+(drag.ty-sy)*k}px) scale(${drag.k0+(1-drag.k0)*k})`;
}
function moveDrag(e){
  if(!drag) return;
  // on touch the whole piece rides above the fingertip (bottom edge ~1 cell clear), centred on it, so both hands see all of it
  const p=drag.p;
  const gw=p.w*cell-SEAM, gh=p.h*cell-SEAM, gxp=e.clientX-gw/2, gyp=drag.touch ? e.clientY-cell*1.15-gh : e.clientY-gh/2;
  drag.tx=gxp; drag.ty=gyp; drag.gw=gw; drag.gh=gh; placeGhost(performance.now());
  const b=boardC.getBoundingClientRect();
  const c0=Math.round((gxp-b.left)/cell), r0=Math.round((gyp-b.top)/cell);
  drag.target = fitsAt(p,r0,c0) ? {r0,c0} : null; ghost.style.opacity=drag.target?'.3':'1'; drag.raw={r0,c0}; drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0));
}
window.addEventListener('pointermove',moveDrag);
function endDrag(cancelled){
  if(!drag) return; const d=drag; drag=null;
  // tutorial steps: only the glowing spot takes the piece; anything else glides back with a nudge (a stray drop used to stall the tutorial)
  if(d.target&&cancelled!==true&&tutorBlocks(d.i,d.target)){ flyBack(d); tutorNudge(); A.track('tutorial_off_target',{slot:d.i,r:d.target.r0,c:d.target.c0,step:tut.placed}); return; }
  if(d.target&&cancelled!==true){ ghost.hidden=true; ghost.style.opacity='1'; slots[d.i].firstElementChild.style.opacity=''; place(d.i,d.target.r0,d.target.c0); return; }
  flyBack(d);
  if(cancelled===true){ A.track('drag_cancel',{sid:d.p.sid,touch:d.touch,drag_ms:Math.round(performance.now()-d.t0)}); return; }
  // released without a valid spot: a tap, a miss that was one cell away, or a drop outside the board
  const {r0,c0}=d.raw||{r0:0,c0:0}; let near=false;
  for(let dr=-1;dr<=1&&!near;dr++)for(let dc=-1;dc<=1&&!near;dc++) if(fitsAt(d.p,r0+dr,c0+dc)) near=true;
  const off=r0<-1||c0<-1||r0>N-d.p.h+1||c0>N-d.p.w+1;
  const kind=d.moved<10?'piece_tap':'drop_invalid';
  A.track(kind,{sid:d.p.sid,slot:d.i,touch:d.touch,reason:kind==='piece_tap'?'tap':off?'off_board':'blocked',near_valid:near,fits_somewhere:canPlaceAnywhere(d.p),r:r0,c:c0,drag_ms:Math.round(performance.now()-d.t0)});
  A.attempt('drop',d.p.sid+'@'+Math.round(r0/2)+','+Math.round(c0/2),{reason:off?'off_board':'blocked',near_valid:near});
}
// a piece that was not placed glides back into its slot and shrinks to tray size
function flyBack(d){
  const cv=slots[d.i].firstElementChild, ms=REDUCE?1:190;
  ghost.style.opacity='1'; ghost.style.transition=`transform ${ms}ms cubic-bezier(.3,.7,.3,1)`;
  ghost.style.transform=`translate(${d.cx-d.gw/2}px,${d.cy-d.gh/2}px) scale(${d.k0})`;
  returnTimer=setTimeout(()=>{ ghost.hidden=true; ghost.style.transition=''; ghost.style.opacity='1'; cv.style.opacity=''; },ms+20);
}
window.addEventListener('pointerup',()=>endDrag()); window.addEventListener('pointercancel',()=>endDrag(true));
