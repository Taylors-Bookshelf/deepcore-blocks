// The board screen: layout, the score row, the star meter, the cart, the tray and the NEXT piece.
// ---------- DOM ----------
const $=id=>document.getElementById(id);
const boardC=$('board'), bx=boardC.getContext('2d'), ghost=$('ghost'), gx=ghost.getContext('2d');
const fxC=$('fx'), fx=fxC.getContext('2d');
const slots=[...document.querySelectorAll('.slot')];
const SEAM=2; let cell=44, bs=42, trayCell=20; const dpr=Math.max(1,window.devicePixelRatio||1);
const MEDIA_REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches; let REDUCE=MEDIA_REDUCE;

// Board geometry: `cell` is the pitch between blocks, `bs` the block size (pitch minus the 2px seam). 42px blocks on a 390pt screen.
const wide=()=>matchMedia('(orientation:landscape) and (min-aspect-ratio:13/10)').matches;
function layout(){
  const wrap=$('boardWrap'); wrap.style.flex=''; wrap.style.height='';           // measure the free space, then shrink the wrap to the board so spare room is shared evenly between the rows
  const availW=Math.min(wrap.clientWidth,820)-8, availH=wrap.clientHeight-8;   // v2.6.1: tablets get a bigger board
  const size=Math.max(200,Math.min(availW,availH));
  cell=Math.max(26,Math.min(96,Math.floor((size+SEAM)/N))); bs=cell-SEAM; const px=cell*N-SEAM;
  boardC.style.width=px+'px'; boardC.style.height=px+'px'; boardC.width=Math.round(px*dpr); boardC.height=Math.round(px*dpr);
  if(!wide()){ wrap.style.flex='none'; wrap.style.height=(px+8)+'px'; }   // on wide screens the board's grid cell keeps its full height
  fxC.width=innerWidth*dpr; fxC.height=innerHeight*dpr;
  drawTray();
}
window.addEventListener('resize',layout);
if(window.ResizeObserver) new ResizeObserver(()=>{ if(!$('app').clientHeight) return; layout(); }).observe($('app'));

function buildScoreRow(){
  $('goalsBar').innerHTML='<div id="scoreBox" aria-label="Board points"><b id="pscore">0</b><span id="pgoal"></span><span id="streakChip" hidden></span></div><div id="nextBox" aria-label="Next piece"><span>NEXT</span><div><canvas></canvas></div></div><div id="starChip" role="img" aria-label="Stars"><i>★</i><i>★</i><i>★</i></div>';
  updateBar();
}
const starAt=()=>levelDef(level).starAt;
// v2.0.4: stars come from the board's points (starsFromScore against its star lines); since v2.1.0 the stars are the progress meter
const yieldNow=()=>score;
const starsNow=()=>starsFromScore(score,starAt());
function updateBar(){
  const el=$('pscore'); if(!el) return; const dd=levelDef(level), at=starAt();
  el.textContent=shown.toLocaleString(); $('pgoal').textContent=dd.core?'':`${moves} placement${moves===1?'':'s'}`; updateCart();
  const chip=$('starChip'); if(chip&&at.length){ chip.hidden=false; updateStarMeter(chip,shown,at); } else if(chip) chip.hidden=true;
}
let shown=0;
// the cart bar (F-14): a mine cart rolls toward the exit as the points climb to the last star line, carrying the stars earned (F-17, v2.8.0);
// from the first star it lights up and a tap
// asks "Done here?" (leave with the haul). The third star ends the board on its own.
function updateCart(){ const b=$('cartBar'); if(!b) return; const at=starAt(), k=at.length?starsFromScore(shown,at):0, on=k>=1&&!over&&!reached&&curScreen==='game';
  b.classList.toggle('on',on); b.classList.toggle('off',!on); b.hidden=!at.length;
  const f=at.length?Math.max(0,Math.min(1,shown/at[2])):0, cart=b.querySelector('.cart'), pos=`calc(12px + (100% - 82px) * ${f.toFixed(3)})`; if(cart) cart.style.left=pos;
  // v2.8.0 star cart (F-17): the cart carries the stars earned so far. v2.9.0 (I-43): each star stands lit on the rails at its line;
  // when the cart reaches it, it pops up into the cart and a grey outline stays where it was ("got"). The first star of a board also
  // gives a short, non-blocking cue: the bar pulses and the exit arrow nudges toward the door.
  const load=b.querySelector('.load'); if(load){ load.style.left=pos; const t='★'.repeat(k); if(load.textContent!==t) load.textContent=t; }
  const prevK=+(b.dataset.k||0); b.dataset.k=k;
  b.querySelectorAll('.mk').forEach((m,i)=>{ if(!at.length) return; m.style.left=`calc(28px + (100% - 82px) * ${Math.min(1,at[i]/at[2]).toFixed(3)})`;
    const got=shown>=at[i]; m.textContent=got?'☆':'★'; m.classList.toggle('got',got);
    if(got&&i>=prevK&&k>prevK&&curScreen==='game'&&!REDUCE){ const fly=document.createElement('span'); fly.className='fly'; fly.textContent='★'; fly.style.left=m.style.left; b.append(fly);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{ fly.style.left=`calc(${pos} + 16px)`; fly.classList.add('in'); })); setTimeout(()=>fly.remove(),650); } });
  if(k>prevK&&load){ load.classList.remove('bump'); void load.offsetWidth; load.classList.add('bump'); }
  if(prevK===0&&k>=1&&curScreen==='game'&&!over&&!reached){ b.classList.remove('cue'); void b.offsetWidth; b.classList.add('cue'); clearTimeout(updateCart.cueT); updateCart.cueT=setTimeout(()=>b.classList.remove('cue'),4200); }
  if(b.dataset.on!==String(on)){ b.dataset.on=String(on); b.setAttribute('aria-label',on?`Leave the board with ${k} star${k>1?'s':''} and your haul`:'Leave the board (earn a star first)'); drawCartArt(on); if(on&&k===1) tipOnce('cart',()=>toast('You have a star! Tap the mine cart bar to leave with your haul, or keep mining for more.',5200)); } }
// the star meter: each star fills as the points climb from the previous star line to its own, and lights up once reached
let meterLit=0;
function updateStarMeter(chip,y,at){
  const k=starsFromScore(y,at);
  [...chip.children].forEach((st,i)=>{ const lo=i?at[i-1]:0, f=Math.max(0,Math.min(1,(y-lo)/Math.max(1,at[i]-lo)));
    st.style.setProperty('--f',(f*100).toFixed(0)+'%'); st.classList.toggle('lit',i<k); if(i<k&&i>=meterLit) { st.classList.remove('gain'); void st.offsetWidth; st.classList.add('gain'); } });
  meterLit=k;
  const txt=`${y.toLocaleString()} points. ${at[0].toLocaleString()} earns one star, ${at[1].toLocaleString()} two, ${at[2].toLocaleString()} three.`; chip.setAttribute('aria-label',`${k} of 3 stars. ${txt}`); chip.title=txt;
}
function updateHUD(){   // two lines so long layer names fit beside the buttons: "Limestone Caves" over "Board #2"
  const zn=$('zoneName'), d=level?levelDef(level):null; zn.innerHTML=''; zn.setAttribute('aria-label',d?d.name:'');
  if(d){ const a=document.createElement('span'), b=document.createElement('b'); a.textContent=d.core?'':d.zoneName.replace(/^The /,''); b.textContent=d.core?d.name:`Board #${d.j+1}`; zn.append(a,b); }
}   // the board header stays calm: details live in the pause sheet
function tickScore(){ updateHintBtn();   // v2.1.1: every frame, so Hint wakes up as soon as a splash or banner ends
  if(shown<score){ shown+=Math.max(1,Math.ceil((score-shown)/8)); if(shown>score) shown=score; } else if(shown>score) shown=score; updateBar(); }

// pitch = distance between blocks, size = block size (a seam shows between them when size < pitch)
function drawPiece(ctx,p,pitch,ox=0,oy=0,alpha=1,size=pitch){
  ctx.imageSmoothingEnabled=false; ctx.globalAlpha=alpha;
  p.cells.forEach(([r,c],k)=>{ const x=ox+c*pitch, y=oy+r*pitch; ctx.drawImage(texOf(p.mats[k]),x,y,size,size); overlayGlow(ctx,p.mats[k],x,y,size,3000,dpr); });
  ctx.globalAlpha=1;
}
function fitsAt(p,r0,c0){ for(const [r,c] of p.cells){ const R=r0+r,C=c0+c; if(R<0||C<0||R>=N||C>=N||grid[R][C]) return false; } return true; }
function canPlaceAnywhere(p){ for(let r=0;r<=N-p.h;r++)for(let c=0;c<=N-p.w;c++) if(fitsAt(p,r,c)) return true; return false; }
// the slot you just emptied takes the next piece with a small drop
function dropIn(i){ const sl=slots[i]; if(!sl) return; sl.classList.remove('drop');
  { const nb=$('nextBox'), cv=sl.querySelector('canvas'); if(nb&&cv){ const a=nb.getBoundingClientRect(), b=cv.getBoundingClientRect();   // start from the NEXT box (B-14)
      sl.style.setProperty('--fx',Math.round(a.left+a.width/2-(b.left+b.width/2))+'px'); sl.style.setProperty('--fy',Math.round(a.top+a.height/2-(b.top+b.height/2))+'px'); } }
  void sl.offsetWidth; sl.classList.add('drop'); setTimeout(()=>sl.classList.remove('drop'),420); }
// the next piece, small, beside the score: it drops into the slot you empty with your next placement
function drawNext(){
  const box=$('nextBox'); if(!box) return; const cv=box.querySelector('canvas'), p=nextPiece;
  box.classList.toggle('none',!p); if(!p){ cv.hidden=true; return; }
  // while a Potion of Sight lasts (3.0.0) the piece after next sits beside it, a little dimmer, one cell apart
  const q=nextPiece2, cols=q?p.w+1+q.w:p.w, rows=q?Math.max(p.h,q.h):p.h;
  const pitch=Math.max(4,Math.min(12,Math.floor(66/cols),Math.floor(43/rows))), c=pitch-1, w=cols*pitch-1, h=rows*pitch-1;   // v2.4.0: bigger, filling its box
  cv.hidden=false; cv.style.width=w+'px'; cv.style.height=h+'px'; cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
  const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); drawPiece(ctx,p,pitch,0,0,1,c);
  if(q) drawPiece(ctx,q,pitch,(p.w+1)*pitch,0,.55,c);
}
function drawTray(){
  drawNext();
  if(!pieces) return;
  // one fixed piece size for every piece (20pt on a 390pt screen), big enough that a 1x5 bar fits its slot: nothing ever resizes
  const sw=slots[0].clientWidth, sh=slots[0].clientHeight; trayCell=sw>0?Math.max(12,Math.min(20,Math.floor((sw-12)/5),Math.floor((sh-4)/5)-2)):20;
  const pitch=trayCell+2;
  slots.forEach((s,i)=>{
    const cv=s.firstElementChild, p=pieces[i];
    if(!p){ cv.hidden=true; s.classList.remove('nofit','special'); return; }
    const w=p.w*pitch-2, h=p.h*pitch-2;
    cv.hidden=false; if(!drag||drag.i!==i) cv.style.opacity=''; cv.style.width=w+'px'; cv.style.height=h+'px'; cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
    const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); drawPiece(ctx,p,pitch,0,0,1,trayCell);
    s.classList.toggle('nofit',!canPlaceAnywhere(p));
    s.classList.toggle('special',p.mats.some(m=>MATS[m].kind==='special'));
  });
}
