// The stash, the belt and Craft (tools, the Workbench and Brewing table, specials, belt slots, and the forging moment).
// ---------- stash, the belt and Craft ----------
const mkIcon=draw=>{ const c=document.createElement('canvas'); c.width=c.height=16; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; draw(x,(i,j,w,h,col)=>{ x.fillStyle=col; x.fillRect(i,j,w,h); }); return c; };
const anvilIcon=mkIcon((x,P)=>{
  if(AIMG['ui/anvil']){ x.drawImage(AIMG['ui/anvil'],0,0,16,16); return; }
  P(1,4,13,3,'#9aa3ad'); P(0,5,3,1,'#9aa3ad'); P(2,4,12,1,'#c9d0d8'); P(1,7,13,1,'#5f666e');
  P(6,8,4,3,'#7d858e'); P(6,8,1,3,'#9aa3ad'); P(3,11,10,3,'#7d858e'); P(3,11,10,1,'#9aa3ad'); P(3,14,10,1,'#4a5057');
  P(12,2,1,1,'#ffd23f'); P(13,1,1,1,'#ffb03a'); P(11,1,1,1,'#ffe08a'); });
// the brewing table (redrawn in 3.0.0, F-23): a wooden table with a bubbling cauldron and a flask beside it (16px, no PNG in the design package)
const brewIcon=mkIcon((x,P)=>{
  P(0,10,16,2,'#a46c37'); P(0,10,16,1,'#c58a4c'); P(1,12,2,4,'#5e3a1c'); P(13,12,2,4,'#5e3a1c'); P(3,12,10,1,'#774a24');
  P(2,5,8,5,'#4a5057'); P(3,4,6,1,'#7d858e'); P(2,5,8,1,'#7d858e'); P(3,9,6,1,'#3a3f45'); P(3,5,6,1,'#ff6a9a'); P(4,5,4,1,'#ffb0c8');
  P(4,2,2,2,'#ffd0e0'); P(7,1,1,1,'#ffffff'); P(8,3,1,1,'#ff9ab8');
  P(12,5,2,1,'#a8743c'); P(12,6,2,1,'#cfe6ee'); P(11,7,4,3,'#cfe6ee'); P(12,8,2,2,'#7dff9a'); P(11,7,1,1,'#ffffff'); });
// the Workbench (3.0.0, F-23): a sturdy bench with a vice, a hammer and a saw
const benchIcon=mkIcon((x,P)=>{
  P(0,7,16,3,'#a46c37'); P(0,7,16,1,'#d39a5a'); P(0,9,16,1,'#774a24'); P(1,10,2,6,'#5e3a1c'); P(13,10,2,6,'#5e3a1c'); P(3,12,10,1,'#774a24');
  P(11,4,4,3,'#7d858e'); P(11,4,4,1,'#c9d0d8'); P(12,3,2,1,'#5f666e');
  P(2,3,5,2,'#9aa3ad'); P(2,3,5,1,'#e4ecf6'); P(4,5,1,2,'#8f5c2e');
  P(7,2,1,5,'#c9d0d8'); P(8,3,1,3,'#9aa3ad'); P(7,1,1,1,'#5e3a1c'); P(9,6,1,1,'#ffd23f'); });
{ const c=$('craftIcon'); if(c) c.getContext('2d').drawImage(anvilIcon,0,0); }
// the cart bar's pixel art: a mine cart full of ore, and a timber-framed mine exit (dark, or lit once a star is earned)
function pixRows(cv,rows,pal){ const x=cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); rows.forEach((r,j)=>[...r].forEach((ch,i)=>{ if(pal[ch]){ x.fillStyle=pal[ch]; x.fillRect(i,j,1,1); } })); }
const CART_ROWS=['................','................',   // v2.8.0: the ore heap is gone; the cart carries stars instead (.load)
'kkkkkkkkkkkkkkkk','kbbbbbbbbbbbbbbk','kblllbbbbbbbbbdk','.kbbbbbbbbbbbdk.','.kbbbbbbbbbbbdk.','..kkkkkkkkkkkk..','..kwwk....kwwk..','..kwwk....kwwk..','...kk......kk...'];
const DOOR_ROWS=['tttttttttttttttt','tTTTTTTTTTTTTTTt','tttttttttttttttt','.pp..........pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pP.oooooooo.Pp.','.pp.oooooooo.pp.'];
function drawCartArt(on){ const b=$('cartBar'); if(!b) return;
  pixRows(b.querySelector('.cart'),CART_ROWS,{k:'#140e0a',b:'#7a5a3a',l:'#a8845a',d:'#4f3a26',w:'#6e737c',c:'#2b2b30',g:'#ffcf5c',o:'#d97a3a'});
  pixRows(b.querySelector('.door'),DOOR_ROWS,{t:'#5a3d20',T:'#8a6234',p:'#5a3d20',P:'#8a6234',o:on?'#ffcf5c':'#141416'}); }
drawCartArt(false);
$('cartBar').onclick=async()=>{ const k=starsNow(); if(k<1||busy||over||reached||curScreen!=='game'||uiOpen()) return;
  if(shown!==score){ shown=score; updateBar(); }   // v2.9.4 (B-28): a tap while the cart still rolls snaps it to the new score (2.9.2 ignored the tap), so the stars it shows match the question
  A.track('cart_tap',{idx:level-1,stars:k,score,moves});
  if(await ask('Done here?',`Leave with ${k} star${k>1?'s':''} and everything you mined on this board.`,'Yes','No')&&starsNow()>=1&&!busy&&!over&&!reached) reachTarget(); };
function buildStash(){
  const box=$('stashItems'); box.innerHTML='';
  STASH_KEYS.forEach((k,idx)=>{ if(GEM_KEYS.includes(k)&&!GEM_KEYS.includes(STASH_KEYS[idx-1])){ const dv=document.createElement('div'); dv.className='sdiv'; box.append(dv); }
    const d=document.createElement('div'); d.className='si'; d.dataset.k=k; d.title=DROPS[k][0];
    const cv=document.createElement('canvas'); cv.width=cv.height=T; cv.getContext('2d').drawImage(ITEM[k],0,0);
    const t=document.createElement('div'); t.className='t'; const n=document.createElement('span'); n.className='n'; const pl=document.createElement('span'); pl.className='pl'; t.append(n,pl); d.append(cv,t); box.append(d); });
  updateStash();
}
const canAfford=r=>Object.entries(r.cost).every(([k,v])=>(bank[k]||0)>=v);
// the map's Craft button glows when something can be made now: an item with a free belt slot, the next tools, or an upgrade
const wsNext=()=>Object.values(WORKSHOP).filter(w=>!wk()[w.id]&&(!w.needs||wk()[w.needs]));
const canBuild=w=>w.stars?runStarGot()>=w.stars:canAfford(w);   // belt slots open with this run's stars (v2.5.0), the brewing table with ore
const canMake=()=>RECIPES.some(r=>wk()[r.kind==='equip'?'bench':'table']&&beltFree()>=0&&canAfford(r)) || wsNext().some(w=>canBuild(w)) || (tool()<TOOLS.length-1&&canAfford({cost:tcost(tool()+1)}));
function updateCraftGlow(){ const b=$('mapCraft'); if(b) b.classList.toggle('afford',canMake()); }
// v2.6.1: counts show the real number (the old 99+ cap hid every change after an hour of play); four digits fit the strip at 375pt,
// and a stash that big would be a balance problem anyway (the simulated typical player ends a run with at most ~220 of anything)
// every list of resources uses the stash strip's order (STASH_KEYS): wood, bone, coal, copper, iron, gold, meteorite, prism ore, ruby, emerald, diamond
const stashOrder=(a,b)=>STASH_KEYS.indexOf(a)-STASH_KEYS.indexOf(b);
const sortedEntries=o=>Object.entries(o).sort((x,y)=>stashOrder(x[0],y[0]));
function updateStash(bumped=[]){
  // only what matters right now: anything you hold, plus what this board can give you
  const dd=curScreen==='game'&&level?levelDef(level):null, here=new Set(dd?[...(dd.ores||[]),...Object.keys(dd.gems||{}),...(dd.base&&dd.base.log?['wood']:[])]:STASH_KEYS);
  document.querySelectorAll('.si').forEach(el=>{ const k=el.dataset.k, v=bank[k]||0, h=hand[k]||0; el.querySelector('.n').textContent=String(v); el.querySelector('.pl').textContent=h?'+'+String(h):''; el.title=`${DROPS[k][0]}: ${v.toLocaleString()}${h?` (+${h} this board)`:''}`; el.classList.toggle('zero',!v&&!h); el.hidden=!v&&!h&&!here.has(k);
    if(bumped.includes(k)){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } });
  { const dv=document.querySelector('#stashItems .sdiv'); if(dv) dv.hidden=![...document.querySelectorAll('.si')].some(e=>!e.hidden&&GEM_KEYS.includes(e.dataset.k)); }
  updateCraftGlow(); updateHintBtn();
}
const LOCK_SVG='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const spriteCv=(m,cls)=>{ const cv=document.createElement('canvas'); cv.className='px'+(cls?' '+cls:''); cv.width=cv.height=T; cv.getContext('2d').drawImage(SPR[m]||TEX[m],0,0); return cv; };
// one belt, drawn three ways: on the board (drag equipment, tap potions), on the map (a glance, not tappable) and in Craft (rearrange, unlock)
function beltSlots(box,mode){
  box.innerHTML=''; const cap=beltCap(), next=wsNext().find(w=>w.id.startsWith('belt'));
  for(let i=0;i<BELT_MAX;i++){
    const m=specials[i];
    if(i>=cap){ const glow=mode==='craft'&&next&&next.id==='belt'+(i+1);
      const e=document.createElement(mode==='map'?'div':'button'); if(mode!=='map') e.type='button'; e.className='tool locked'+(glow?' glow':''); e.innerHTML=LOCK_SVG; e.dataset.i=i;
      e.setAttribute('aria-label',`Locked belt slot ${i+1}`+(mode==='board'?': unlock it in Craft on the map':''));
      if(mode==='board') e.onclick=()=>toast('Unlock more belt slots in Craft, on the map.');
      if(mode==='craft') e.onclick=()=>beltTap(i);
      box.append(e); continue; }
    if(!m){ const e=document.createElement(mode==='craft'?'button':'div'); if(mode==='craft'){ e.type='button'; e.onclick=()=>beltTap(i); } e.className='tool empty'+(mode==='craft'&&beltSel>=0?' target':''); e.dataset.i=i; e.setAttribute('aria-label',`Empty belt slot ${i+1}`); box.append(e); continue; }
    const kind=kindOf(m), t=document.createElement(mode==='map'?'div':'button'); if(mode!=='map') t.type='button';
    t.className='tool '+kind+(mode==='craft'&&beltSel===i?' sel':''); t.dataset.m=m; t.dataset.slot=i;
    t.setAttribute('aria-label',MATS[m].name+(mode==='board'?(kind==='potion'?' (tap to drink)':' (drag onto the board)'):''));
    t.append(spriteCv(m,mode==='board'?(m==='sledgehammer'?'swing':kind==='potion'?'bob':''):''));
    if(mode==='board'&&m==='blast'){ const sp=document.createElement('span'); sp.className='spark'; t.append(sp); }
    if(mode==='board'){ if(kind==='potion') t.addEventListener('click',()=>drinkPotion(m)); else t.addEventListener('pointerdown',e=>startSpecialDrag(e,m,i)); }
    if(mode==='craft') t.onclick=()=>beltTap(i);
    box.append(t);
  }
}
function renderBelt(){ const b=$('beltSlots'); if(b) beltSlots(b,'board'); const mb=$('mapBeltSlots'); if(mb) beltSlots(mb,'map'); if(!$('craftPanel').hidden) beltSlots($('craftBeltSlots'),'craft'); updateCraftGlow(); }
function closeSheet(){ $('sheetScrim').hidden=true; $('sheetScrim').classList.remove('center'); $('sheet').classList.remove('pop'); $('sheet').innerHTML=''; sheetMode=''; }
$('sheetScrim').addEventListener('pointerdown',e=>{ if(e.target.id==='sheetScrim'&&sheetMode==='pause') closeSheet(); });
// ---- Craft (F-13, v2.4.0): one screen on the map for tools, equipment, potions and belt slots ----
// The belt stays at the top: tap an item to pick it up, then another slot to move it (or Drop it); tap the glowing locked slot to see
// what it costs. Each row is one tap: it asks before spending anything, or says why it can't.
let beltSel=-1;
const costText=cost=>sortedEntries(cost).map(([k,v])=>`${v} ${DROPS[k][0].toLowerCase()}`).join(', ');
function costChips(cost){ const c=document.createElement('div'); c.className='cost'; sortedEntries(cost).forEach(([k,v])=>{ const sp=document.createElement('span'), have=bank[k]||0; if(have<v) sp.className='short'; sp.append(iconOf(ITEM[k]),document.createTextNode(String(v))); sp.title=`${DROPS[k][0]}: costs ${v}, you have ${(have).toLocaleString()}`; c.append(sp); }); return c; }   // v2.6.1: just the cost, red when you're short; your totals are in Craft's stash at the top (the old min(have, cost)/cost hid spending)
function craftRow(icon,name,desc,cost,onTap,id,warnTool){
  const row=document.createElement('button'); row.type='button'; row.className='ci'; if(id) row.dataset.id=id;
  const ic=document.createElement('canvas'); ic.width=ic.height=T; ic.getContext('2d').drawImage(icon,0,0);
  const mid=document.createElement('div'); mid.innerHTML=`<div class="nm"></div><div class="ds"></div>`; mid.querySelector('.nm').textContent=name; mid.querySelector('.ds').textContent=desc;
  if(cost){ const cc=costChips(cost); mid.append(cc);
    // 3.0.0 (F-23): a "Slows Iron tools" tag when the next tools need some of the same resources (it was an underline on each cost)
    if(warnTool){ const nx=tool()+1; if(nx<TOOLS.length){ const tc=tcost(nx); if(Object.keys(cost).some(k=>tc[k])){ const tg=document.createElement('span'); tg.className='slow'; tg.textContent=`Slows ${TOOLS[nx].name}`; tg.title=`${TOOLS[nx].name} need some of the same resources`; mid.querySelector('.nm').append(' ',tg); } } } }
  row.append(ic,mid); if(onTap) row.onclick=onTap; else row.disabled=true; return row;
}
const say=(title,text)=>ask(title,text,'OK',null);
// v2.7.0: would this item eat into what the next tools need? (crafting specials can stall the descent)
function toolSqueeze(cost){ const nx=tool()+1; if(nx>=TOOLS.length) return null; const tc=tcost(nx);
  const hit=sortedEntries(cost).filter(([k,v])=>tc[k]&&(bank[k]||0)-v<tc[k]).map(([k,v])=>[k,Math.max(0,(bank[k]||0)-v),tc[k]]);
  return hit.length?{tool:TOOLS[nx],hit}:null; }
async function tryMake(verb,name,cost,doIt,needsBelt){
  if(!canAfford({cost})){ say('Not enough resources!',`${name} needs ${costText(cost)}. Replaying boards you have cleared gives ore too.`); return; }   // v2.5.0: before "belt full"
  if(needsBelt&&beltFree()<0){ say('Belt is full!','You need an empty belt slot for that!'); return; }
  const sq=needsBelt&&toolSqueeze(cost);
  // v2.9.0 (I-41): no cost or counts in the question (both are on the Craft screen and the stash at its top); only a plain reminder
  // when crafting eats into what the next tools need (or uses a resource you're already short of for them)
  if(sq){ const what=sq.hit.map(([k])=>DROPS[k][0].toLowerCase()); const list=what.length>1?what.slice(0,-1).join(', ')+' and '+what.at(-1):what[0];
    if(await ask(`${verb} ${name}?`,`Heads up: ${sq.tool.name} need ${list} too. Crafting this means more mining before you can forge them.`,`${verb} anyway`,'Cancel')) doIt(); return; }
  if(await ask(`${verb} ${name}?`,needsBelt?'It goes on your belt.':'','Yes','No')) doIt();
}
function renderCraftStash(){ const box=$('craftStash'); if(!box) return; box.innerHTML=''; const have=STASH_KEYS.filter(k=>(bank[k]||0)>0);
  if(!have.length){ box.innerHTML='<span class="none">Your stash is empty: mine some ore first.</span>'; return; }
  have.forEach(k=>{ const sp=document.createElement('span'); sp.title=`${DROPS[k][0]}: ${(bank[k]||0).toLocaleString()}`; sp.dataset.k=k; sp.append(iconOf(ITEM[k]),document.createTextNode(String(bank[k]))); box.append(sp); }); }
let craftOpen='equip';   // which section of Craft is open (3.0.0, F-23)
function renderCraft(){
  closeBeltPop(); beltSlots($('craftBeltSlots'),'craft'); renderCraftStash();
  const body=$('craftBody'), top=body.scrollTop; body.innerHTML=''; const t=tool();
  const h3=x=>{ const e=document.createElement('h3'); e.textContent=x; body.append(e); };
  h3('TOOLS');
  // v2.6.0: one row of all six tools (no separate forge row). Forged ones are lit, the current one says so; the next one glows once you can
  // afford it and have reached its layer, and a tap forges it (it asks first). Under the row: what the next tools open and cost.
  // v2.9.0 (I-40): the next tools can only be forged once you reach their layer (the last board above it cleared); before that they say
  // what they're needed for.
  { const rowT=document.createElement('div'); rowT.className='toolrow'; rowT.setAttribute('aria-label','Your tools');
    const nx=t+1<TOOLS.length?t+1:-1, reached=nx>0&&isDone(Z_START[nx]-1), nc=nx>0?tcost(nx):null;
    TOOLS.forEach((T0,k)=>{ const w=document.createElement('button'); w.type='button'; w.dataset.tier=k;
      w.className='tt'+(k<=t?' have':'')+(k===t?' cur':'')+(k===nx?' next':'')+(k===nx&&reached&&canAfford({cost:nc})?' ready':'');
      const c=document.createElement('canvas'); c.width=c.height=T; c.getContext('2d').drawImage(ITEM['tool_'+T0.id],0,0);
      const nm=document.createElement('span'); nm.className='tn'; nm.textContent=T0.short.replace(' Alloy','');
      const tag=document.createElement('span'); tag.className='tg'; tag.textContent=k===t?'Current':k===nx?'Next':k<t?'Forged':'';
      w.append(c,nm,tag); w.setAttribute('aria-label',`${T0.name}${k===t?', your current tools':k<t?', forged':k===nx?(reached?', next: tap to forge':`, next: needed for ${ZONES[nx].name}`):', not forged yet'}`);
      w.onclick=()=>{ if(k===nx&&!reached) say(T0.name,`Needed for ${ZONES[nx].name}. Clear the last board of ${ZONES[nx-1].name} first, then forge them here.`); else if(k===nx) tryMake('Forge',T0.name,nc,()=>forgeTool(nx,true)); else if(k<=t) say(T0.name,k===t?`Your current tools. ${k<TOOLS.length-1?`Good down to the end of ${ZONES[k].name}.`:'Strong enough for every layer.'}`:'You forged these earlier.'); else say(T0.name,`Forge ${TOOLS[nx].name} first.`); };
      rowT.append(w); });
    body.append(rowT);
    const info=document.createElement('div'); info.className='toolinfo';
    if(nx>0){ const p=document.createElement('div'); p.innerHTML=`<b></b> <span></span>`; p.querySelector('b').textContent=`Next: ${TOOLS[nx].name}`; p.querySelector('span').textContent=reached?`· opens ${ZONES[nx].name}`:`· needed for ${ZONES[nx].name}`; info.append(p,costChips(nc)); }
    else info.textContent='Your tools are strong enough for every layer.';
    body.append(info); }
  // 3.0.0 (F-23): the Workbench and the Brewing table are built here, under the tools; each unlocks its section below
  for(const [id,icon] of [['bench',benchIcon],['table',brewIcon]]) if(!wk()[id]){ const w=WORKSHOP[id]; body.append(craftRow(icon,w.name,w.desc,w.cost,()=>tryMake('Build',w.name,w.cost,()=>buildWorkshop(id)),id,true)); }
  // mining equipment and potions fold open one at a time, so Craft never needs scrolling
  const sec=(id,title,needs,list,verb)=>{ const open=craftOpen===id, locked=!wk()[needs], W=WORKSHOP[needs];
    const hd=document.createElement('button'); hd.type='button'; hd.className='csec'+(open?' open':'')+(locked?' locked':''); hd.dataset.sec=id; hd.setAttribute('aria-expanded',String(open));
    hd.innerHTML='<span></span><em></em>'; hd.querySelector('span').textContent=title; hd.querySelector('em').textContent=locked?`Needs the ${W.name}`:open?'▾':'▸';
    hd.onclick=()=>{ craftOpen=open?null:id; renderCraft(); }; body.append(hd);
    if(open) list.forEach(rc=>{ const row=craftRow(SPR[rc.m]||TEX[rc.m],MATS[rc.m].name,rc.desc,rc.cost,()=>{ if(locked){ say(`Build the ${W.name} first`,`${W.desc} Build it just above, under your tools.`); return; } tryMake(verb,MATS[rc.m].name,rc.cost,()=>smelt(rc),true); },rc.m,true);
      if(locked) row.classList.add('off'); body.append(row); }); };
  sec('equip','MINING EQUIPMENT','bench',RECIPES.filter(r=>r.kind==='equip'),'Craft');
  sec('potion','POTIONS','table',RECIPES.filter(r=>r.kind==='potion'),'Brew');
  body.scrollTop=top;
}
function closeBeltPop(){ const p=$('beltPop'); if(p) p.remove(); }
function beltPop(i,html){
  closeBeltPop(); const slot=document.querySelector(`#craftBeltSlots [data-i="${i}"],#craftBeltSlots [data-slot="${i}"]`), panel=$('craftPanel').querySelector('.panel'); if(!slot) return null;
  const pop=document.createElement('div'); pop.id='beltPop'; pop.className='spop'; pop.innerHTML=html; panel.append(pop);
  const r=slot.getBoundingClientRect(), pr=panel.getBoundingClientRect(), w=Math.min(250,pr.width-24), left=Math.max(12,Math.min(pr.width-w-12,r.left-pr.left+r.width/2-w/2));
  pop.style.width=w+'px'; pop.style.left=left+'px'; pop.style.top=(r.bottom-pr.top+12)+'px'; pop.style.setProperty('--ax',(r.left-pr.left+r.width/2-left-7)+'px'); return pop;
}
function beltTap(i){
  const cap=beltCap();
  if(i>=cap){ beltSel=-1; beltSlots($('craftBeltSlots'),'craft');
    const w=WORKSHOP['belt'+(i+1)], prevLocked=w.needs&&!wk()[w.needs];
    const pop=beltPop(i,`<div class="nm"></div><div class="ds"></div>`); if(!pop) return; pop.querySelector('.nm').textContent=w.name; pop.querySelector('.ds').textContent=prevLocked?'Unlock belt slot 2 first.':w.desc;
    if(!prevLocked){ const got=runStarGot(), sp=document.createElement('div'); sp.className='cost starcost'+(got<w.stars?' short':''); sp.textContent=`★ ${Math.min(got,w.stars)}/${w.stars} stars this run`; pop.append(sp);
      const b=document.createElement('button'); b.type='button'; b.className='go'; b.id='beltUnlock';
      const can=canBuild(w); b.textContent=can?'Unlock':`Earn ${w.stars-got} more star${w.stars-got===1?'':'s'}`; b.disabled=!can; b.onclick=async()=>{ closeBeltPop(); if(await ask(`Unlock ${w.name.toLowerCase()}?`,`You've earned ${got} stars this run. Stars aren't spent.`,'Yes','No')) buildWorkshop(w.id); }; pop.append(b); }
    return; }
  if(beltSel>=0){ if(beltSel!==i){ const a=specials[beltSel]; specials[beltSel]=specials[i]; specials[i]=a; saveProfile(); A.track('belt_move',{from:beltSel,to:i}); SND.belt(); }
    beltSel=-1; closeBeltPop(); renderBelt(); return; }
  if(!specials[i]) return;
  beltSel=i; beltSlots($('craftBeltSlots'),'craft'); const m=specials[i];
  const pop=beltPop(i,`<div class="nm"></div><div class="ds">Tap another slot to move it.</div><button type="button" class="alt" id="beltDrop">Drop</button>`); if(!pop) return;
  pop.querySelector('.nm').textContent=MATS[m].name;
  $('beltDrop').onclick=async()=>{ closeBeltPop(); const idx=beltSel; beltSel=-1; if(await ask(`Drop the ${MATS[m].name}?`,'It is gone for good: its ore is not refunded.','Drop','Keep')){ dockRemove(idx); saveProfile(); A.track('belt_drop',{m}); } renderBelt(); };
}
function buildWorkshop(id){
  const w=WORKSHOP[id]; if(!w||wk()[id]||(w.needs&&!wk()[w.needs])||!canBuild(w)) return;
  Object.entries(w.cost).forEach(([k,v])=>bank[k]-=v); wk()[id]=1; saveDay(); fitDock(); saveProfile();
  A.track('workshop_built',{id,day:dayState.days,idx:level-1}); life.seen['ws_'+id]=true;
  updateStash(Object.keys(w.cost)); renderBelt(); refreshCraft(); if(Object.keys(w.cost).length) spent(`${w.name} built`,w.cost);
  SND.build();
  if(id==='table'){ craftOpen='potion'; renderCraft(); toast(`Brewing table built! Brew potions here, then tap one on your belt during a board to drink it: it lasts ${POTION_MOVES} placements.`,5200); }
  else if(id==='bench'){ craftOpen='equip'; renderCraft(); toast('Workbench built! Make mining equipment here, then drag it onto a board from your belt.',5200); }
  else showCombo(w.name+' unlocked!');
}
function refreshCraft(){ if(!$('craftPanel').hidden) renderCraft(); }
// after making something: what it cost, in words, and the spent counts pulse in Craft's stash (v2.6.1: spending used to be invisible)
function spent(what,cost){ toast(`${what}: −${sortedEntries(cost).map(([k,v])=>`${v} ${DROPS[k][0].toLowerCase()}`).join(', −')}`,2600);
  Object.keys(cost).forEach(k=>{ const e=document.querySelector(`#craftStash [data-k="${k}"]`); if(e){ e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }); }
const tool=()=>dayState.tool||0;
const tcost=tier=>toolCost(tier,MOD());
function forgeTool(tier,moment){
  if(tier!==tool()+1) return; const cost=tcost(tier); if(!canAfford({cost})) return;
  Object.entries(cost).forEach(([k,v])=>bank[k]-=v); dayState.tool=tier;
  life.seen['tool_'+TOOLS[tier].id]=true; saveDay(); saveProfile(); updateStash(Object.keys(cost));
  A.track('tool_forged',{tier,tool:TOOLS[tier].id,day:dayState.days});
  refreshCraft(); if(curScreen==='map') buildMap();
  if(moment) forgeMoment(tier); else { SND.forge(); spent(`${TOOLS[tier].name} forged`,cost); }
}
// v2.9.0 (I-40): forging is a moment: Craft closes, the screen dims, the anvil rings three times, the new tools rise with their name,
// then the layer they open is announced; Dig down returns to the map, scrolled to that layer's first board.
function forgeMoment(tier){
  const el=$('forgeMoment'), T0=TOOLS[tier], z=ZONES[Math.min(tier,ZONES.length-1)];
  $('craftPanel').hidden=true; $('nodeCard').hidden=true;
  const c=$('fmTool'), x=c.getContext('2d'); x.clearRect(0,0,c.width,c.height); x.drawImage(ITEM['tool_'+T0.id],0,0);
  $('fmTitle').textContent=`${T0.name} forged!`; $('fmSub').textContent=`${z.name} is open.`;
  el.classList.remove('lit','open'); el.hidden=false; void el.offsetWidth; el.classList.add('lit');
  SND.forge(); buzz([30,40,30,40,60]);
  [0,200,400].forEach(ms=>setTimeout(()=>{ const r=c.getBoundingClientRect(); spawnFxParts('spark',r.left+r.width/2,r.top+r.height*.75,REDUCE?3:14,['#fff3c4','#ffd23f','#ff9a1f']); },REDUCE?0:ms));
  setTimeout(()=>{ el.classList.add('open'); $('fmGo').focus(); },REDUCE?150:900);
  A.track('forge_moment',{tier});
}
$('fmGo').onclick=()=>{ $('forgeMoment').hidden=true; showMap({}); };
function openCraft(focus){ if(busy&&curScreen==='game') return; beltSel=-1; { const rc=RECIPES.find(r=>r.m===focus); if(rc) craftOpen=rc.kind; } $('nodeCard').hidden=true; closeZonePop(); $('craftPanel').hidden=false; renderCraft(); A.track('craft_open',{curScreen});
  if(focus){ const r=focus==='tool'?document.querySelector('#craftBody .tt.next'):document.querySelector(`#craftBody [data-id="${focus}"]`); if(r){ r.scrollIntoView({block:'nearest'}); r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); } }
  tipOnce('craft',()=>toast('Tap anything to make it. What you make goes on your belt, and your belt is all you carry into a board.',5200)); }
$('mapCraft').onclick=()=>openCraft();
$('craftClose').onclick=()=>{ closeBeltPop(); beltSel=-1; $('craftPanel').hidden=true; renderBelt(); if(curScreen==='map') buildMap(); };
$('craftPanel').addEventListener('pointerdown',e=>{ if(e.target.id==='craftPanel') $('craftClose').onclick(); else if(!e.target.closest('#beltPop')&&!e.target.closest('#craftBeltSlots')) { if($('beltPop')){ closeBeltPop(); if(beltSel>=0){ beltSel=-1; beltSlots($('craftBeltSlots'),'craft'); } } } });
function smelt(rc){
  const i=beltFree(); if(!canAfford(rc)||i<0) return;
  A.track('craft',{m:rc.m}); life.specialsCrafted++;
  Object.entries(rc.cost).forEach(([k,v])=>bank[k]-=v);
  specials[i]=rc.m;
  updateStash(Object.keys(rc.cost)); renderBelt(); refreshCraft(); saveProfile(); spent(`${MATS[rc.m].name} made`,rc.cost);
  { const t=document.querySelector(`#craftBeltSlots [data-slot="${i}"]`); if(t) t.classList.add('land'); }
  SND.craft();
}
