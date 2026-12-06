// The Ancient Core: placing the portal, the tally, the card and the credits.
// ---------- the Ancient Core: one piece, one spot, then the record and the credits ----------
let coreRaf=0, coreDone=false, coreT0=0, coreFlash=0;
function openCore(){
  { const cz=ZONES.length-1; life.zones[cz]=true; life.records.deepest=Math.max(life.records.deepest||0,cz); } saveLife();   // v2.9.1 (B-11): reaching the Core counts
  A.track('core_open',{days:dayState.days,score:runScore()}); coreDone=false; coreFlash=0; coreT0=performance.now();
  $('core').hidden=false; $('coreTally').hidden=true; $('credits').hidden=true; $('coreHint').hidden=false;
  const pc=$('corePiece'); pc.hidden=false; pc.style.transform=''; pc.classList.remove('drag');
  { const x=pc.firstElementChild.getContext('2d'); x.clearRect(0,0,16,16); x.drawImage(ITEM.portal,0,0); }
  musicHold=true; stopMusic(); SND.core();
  cancelAnimationFrame(coreRaf); const tick=now=>{ drawCoreScene(now); if(!$('core').hidden) coreRaf=requestAnimationFrame(tick); }; coreRaf=requestAnimationFrame(tick);
}
const coreSocket=()=>{ const cv=$('coreCv'), w=cv.clientWidth, h=cv.clientHeight, u=Math.min(w/10,h/16); return {x:w/2,y:h*.47-u*1.2,u,w,h}; };
function drawCoreScene(now){
  const cv=$('coreCv'), w=cv.clientWidth, h=cv.clientHeight, d=Math.min(dpr,2); if(cv.width!==Math.round(w*d)){ cv.width=Math.round(w*d); cv.height=Math.round(h*d); }
  const x=cv.getContext('2d'); x.setTransform(d,0,0,d,0,0); x.imageSmoothingEnabled=false;
  const S=coreSocket(), u=S.u, t=(now-coreT0)/1000;
  const bg=x.createLinearGradient(0,0,0,h); bg.addColorStop(0,'#0c0614'); bg.addColorStop(.55,'#2a0d0a'); bg.addColorStop(1,'#5a1606'); x.fillStyle=bg; x.fillRect(0,0,w,h);
  // sparkling magma all around
  const sea=h*.62; for(let row=0;row*u*.5<h-sea;row++) for(let c=0;c*u*.5<w;c++){ const v=Math.sin(c*.9+t*1.3+row*.7)+Math.sin(row*1.3-t*.9+c*.3);
    x.fillStyle=['#6a1406','#a8260c','#e4481a','#ff7a1f','#ffb23a'][Math.max(0,Math.min(4,Math.floor((v+2)/4*5)))]; x.fillRect(c*u*.5,sea+row*u*.5,u*.5+1,u*.5+1); }
  for(let k=0;k<26;k++){ const sx=(k*97.3+Math.sin(t+k)*20)%w, sy=sea-u*.2+((k*53.1+t*40*(1+k%3))%(h-sea+u)); const a=.5+.5*Math.sin(t*4+k); x.fillStyle=k%3?`rgba(255,240,170,${a})`:`rgba(255,190,240,${a})`; x.fillRect(sx,sy,u*.18,u*.18); }
  // the temple: three stepped terraces, two pillars, a lintel, and the socket between them
  const cx=S.x, base=sea+u*.4;
  [[7.2,'#4a3a5a'],[5.8,'#5a4a6a'],[4.4,'#6a5a7c']].forEach(([wd,c],k)=>{ x.fillStyle=c; x.fillRect(cx-wd/2*u,base-(k+1)*u*.7,wd*u,u*.7); x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(cx-wd/2*u,base-(k+1)*u*.7,wd*u,u*.12); });
  const top=base-u*2.1, ph=u*3.2; x.fillStyle='#7a6a8c'; x.fillRect(cx-2.1*u,top-ph,u*.6,ph); x.fillRect(cx+1.5*u,top-ph,u*.6,ph);
  x.fillStyle='#9d8db0'; x.fillRect(cx-2.6*u,top-ph-u*.35,5.2*u,u*.35); x.fillStyle='#5a4a6a'; x.fillRect(cx-2.3*u,top-ph-u*.6,4.6*u,u*.25);
  const pulse=.5+.5*Math.sin(t*2.4);
  const g=x.createRadialGradient(S.x,S.y,0,S.x,S.y,u*(coreDone?2.4+coreFlash*6:1.6)); g.addColorStop(0,`rgba(220,200,255,${coreDone?.95:.35+.25*pulse})`); g.addColorStop(1,'rgba(120,80,220,0)'); x.fillStyle=g; x.fillRect(S.x-u*8,S.y-u*8,u*16,u*16);
  if(!coreDone){ x.strokeStyle=`rgba(232,220,255,${.5+.5*pulse})`; x.lineWidth=2; x.setLineDash([u*.18,u*.12]); x.strokeRect(S.x-u*.6,S.y-u*.6,u*1.2,u*1.2); x.setLineDash([]); }
  else { const r=u*(.6+coreFlash*1.4); x.save(); x.translate(S.x,S.y); x.rotate(t*1.5); x.drawImage(ITEM.portal,-r,-r,r*2,r*2); x.restore();
    for(let k=0;k<12;k++){ const a=k/12*Math.PI*2+t; x.strokeStyle=`rgba(255,255,255,${.25*coreFlash})`; x.lineWidth=u*.12; x.beginPath(); x.moveTo(S.x,S.y); x.lineTo(S.x+Math.cos(a)*w,S.y+Math.sin(a)*w); x.stroke(); }
    if(coreFlash>.85){ x.fillStyle=`rgba(255,255,255,${(coreFlash-.85)/.15})`; x.fillRect(0,0,w,h); } }
}
{ const pc=$('corePiece'); let drag=null;
  pc.addEventListener('pointerdown',e=>{ if(coreDone) return; e.preventDefault(); unlockAudio(); const r=pc.getBoundingClientRect(); drag={dx:e.clientX-(r.left+r.width/2),dy:e.clientY-(r.top+r.height/2),x0:r.left+r.width/2,y0:r.top+r.height/2}; pc.classList.add('drag'); try{ pc.setPointerCapture(e.pointerId); }catch(_){} });
  pc.addEventListener('pointermove',e=>{ if(!drag) return; pc.style.transform=`translate(${e.clientX-drag.x0}px,${e.clientY-drag.y0-40}px)`; });
  const up=e=>{ if(!drag) return; const S=coreSocket(), cr=$('coreCv').getBoundingClientRect(), px=e.clientX, py=e.clientY-40; drag=null; pc.classList.remove('drag');
    if(Math.hypot(px-(cr.left+S.x),py-(cr.top+S.y))<S.u*1.6) placePortal(); else { pc.style.transition='transform .25s'; pc.style.transform=''; setTimeout(()=>pc.style.transition='',260); } };
  pc.addEventListener('pointerup',up); pc.addEventListener('pointercancel',()=>{ drag=null; pc.classList.remove('drag'); pc.style.transform=''; }); }
function placePortal(){
  coreDone=true; $('corePiece').hidden=true; $('coreHint').hidden=true; A.track('core_portal',{days:dayState.days});
  SND.portal(); const t0=performance.now();
  const step=()=>{ coreFlash=Math.min(1,(performance.now()-t0)/(REDUCE?400:3600)); if(coreFlash<1) requestAnimationFrame(step); else setTimeout(showTally,REDUCE?100:500); }; requestAnimationFrame(step);
}
function runTally(){
  // 3.0.1 (audit G-09): mining gives resources, never points, so the total is the board points alone; the ore and gems mined are a count
  const ore=Object.entries(dayState.mined||{}).filter(([k])=>STAR_ORES.includes(k)).reduce((a,[,v])=>a+v,0);
  const stars=Object.values(dayState.stars||{}).reduce((a,b)=>a+b,0), boards=runScore();
  return {boards,ore,resPts:ore,stars,days:Math.max(1,dayState.days||1),total:boards};
}
function showTally(){
  const t=runTally(); $('coreTally').hidden=false;
  $('ctLine').textContent=`You reached the heart of the world in ${t.days} day${t.days===1?'':'s'}.`;
  const rows=$('ctRows'); rows.innerHTML=''; [['Board points',t.boards],['Ore and gems mined',t.resPts],['Stars earned',t.stars+' ★']].forEach(([k,v])=>{ const d=document.createElement('div'); d.innerHTML=`<span>${k}</span><b>${typeof v==='number'?v.toLocaleString():v}</b>`; rows.append(d); });
  $('ctTotal').textContent=t.total.toLocaleString(); $('ctName').value=life.lastName||'';
  A.track('run_complete',{total:t.total,days:t.days,stars:t.stars,fragments:fragments+1});
}
function tallyCard(){
  const t=runTally(), name=($('ctName').value||'Miner').trim().slice(0,18), c=document.createElement('canvas'); c.width=1080; c.height=1350; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  const g=x.createLinearGradient(0,0,0,1350); g.addColorStop(0,'#120a22'); g.addColorStop(1,'#4a1406'); x.fillStyle=g; x.fillRect(0,0,1080,1350);
  x.drawImage(ITEM.portal,390,120,300,300); x.textAlign='center'; x.fillStyle='#ffcf5c'; x.font=`96px ${FONT_D}`; x.fillText('Deepcore Blocks',540,540);
  x.fillStyle='#e8dcff'; x.font=`64px ${FONT_D}`; x.fillText('Reached the Ancient Core',540,630);
  x.font=`600 44px "Chakra Petch", sans-serif`; x.fillStyle='#ffffff'; x.fillText(name,540,740);
  x.fillStyle='#d6d8dd'; x.font=`500 38px "Chakra Petch", sans-serif`; x.fillText(`${t.days} days · ${t.stars} stars`,540,810);
  x.fillStyle='#ffcf5c'; x.font=`120px ${FONT_D}`; x.fillText(t.total.toLocaleString(),540,960);
  x.fillStyle='#d8c8ff'; x.font=`64px ${FONT_D}`; x.fillText('✦'.repeat(Math.min(5,fragments+1)),540,1080);
  x.fillStyle='#9a9da4'; x.font=`500 30px "Chakra Petch", sans-serif`; x.fillText(location.host+location.pathname.replace(/index\.html$/,''),540,1260);
  return c;
}
$('ctShare').onclick=async()=>{ const t=runTally(), name=($('ctName').value||'Miner').trim(); const text=`${name} reached the Ancient Core in Deepcore Blocks: ${t.total.toLocaleString()} points in ${t.days} days. ${'✦'.repeat(Math.min(5,fragments+1))}`;
  try{ const blob=await new Promise(r=>tallyCard().toBlob(r,'image/png')); const file=new File([blob],'deepcore-core.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],text}); return; }
    if(navigator.share){ await navigator.share({text,url:location.origin+location.pathname}); return; } await navigator.clipboard.writeText(text); toast('Copied to the clipboard'); }catch(e){} };
// v2.9.1 (I-51): the end card's Download button is gone; Share still sends the card image where the phone supports it
$('ctDone').onclick=()=>{ const t=runTally(), name=($('ctName').value||'Miner').trim().slice(0,18); life.lastName=name;
  life.hall=[...(life.hall||[]),{name,total:t.total,days:t.days,stars:t.stars,day:dayState.day}].slice(-10); life.runs=(life.runs||0)+1; life.records.bestRun=Math.max(life.records.bestRun||0,t.total);
  saveLife(); $('coreTally').hidden=true; rollCredits(); };
function rollCredits(){
  const legendary=fragments+1>=5, roll=$('credRoll'), t=runTally();   // v2.9.1 (B-16): this run and all time, each labelled
  roll.innerHTML=`<div class="big">Deepcore Blocks</div><p>You reached the Ancient Core.</p>
    <h3>Design and direction</h3><p>Taylor's Bookshelf</p><h3>Built with</h3><p>Claude</p>
    <h3>Type</h3><p>Jersey 10 · Chakra Petch<br>(SIL Open Font License)</p><h3>Pixel art</h3><p>The Deepcore design system,<br>plus a few hand-placed pixels</p>
    <h3>This run</h3><p>${Object.keys(dayState.stars||{}).length} boards · ${t.stars.toLocaleString()} stars · ${t.days} day${t.days>1?'s':''}</p><h3>All your digging</h3><p>${(life.cleared||0).toLocaleString()} boards cleared · ${(life.stars||0).toLocaleString()} stars, replays included</p>
    <h3>${legendary?'Legendary':'A fragment of the Core'}</h3><p>${legendary?'Five times to the heart of the world. There is nothing deeper.':'Something small comes back up with you.'}</p>
    <div class="big" style="margin-top:40px">${'✦'.repeat(Math.min(5,fragments+1))}</div><p style="margin-top:30px">Thanks for digging.</p>`;
  $('credits').hidden=false; const t0=performance.now(), dur=REDUCE?8000:60000;
  const step=now=>{ if($('credits').hidden) return; const k=Math.min(1,(now-t0)/dur), H=roll.offsetHeight+$('credits').clientHeight; roll.style.transform=`translateY(${-k*H}px)`; if(k<1) requestAnimationFrame(step); else finishRun(); };
  requestAnimationFrame(step);
}
$('credSkip').onclick=()=>finishRun();
// the descent starts again on the grass, with a core fragment (up to five) as the only sign you have been there before
function finishRun(){
  if($('core').hidden) return; $('credits').hidden=true; $('core').hidden=true; cancelAnimationFrame(coreRaf);
  fragments=Math.min(5,fragments+1); if(fragments>=5) life.seen.legendary=true;
  dayState=freshRun(todayKey()); saveDay(); bank={}; hand={}; specials=[]; saveProfile(); clearBoardSave(); renderBelt(); updateStash(); MAP=null;
  A.track('run_reset',{fragments}); showHome(); musicHold=false; applyAudioSettings();
}
$('ncClose').onclick=()=>{ $('nodeCard').hidden=true; };
$('mapHome').onclick=showHome;
