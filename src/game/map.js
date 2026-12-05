// The world map: the descent drawn as tunnels, board cards, layer pop-overs.
// ---------- world map ----------
// One map per descent (see maps.js): the tunnels are fixed for the run, the surface weather changes every day.
// Boards open one after another; the first board of every layer also needs the right tools.
const isDone=i=>dayState.done.includes(i);
// stars earned in a layer, out of 3 per board (the Ancient Core has none)
function zoneStars(z){ const st=dayState.stars||{}; let got=0; for(let j=0;j<ZONES[z].boards;j++) got+=st[idxOf(z,j)]||0; return {got,max:ZONES[z].core?0:3*ZONES[z].boards}; }
const zoneStarText=z=>{ const s=zoneStars(z); return s.max?`★ ${s.got}/${s.max}`:''; };
const toolOk=i=>tool()>=toolNeeded(zoneOfIdx(i));
const unlocked=i=> i===0 || isDone(i) || (isDone(i-1) && (jOfIdx(i)!==0 || toolOk(i)));
const gateWaiting=i=> i>0 && jOfIdx(i)===0 && !isDone(i) && isDone(i-1) && !toolOk(i);
let MAP=null, mapKey='';
function mapState(){
  let maxY=5.4; MAP.nodes.forEach((n,i)=>{ if((unlocked(i)||gateWaiting(i))&&n.y>maxY) maxY=n.y; });
  return {dug:i=>unlocked(i), maxY, fragments};
}
const MOD=()=>modifierFor(dayState.day);
const curZone=()=>Math.min(ZONES.length-1,zoneOfIdx(Math.min(frontier(),BOARD_COUNT-1)));
// the run's stats in the map's top bar (F-14): stars earned of all there are, and every placement made this run
const runStarMax=()=>ZONES.reduce((a,z)=>a+(z.core?0:3*z.boards),0);
const runStarGot=()=>Object.values(dayState.stars||{}).reduce((a,b)=>a+(b||0),0);
const plStats=()=>dayState.pl||(dayState.pl={t:0,z:{},b:{}});
// v2.9.2 (I-49): the line under the map's belt says whether today is played, or what a missed day would cost, so the drop back
// to camp never feels random. It uses the same rule as settle(): no clear yesterday or today drops the boards after the layer's camp.
function updateMapToday(){ const el=$('mapToday'); if(!el||!dayState) return;
  const f=frontier(); let risk=0, back='';
  if(f<BOARD_COUNT){ const z=zoneOfIdx(f), camp=z>0&&dayState.done.includes(Z_START[z]), start=Z_START[z]+(camp?1:0); risk=dayState.done.filter(i=>i>=start).length; back=boardTag(start); }
  const played=dayState.lastClear===dayState.day;
  el.classList.toggle('warn',!played&&risk>0); el.hidden=!played&&!risk;
  el.textContent=played?'✓ Played today. Your place is safe until tomorrow.':`Clear a board today or drop back to ${back} · ${Meta.resetText()} left`; }
function updateMapDate(){ if(!dayState) return; updateMapToday(); $('runStars').innerHTML=`${runStarGot()}<small>/${runStarMax()}</small>`; $('runPlaced').textContent=plStats().t.toLocaleString();
  $('runStats').setAttribute('aria-label',`This run: ${runStarGot()} of ${runStarMax()} stars, ${plStats().t} placements`); }
// tap a layer's placements chip: its boards, with stars and placements for the cleared ones
function openZonePop(zi,chip){
  closeZonePop(); const z=ZONES[zi], pl=plStats(), pop=document.createElement('div'); pop.id='zonePop'; pop.className='zpop'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label',`${z.name}: boards and placements`);
  const cleared=Array.from({length:z.boards},(_,j)=>isDone(idxOf(zi,j))).filter(Boolean).length, f=frontier();
  const h=document.createElement('h3'); h.textContent=z.name; const sub=document.createElement('div'); sub.className='sub'; sub.innerHTML=`<b>${(pl.z[zi]||0).toLocaleString()}</b> placements so far · ${cleared} of ${z.boards} boards cleared`;
  pop.append(h,sub);
  for(let j=0;j<z.boards;j++){ const i=idxOf(zi,j), row=document.createElement('div'), st=(dayState.stars||{})[i]||0; row.className='zrow';
    const nm=document.createElement('span'); nm.textContent=`Board #${j+1}`; const stars=document.createElement('span'); stars.className='st'; const n=document.createElement('span'); n.className='n';
    if(isDone(i)){ stars.innerHTML='★'.repeat(st)+`<i>${'★'.repeat(3-st)}</i>`; n.textContent=pl.b[i]?pl.b[i].toLocaleString():'—'; }   // a dash: cleared before 2.4.0 counted placements
    else if(i===f&&unlocked(i)){ row.classList.add('cur'); n.textContent='NEXT'; } else { row.classList.add('lk'); n.textContent='—'; }
    row.append(nm,stars,n); pop.append(row); }
  $('map').append(pop); const r=chip.getBoundingClientRect(), top=Math.min(r.bottom+10,innerHeight-pop.offsetHeight-12);
  pop.style.top=Math.max(8,top)+'px'; pop.style.setProperty('--ax',Math.max(16,Math.min(r.left+r.width/2-16-7,pop.offsetWidth-30))+'px'); pop.classList.toggle('noarrow',top<r.bottom+10);
  A.track('zone_stats_open',{zone:zi});
}
function closeZonePop(){ const p=$('zonePop'); if(p) p.remove(); }
document.addEventListener('pointerdown',e=>{ if($('zonePop')&&!e.target.closest('#zonePop')&&!e.target.closest('.zchip')) closeZonePop(); },true);
function depthText(){ const f=frontier(); if(f>=BOARD_COUNT) return 'The Ancient Core'; const z=zoneOfIdx(f); return ZONES[z].core?'The Ancient Core':`${ZONES[z].name} · ${jOfIdx(f)}/${ZONES[z].boards} · ${zoneStarText(z)}`; }
function buildMap(){
  const key=dayState.seed+'|'+dayState.day; if(!MAP||mapKey!==key){ MAP=M.genMap(dayState.seed,dayState.day); mapKey=key; }
  const W=Math.min(window.innerWidth,520), ts=W/10;
  $('mapInner').style.width=W+'px'; $('mapInner').style.height=M.ROWS*ts+'px';
  M.drawMap($('mapCanvas'),ts,MAP,mapState(),TEX,Math.min(dpr,2));   // the map is tall: capped at 2x so phones can hold the canvas
  const nodes=$('mapNodes'); nodes.innerHTML='';
  ZONES.forEach((z,zi)=>{ if(zi>0&&!unlocked(Z_START[zi])&&!gateWaiting(Z_START[zi])) return; const lab=document.createElement('div'); lab.className='zlabel'; lab.textContent=z.name+(zoneStarText(zi)?'  '+zoneStarText(zi):''); lab.style.top=(M.ZONE_TOP[zi]+(zi===0?.4:.3))*ts+'px';
    if(!z.core){ const n=plStats().z[zi]||0, ch=document.createElement('button'); ch.type='button'; ch.className='zchip'; ch.innerHTML=`<b>${n.toLocaleString()}</b>placement${n===1?'':'s'}<span class="chev">›</span>`; ch.setAttribute('aria-label',`${z.name}: ${n} placements. Show its boards`);
      ch.onclick=e=>{ e.stopPropagation(); if($('zonePop')) closeZonePop(); else openZonePop(zi,ch); }; lab.append(document.createElement('br'),ch); }
    nodes.append(lab); });
  const sb=savedBoard(); let current=-1;
  const addNode=(i,pos)=>{ const b=document.createElement('button'); b.type='button'; b.className='node'; b.dataset.i=i; b.style.left=pos.x*ts+'px'; b.style.top=pos.y*ts+'px';
    if(i===CORE_IDX){ b.classList.add('core'); if(!isDone(i)&&current<0) current=i; b.append(iconOf(ITEM.portal)); b.setAttribute('aria-label','The Ancient Core'); }
    else if(gateWaiting(i)){ b.classList.add('gate'); if(current<0) current=i; b.append(iconOf(ITEM['tool_'+TOOLS[toolNeeded(zoneOfIdx(i))].id])); b.setAttribute('aria-label',`Board ${boardLabel(i)}, needs ${TOOLS[toolNeeded(zoneOfIdx(i))].name}`); }
    else { const done=isDone(i); if(done) b.classList.add('done'); else { b.classList.add('open'); if(current<0) current=i; }
      const st=(dayState.stars||{})[i]||0; b.innerHTML=done?`<span class="tag">${boardTag(i)}</span>${st?`<i class="nstars">${'★'.repeat(st)}<em>${'★'.repeat(3-st)}</em></i>`:''}`:`<span class="tag">${boardTag(i)}</span>`; b.setAttribute('aria-label',`Board ${boardTag(i)}${done?`, mined${st?`, ${st} star${st>1?'s':''}`:''}`:''}`); }
    if(sb&&sb.idx===i) b.classList.add('progress'); if(opts_.justDone===i) b.classList.add('fresh');
    b.onclick=()=>openCard(i); nodes.append(b); };
  let opts_=buildMap.opts||{};
  MAP.nodes.forEach((p,i)=>{ if(unlocked(i)||gateWaiting(i)) addNode(i,p); });
  updateMapDate();
  renderBelt();
  $('mapBadge').hidden=!fragments; $('mapBadge').textContent='✦'.repeat(fragments); $('mapBadge').title=`Core fragments: ${fragments}`;
  return {current,sb};
}
function showMap(opts){
  if(curScreen==='game' && pieces && !opts.justDone){ saveBoard(); const dd=levelDef(level), tg=dd.target; A.track('board_leave',{idx:level-1,score,target:tg,pct:tg?Math.round(100*score/tg):0,moves,over,duration_ms:Math.round(performance.now()-boardT0)}); }
  checkDay(); show('map'); $('nodeCard').hidden=true; $('prospector').hidden=true; closeZonePop();
  buildMap.opts=opts; const {current,sb}=buildMap();
  const focusIdx = opts.justDone!==undefined ? Math.min(BOARD_COUNT-1,opts.justDone+1) : (sb?sb.idx:(current<0?Math.min(frontier(),BOARD_COUNT-1):current));
  const fp=MAP.nodes[focusIdx], ts=Math.min(window.innerWidth,520)/10;
  // iOS can leave a scroll area that was hidden unresponsive to taps until it is laid out again: rebuild its scrolling layer each time
  { const sc=$('mapScroll'); sc.style.overflowY='hidden'; void sc.offsetHeight;
    requestAnimationFrame(()=>{ sc.style.overflowY=''; void sc.offsetHeight; sc.scrollTop=Math.max(0,(fp?fp.y:6)*ts - sc.clientHeight/2); }); }
  // one message at a time: a missed day, a camp reached, or a new layer's tools to forge
  if(dayState.notice) setTimeout(()=>{ const n=dayState.notice; dayState.notice=null; saveDay(); mapNotice('missed',n); },500);
  else if(opts.camp) setTimeout(()=>mapNotice('camp',{camp:opts.camp}),600);
  else if(tourPending()) setTimeout(mapTour,700);
  else setTimeout(mapTips,600);
}
// the map's first-time tips: how the descent works, then what to do at the first locked layer
function mapTips(){ if(curScreen!=='map'||!$('prospector').hidden) return;
  const t=tool(), next=TOOLS[Math.min(t+1,TOOLS.length-1)], c=tcost(Math.min(t+1,TOOLS.length-1)), costTxt=Object.entries(c).map(([k,v])=>`${v} ${DROPS[k][0].toLowerCase()}`).join(' and ');
  if(tipOnce('map',()=>mapNotice('tip',{title:'Dig down',text:`Tap the glowing board to play it. Every board you clear digs the mine deeper. Each new layer needs better tools, forged in Craft from what you mine. Craft also makes the equipment and potions you carry on your belt.`,icon:ITEM.tool_branch}))) return;
  const f=frontier(); if(f<BOARD_COUNT&&gateWaiting(f)) tipOnce('gate',()=>mapNotice('tip',{title:`${next.name} needed`,text:`${ZONES[zoneOfIdx(f)].name} is too hard for your tools. Forge ${next.name} for ${costTxt}: tap the locked board, or Craft. Short of something? Replay boards you've cleared: replays give ore.`,icon:ITEM['tool_'+next.id]}));
}
function mapNotice(kind,n){
  const ic=$('pMedal').getContext('2d'); ic.clearRect(0,0,16,16);
  const set=(title,text,icon)=>{ $('pTitle').textContent=title; $('pText').textContent=text; $('pCount').textContent=''; if(icon) ic.drawImage(icon,0,0); $('prospector').hidden=false; };
  if(kind==='missed') set('The cave settled',`You missed a day, so ${n.lost} board${n.lost===1?'':'s'} in ${ZONES[n.zone].name} caved back in${n.camp?' (back to your camp)':''}. Your tools and stash are safe. Clear a board every day to keep your depth.`,ITEM.wood);
  if(kind==='tip') set(n.title,n.text,n.icon);
  if(kind==='camp') set('Camp made',`You made camp at the top of ${ZONES[n.camp].name}. If you miss a day, you'll only drop back to here.`,ITEM.wood);
  SND.notice();
}
$('pOk').onclick=()=>{ $('prospector').hidden=true; };
// v2.9.0 (I-42): starting a board with an empty belt while you could easily craft a special asks first (Open Craft / Play anyway);
// from the Limestone Caves on, at most once a day. "Easily" = you could pay for one special twice over.
function beltNudgeDue(i){ if(zoneOfIdx(i)<1||tut.active||life.beltNudgeDay===dayState.day) return false;
  if(specials.slice(0,beltCap()).some(Boolean)) return false;
  return RECIPES.some(r=>wk()[r.kind==='equip'?'bench':'table']&&Object.entries(r.cost).every(([k,v])=>(bank[k]||0)>=2*v)); }
async function beltNudge(i){ if(!beltNudgeDue(i)) return true; life.beltNudgeDay=dayState.day; saveLife(); A.track('belt_nudge',{idx:i});
  if(await ask('Your belt is empty','Craft a special first? A Star Drill or a Blast Charge can save a board.','Open Craft','Play anyway')){ A.track('belt_nudge_craft',{idx:i}); openCraft(); return false; }
  return true; }
function openCard(i){
  if(i===CORE_IDX&&unlocked(i)){ openCore(); return; }
  // one tap plays the next board (or resumes the one in progress); cleared, locked and gated boards open their card
  { const sb=savedBoard(); if(unlocked(i)&&!isDone(i)&&!gateWaiting(i)&&(!sb||sb.idx===i)){ A.track('board_card_open',{idx:i,label:boardLabel(i),quick:true});
    if(sb){ show('game'); restoreBoard(sb); } else beltNudge(i).then(goOn=>{ if(goOn){ show('game'); clearBoardSave(); startBoard(i); } }); return; } }
  const z=zoneOfIdx(i), def=boardDef(i), card=$('nodeCard'), done=isDone(i), open=unlocked(i), gate=gateWaiting(i), sb=savedBoard();
  A.track('board_card_open',{idx:i,label:boardLabel(i),locked:!open&&!gate,gate,done}); if(!open&&!gate) A.attempt('locked_board',i);
  $('ncZone').textContent=`${def.zoneName} · Board ${boardLabel(i)}`;
  $('ncName').textContent=def.name;
  const g=$('ncGoals'); g.innerHTML='';
  const go=$('ncGo'), note=$('ncNote'); note.textContent=''; go.dataset.gate='';
  if(gate){
    const tier=toolNeeded(z), T0=TOOLS[tier], cost=tcost(tier), tgt=document.createElement('span'); tgt.className='tgt'; tgt.textContent=`Needs ${T0.name}`; g.append(tgt); g.append(costChips(cost));
    const can=canAfford({cost}), prevZ=z-1;
    go.disabled=false; go.textContent='Open Craft'; go.dataset.gate='craft';   // v2.5.0: tools are forged in Craft only, never from the board card
    note.textContent=can?`${ZONES[z].name} is too hard for your ${TOOLS[tool()].short.toLowerCase()} tools. You have what ${T0.name} cost: forge them in Craft.`
      :`${ZONES[z].name} is too hard for your ${TOOLS[tool()].short.toLowerCase()} tools. Forge ${T0.name} in Craft. Short of something? Replay boards in ${ZONES[prevZ].name} (replays give ore).`;
  } else {
    const tgt=document.createElement('span'); tgt.className='tgt'; tgt.textContent=`★ ${def.starAt.map(v=>v.toLocaleString()).join(' / ')}`; g.append(tgt);
    // v2.7.0: how much of each this board gives (from its rate per piece, today's twist included), most first, to help pick boards to farm
    { const rates={...def.orePer}; if(def.base&&def.base.log) rates.wood=1; const tier=v=>v>=.2?['Lots',3]:v>=.08?['Some',2]:v>=.025?['Few',1]:['Rare',0];
      const ab=document.createElement('div'); ab.className='abund'; ab.setAttribute('aria-label','What this board gives');
      Object.entries(rates).sort((a,b)=>b[1]-a[1]||stashOrder(a[0],b[0])).forEach(([res,v])=>{ const [word,n]=tier(v), it=document.createElement('span'); it.className='ab t'+n; it.title=`${DROPS[res][0]}: ${word.toLowerCase()}`;
        const pips=document.createElement('i'); pips.innerHTML='<b></b><b></b><b></b>'; [...pips.children].forEach((p,k)=>p.classList.toggle('on',k<n||(n===0&&k===0)));
        const nm=document.createElement('em'); nm.textContent=word; it.append(iconOf(ITEM[res]),pips,nm); ab.append(it); });
      g.append(ab); }
    if(MOD()){ const tw=document.createElement('span'); tw.className='tgt twist'; tw.textContent=`Today: ${MOD().name}`; tw.title=MOD().desc; g.append(tw); }
    if(!open){ go.disabled=true; go.textContent='Locked'; note.textContent=`Mine board ${boardLabel(i-1)} first.`; }
    else { go.disabled=false; go.textContent=(sb&&sb.idx===i)?'Continue':done?'Mine again':'Mine this board';
      // v2.9.4 (B-24, B-25): the board's best points as its results card showed them (runs from before 2.9.4 have none), and only the stars it earned
      if(done){ const st=Math.min(3,(dayState.stars||{})[i]||0), best=(dayState.boardBest||{})[i];
        note.textContent=['Mined', best?`best ${best.toLocaleString()} points`:'', st?'★'.repeat(st)+'☆'.repeat(3-st):'', 'replays give ore'].filter(Boolean).join(' · '); }
      if(sb&&sb.idx!==i) note.textContent=`Starting this board ends your run on ${boardLabel(sb.idx)}.`; }
  }
  go.onclick=()=>{ $('nodeCard').hidden=true;
    if(gate){ openCraft('tool'); return; }
    const s2=savedBoard();
    if(s2&&s2.idx===i){ show('game'); restoreBoard(s2); return; }
    // v2.9.4 (B-23): starting another board gives up the one in progress and its haul, so it asks first
    const n=s2?Object.values(s2.hand||{}).reduce((a,b)=>a+(b||0),0):0;
    (s2?ask(`Give up board ${boardLabel(s2.idx)}?`,`You have board ${boardLabel(s2.idx)} in progress${n?`, with ${n} resource${n===1?'':'s'} mined on it`:''}. Starting this board ends it${n?' and loses that haul':''}.`,'Start this board','Cancel'):Promise.resolve(true))
      .then(ok=>ok&&beltNudge(i)).then(goOn=>{ if(goOn){ show('game'); clearBoardSave(); startBoard(i); } }); };
  card.hidden=false;
}
