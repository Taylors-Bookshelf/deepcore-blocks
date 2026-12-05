// The field guide (the info panel), block names and tips, and using specials on the board: Star Drill, Blast Charge, Sledgehammer.
// ---------- field guide (the info panel): content is generated from the game's own tables so the numbers never go stale ----------
const RARITY={ coal:'Common', copper:'Common', ruby:'Unusual', iron:'Unusual', gold:'Rare', emerald:'Rare', diamond:'Rare' };
const BASE_INFO=[['dirt','Topsoil','dirt'],['wood','Wood','log'],['stone','Limestone','stone'],['deep','Slate','deep'],['granite','Granite','granite'],['obsidian','Basalt','obsidian'],['ember','Magmastone','ember'],['crust','Crust rock','crust']];   // v2.7.0: the names the game uses (were old placeholder names)
function craftList(){ return [...RECIPES.map(r=>({name:MATS[r.m].name,cost:r.cost,mat:r.m,desc:r.desc})), ...Object.values(WORKSHOP).map(w=>({name:w.name,cost:w.cost,stars:w.stars,icon:w.id==='table'?brewIcon:w.id==='bench'?benchIcon:anvilIcon,desc:w.desc})), ...TOOLS.slice(1).map((t,i)=>({name:t.name,cost:t.cost,item:'tool_'+t.id,desc:`Opens ${ZONES[i+1].name}.`}))]; }
function zonesFor(k){
  const names=ZONES.filter(z=>{ const mixes=z.mixes.some(m=>Object.keys(m).includes(k==='wood'?'log':k)); return mixes||z.ores.includes(k)||(z.gems&&z.gems[k]); }).map(z=>z.name);
  return names.length>3 ? names[0]+' to '+names[names.length-1] : names.join(', ');
}
function usesOf(k){ const u=craftList().filter(c=>c.cost[k]).map(c=>c.name); return u.length?'Used for: '+u.join(', '):'Not used for crafting yet'; }
function infoEl(tag,text,cls){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!==undefined) e.textContent=text; return e; }
function infoList(items){ const u=infoEl('ul'); items.forEach(t=>u.append(infoEl('li',t))); return u; }
function resRow(cv,name,rarity,pts,line1,line2){
  const row=infoEl('div',undefined,'irow'); row.append(cv); const d=infoEl('div');
  const nm=infoEl('div',name,'nm'); if(rarity){ nm.append(infoEl('span',rarity,'rar '+rarity)); } d.append(nm,infoEl('div',line1,'meta')); if(line2) d.append(infoEl('div',line2,'meta')); row.append(d); return row;
}
// v2.7.0: what each block is, in words (tap a block on the board; the pause card's legend)
function blockName(m){ if(!m) return ''; if(m==='grass') return 'Topsoil'; if(m==='log') return 'Wood'; return (MATS[m]&&MATS[m].name)||(DROPS[m]&&DROPS[m][0])||m; }
function blockWhat(m){ const M=MATS[m]; if(!M) return ''; if(m==='log') return 'Wood: kept in your haul. '+usesOf('wood')+'.';
  if(M.kind==='ore'||M.kind==='gem') return `${M.kind==='gem'?'A gem':'Ore'}: clear its line to mine it into your haul. ${usesOf(M.drop)}.`;
  if(m==='fossil') return 'A rare find: clear its line for a pile of bones.'; if(m==='treasure') return 'A rare find: clear its line for a haul of ore or gems.';
  if(M.kind==='special') return 'A special.'; return 'Plain rock: clear its line to make room. It is not kept.'; }
function iconOf(src){ const cv=document.createElement('canvas'); cv.width=cv.height=T; cv.getContext('2d').drawImage(src,0,0); return cv; }
const INFO_TABS={
  Play(b){
    { const rb=document.createElement('button'); rb.type='button'; rb.id='guideTutor'; rb.className='go'; rb.textContent='Replay the tutorial'; rb.onclick=()=>replayTutorial(); b.append(rb); }
    b.append(infoEl('h3','THE GOAL'),infoEl('p',`Drag the three pieces onto the 8×8 board. Fill a whole row or column and it clears, mining every block in it. Each piece you place is replaced at once by the NEXT piece shown above the board, so you can plan ahead. A board has no set number of pieces: score points for stars, and leave whenever you have at least one. Board by board you dig down through seven layers to the Ancient Core at the heart of the world. It takes a couple of weeks of daily play.`));
    b.append(infoEl('h3','LEAVING A BOARD'),infoList([`The mine cart bar under your belt rolls toward the exit as you score and carries the stars you earn. The three markers on its rails are the star lines. Once you have a star it lights up: tap it to leave with your haul.`,`Earn the third star and the board ends there, fully mined.`,`Or keep going for more stars and ore: the longer a board lasts, the more awkward the pieces get. Careless placements cave in fast.`]));
    b.append(infoEl('h3','CAVE-IN'),infoList([`If none of your three pieces fits anywhere, the cave collapses: the board isn't cleared, and the stars and ore you got on it are lost. Haul out with the mine cart before it gets risky.`,`Once per board the cave-in screen offers a Lucky Dodge: tap it to give up half of that board's haul, undo your last placement and keep mining.`,`A Potion of Protection undoes a cave-in for free while it lasts.`]));
    b.append(infoEl('h3','HAULING ORE'),infoList([`Ore, gems and wood you mine on a board show up in the stash strip as a green +number. That's your haul for this board.`,`Leave the board with a star and the haul joins your stash, which you keep for the whole descent. The longer you mine, the more you haul, and the more a cave-in costs.`,`Replaying a board you've already cleared gives ore too, so you can always gather more.`]));
    b.append(infoEl('h3','SCORING'),infoList([`Every block you place scores ${SCORE.block}. Every line you clear scores ${SCORE.line}. Mining ore and gems gives resources, not points.`,`Clear 2, 3 or 4 lines with one piece for a Double (+${SCORE.combo[2]}), Triple (+${SCORE.combo[3]}) or Quad (+${SCORE.combo[4]}).`,`Streak: clear on back-to-back placements. Each clear in the streak after the first adds +${SCORE.streakStep}, up to +${SCORE.streakMax}. One placement that clears nothing dims the streak: clear on the next one to keep it going. Two in a row end it.`,`All Clear (an empty board) adds 5% of the board's 3-star line, and the next pieces are big easy ones.`,`Specials and potions never add or take away points: lines a special clears score like any clear, and what it mines goes into your haul.`,`"Perfect!" means yours was the only placement that kept the whole tray playable; "Great fit!" one of two or three.`,`On Casual, if you cave in twice on the same board, the dealer starts to go easier on you.`]));
    b.append(infoEl('h3','STARS'),infoList([`Your points on a board earn 0 to 3 stars; the star lines rise layer by layer. The three stars next to the score fill up as you score and light up as you earn them.`,`Deep down, stars come from combos and streaks: the blocks and the lines you have to clear anyway are not enough.`,`At the end, CONTINUE banks your haul and stars, or RETRY plays the board again. A retry starts over: that board's haul is not kept. Stars you already earned on a board stay.`,`Each star after the first adds bonus points to your day.`]));
    b.append(infoEl('h3','HINT AND DAILY BOOSTS'),infoList([`Hint, in the top bar, spends coal to show a good move: 5, then 10, then 20 coal on the same board, three at most. It asks first.`,`On Fridays, Saturdays and Sundays, and on some holidays, there's a daily boost: a little more ore, gems, Fossils or Buried Treasure. It's shown on the home screen and on each board's card.`]));
    b.append(infoEl('h3','HOW TO GET BETTER'),infoList([`Look at all three pieces before you place any. Plan the order.`,`Keep one row and one column mostly open so long bars still fit.`,`Avoid sealing off single empty cells or tiny pockets; they can only be filled by a matching piece, if one ever comes.`,`Build rows and columns up to one piece away from full, then finish several at once for a combo.`,`Gold glow under your piece means the drop will clear a line.`,`Save your belt for tight spots, not to pad your score.`]));
    b.append(infoEl('h3','EVERY DAY COUNTS'),infoList([`Clear at least one board each day (Pacific time) to keep your depth.`,`Miss a whole day and the cave settles: you drop back to your layer's camp (its first board, once you've cleared it). Your tools and stash are always kept.`,`Each day also brings a new twist.`]));
  },
  Resources(b){
    b.append(infoEl('p',`Ore and gems go into your stash, which pays for crafting. Mining gives resources, not points.`));
    b.append(infoEl('h3','ORE AND GEMS'));
    [...Object.keys(ORES),'emerald','diamond'].sort((a,c)=>VAL[a]-VAL[c]).forEach(k=>b.append(resRow(iconOf(ITEM[k]),DROPS[k][0],RARITY[k],VAL[k],usesOf(k),'Found in: '+zonesFor(k))));
    b.append(infoEl('h3','ROCK AND EARTH'));
    BASE_INFO.forEach(([d,name,m])=>b.append(resRow(iconOf(TEX[m]),name,'Common',VAL[m],d==='wood'?usesOf('wood'):'Plain rock: clear it to make room. It is not kept.','Found in: '+zonesFor(d==='wood'?'wood':d))));
  },
  Crafting(b){
    b.append(infoEl('h3','CRAFT'),infoEl('p',`Everything is made in Craft, on the map (the Craft button at the end of your belt): tools, mining equipment and potions. Tap a row to make it; it asks first.`));
    b.append(infoEl('h3','YOUR BELT'),infoList([`What you make goes on your belt, and your belt is all you carry into a board: nothing can be made during a board.`,`You start with one belt slot, shared by equipment and potions. Belt slots 2 and 3 open with the stars you earn this run (${WORKSHOP.belt2.stars} and ${WORKSHOP.belt3.stars}): tap the glowing locked slot in Craft. Stars aren't spent.`,`In Craft, tap an item on your belt and then another slot to move it, or Drop it to make room.`,`Build the Workbench (${Object.entries(WORKSHOP.bench.cost).map(([k,v])=>`${v} ${DROPS[k][0].toLowerCase()}`).join(', ')}) to make mining equipment, and the Brewing table (${Object.entries(WORKSHOP.table.cost).map(([k,v])=>`${v} ${DROPS[k][0].toLowerCase()}`).join(', ')}) to brew potions. Both are built in Craft, under your tools.`,`On a board: drag a Star Drill to an edge of the board to mine a whole row or column (top or bottom edge for a column, left or right edge for a row), a Blast Charge onto the board to mine the 3×3 patch under it, a Sledgehammer onto a column to drop it and its two neighbours to the bottom (then full rows clear), or a Matter Extractor onto a block to pull every ore and gem joined to it into your haul. Tap a potion to drink it: it lasts ${POTION_MOVES} placements.`]));
    b.append(infoEl('h3','WHAT YOU CAN CRAFT'));
    // v2.9.4 (B-29): belt slots open with stars, not resources, so their row says so instead of an empty cost
    craftList().forEach(c=>{ const row=infoEl('div',undefined,'irow'); row.append(iconOf(c.icon||(c.item?ITEM[c.item]:(SPR[c.mat]||TEX[c.mat])))); const d=infoEl('div'); d.append(infoEl('div',c.name,'nm'),infoEl('div',c.desc,'meta'),
      infoEl('div',c.stars?`Opens with ${c.stars} stars this run`:'Costs: '+Object.entries(c.cost).map(([k,v])=>`${v} ${DROPS[k][0]}`).join(', '),'meta')); row.append(d); b.append(row); });
    b.append(infoEl('h3','TOOLS'),infoList([`Each layer is harder rock and needs better tools: branch tools for the Forest, then bone (from bones in the dirt), copper (Limestone), iron (Slate), steel (iron and coal from Granite) and diamond-tipped (meteorite and diamonds from Basalt).`,`Short of something? Replay boards you have already cleared: replays give ore too.`,`Each layer's 8 boards rarely give quite enough for the next tools on their own: replay a few cleared boards to make up the rest.`]));
    b.append(infoEl('h3','THE ANCIENT CORE'),infoList([`Below the Crust lies the Core: one piece, one spot. What happens next is for you to find out.`]));
    b.append(infoEl('h3','WHY IT HELPS'),infoList([`The Star Drill, Blast Charge, Sledgehammer and Matter Extractor rescue a crowded board or pull out ore. What they break is mined into your haul; they score no points themselves.`,`Potion of Protection: for ${POTION_MOVES} placements, a cave-in undoes your last move and deals fresh pieces, and you keep your haul. Drink it before you get stuck.`,`Potion of Fortune: for ${POTION_MOVES} placements the dealer favours pieces that fill gaps and clear lines, deals fewer awkward ones, and Fossils and Buried Treasure turn up twice as often.`,`Potion of Sight: for ${POTION_MOVES} placements you see the next 2 pieces.`,`Potion of Gravity: for ${POTION_MOVES} placements, each placement has a ${Math.round(GRAVITY_CHANCE*100)}% chance to mine the piece and every block touching it at once.`]));
  },
  Specials(b){
    b.append(infoEl('p',`These appear on their own inside pieces, now and then, more often the deeper you go. You can't craft them. When the line they sit in clears, they pay out resources (no points).`));
    [['fossil','Fossil',`A big find: ${FOSSIL_BONE[0]} to ${FOSSIL_BONE[1]} bones. Below the Forest, Fossils are the only source of bone for potions.`],['treasure','Buried Treasure',`A haul of ore or gems, with a better chance of gems the deeper you are.`]].forEach(([m,name,desc])=>{
      const row=infoEl('div',undefined,'irow'); row.append(iconOf(TEX[m])); const d=infoEl('div'); d.append(infoEl('div',name,'nm'),infoEl('div',desc,'meta')); d.firstChild.append(infoEl('span','Special','rar Special')); row.append(d); b.append(row); });
    b.append(infoEl('p',`Specials glow so you can spot them. Try to clear their line quickly.`));
  },
};
function renderInfo(tab){
  const tabs=$('infoTabs'); tabs.innerHTML='';
  Object.keys(INFO_TABS).forEach(t=>{ const bt=document.createElement('button'); bt.type='button'; bt.textContent=t; bt.setAttribute('role','tab'); bt.setAttribute('aria-selected',t===tab); bt.onclick=()=>{ A.track('info_tab',{tab:t}); renderInfo(t); }; tabs.append(bt); });
  const body=$('infoBody'); body.innerHTML=''; body.scrollTop=0; INFO_TABS[tab](body);
}
$('infoBtn').onclick=()=>{ if(busy) return; renderInfo('Play'); $('info').hidden=false; A.track('info_open'); };
$('infoClose').onclick=()=>{ $('info').hidden=true; };
$('info').addEventListener('pointerdown',e=>{ if(e.target.id==='info') $('info').hidden=true; });
const uiOpen=()=>curScreen!=='game' || !$('info').hidden || !$('sheetScrim').hidden || !$('askScrim').hidden;

// drag a crafted special straight onto the board: a Blast Charge blows up the 3×3 patch under your finger, a Sledgehammer shakes the board
let spDrag=null, spAim=null;
function startSpecialDrag(e,m,idx){
  if(over||busy||uiOpen()||specials[idx]!==m) return;
  e.preventDefault(); unlockAudio();
  spDrag={m,idx,touch:e.pointerType!=='mouse'};
  const s=Math.round(cell*.9); ghost.width=s*dpr; ghost.height=s*dpr; ghost.style.width=s+'px'; ghost.style.height=s+'px';
  gx.setTransform(dpr,0,0,dpr,0,0); gx.imageSmoothingEnabled=false; gx.clearRect(0,0,s,s); gx.drawImage(SPR[m]||TEX[m],0,0,s,s);
  ghost.hidden=false; moveSpecialDrag(e);
}
const boardCellAt=(x,y)=>{ const B=boardC.getBoundingClientRect(); const c=Math.floor((x-B.left)/cell), r=Math.floor((y-B.top)/cell); return (r>=0&&c>=0&&r<N&&c<N)?{r,c}:null; };
// v2.7.0: tap a block on the board to see what it is ("Is this slate or granite?")
let blockTipT=0;
function showBlockTip(r,c){ const m=grid&&grid[r]&&grid[r][c]; let tip=$('blockTip'); if(!tip){ tip=document.createElement('div'); tip.id='blockTip'; tip.setAttribute('role','status'); document.body.append(tip); }
  if(!m){ tip.hidden=true; return; } const B=boardC.getBoundingClientRect(), x=B.left+(c+.5)*cell, y=B.top+r*cell;
  tip.innerHTML='<b></b><span></span>'; tip.querySelector('b').textContent=blockName(m); tip.querySelector('span').textContent=blockWhat(m); tip.hidden=false;
  const w=Math.min(240,innerWidth-24); tip.style.width=w+'px'; tip.style.left=Math.max(12,Math.min(innerWidth-w-12,x-w/2))+'px';
  const h=tip.offsetHeight; tip.style.top=(y-h-8>8?y-h-8:y+cell+8)+'px'; clearTimeout(blockTipT); blockTipT=setTimeout(()=>{ tip.hidden=true; },2600);
  A.track('block_tip',{m}); }
boardC.addEventListener('click',e=>{ if(drag||spDrag||busy&&!over||curScreen!=='game') return; const at=boardCellAt(e.clientX,e.clientY); if(at) showBlockTip(at.r,at.c); });
document.addEventListener('pointerdown',e=>{ const t=$('blockTip'); if(t&&!t.hidden&&e.target!==boardC) t.hidden=true; },true);
function moveSpecialDrag(e){
  if(!spDrag) return;
  const s=Math.round(cell*.9), lift=spDrag.touch?cell*1.2:0;
  ghost.style.transform=`translate(${e.clientX-s/2}px,${e.clientY-s/2-lift}px)`;
  spDrag.x=e.clientX; spDrag.y=e.clientY-lift;
  const at=spDrag.m==='drill'?drillLineAt(spDrag.x,spDrag.y):boardCellAt(spDrag.x,spDrag.y); spAim=at?{...at,m:spDrag.m}:null;
}
// the Star Drill goes on an edge of the board (F-16): the edge nearest your finger picks the line, top or bottom for a column, left or right
// for a row. It works from just outside the board or from its outer two rings, never from the middle.
function drillLineAt(x,y){ const B=boardC.getBoundingClientRect(), m=cell*1.6, band=cell*2;
  if(x<B.left-m||x>B.right+m||y<B.top-m||y>B.bottom+m) return null;
  const d={top:y-B.top,bottom:B.bottom-y,left:x-B.left,right:B.right-x}, side=Object.keys(d).reduce((a,b)=>d[a]<=d[b]?a:b);
  if(d[side]>band) return null;
  const col=Math.max(0,Math.min(N-1,Math.floor((x-B.left)/cell))), row=Math.max(0,Math.min(N-1,Math.floor((y-B.top)/cell)));
  return side==='top'||side==='bottom'?{line:'col',k:col,side}:{line:'row',k:row,side}; }
function endSpecialDrag(){
  if(!spDrag) return; const d=spDrag; spDrag=null; ghost.hidden=true; spAim=null;
  const at=d.m==='drill'?drillLineAt(d.x,d.y):boardCellAt(d.x,d.y); if(!at||over||busy){ if(d.m==='drill'&&!at&&!over&&!busy) tipOnce('drillEdge',()=>toast('Drop the Star Drill on an edge of the board: top or bottom for a column, left or right for a row.',4800)); return; }
  if(d.m==='sledgehammer'&&!hammerBand(at.c).some(([r,c])=>grid[r][c])){ showCombo('Nothing to drop there'); return; }
  if(d.m==='extractor'&&!extractorCluster(at.r,at.c).length){ showCombo('No ore or gems joined to that block'); return; }
  if(d.m==='drill'&&!Array.from({length:N},(_,j)=>at.line==='row'?grid[at.k][j]:grid[j][at.k]).some(Boolean)){ showCombo('Nothing to drill there'); return; }
  dockRemove(d.idx); renderBelt(); A.track('special_used',{m:d.m,r:at.r??null,c:at.c??null,line:at.line||null,k:at.k??null,idx:level-1});
  if(d.m==='drill') useDrill(at.line,at.k); else useSpecial(d.m,at.r,at.c);
}
async function useSpecial(m,r,c){
  busy=true; skipFlag=false; undo=null; life.seen[m]=true;
  if(m==='blast'){
    const ctx=mineCtx(), hit=[]; if(grid[r][c]&&MATS[grid[r][c]].kind!=='special') mineCell(r,c,ctx); flushCtx(ctx);
    grid[r][c]='blast'; await detonate(r,c,hit);
    for(const sp of hit){ showSkip(); await skippable(playSpecial(sp)); }
    showSkip(); await skippable(playSplash('Blast Charge','Mined the blocks around it','blast'));
    if(grid.every(row=>row.every(v=>!v))){ const ac=allClearBonus(); score+=ac; bigNext=3; showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300); }
  } else if(m==='sledgehammer'){
    // 3.0.0 (F-24): every block in the 3-column band drops to the bottom of its column, then full lines clear and score like any clear
    const mv=[], tset=new Set();
    for(const cc of [...new Set(hammerBand(c).map(([,x])=>x))]){ let dst=N-1;
      for(let rr=N-1;rr>=0;rr--){ const v=grid[rr][cc]; if(!v) continue; if(rr!==dst){ grid[dst][cc]=v; grid[rr][cc]=null; mv.push({m:v,fr:rr,fc:cc,tr:dst,tc:cc,lift:.15}); } tset.add(dst*N+cc); dst--; } }
    if(mv.length) scrAnim={moves:mv,targets:tset,t0:performance.now(),D:REDUCE?250:600};
    shake(true); SND.sledge(); await skippable(REDUCE?280:650);
    const {rows,cols}=linesNow(), n=rows.length+cols.length;
    if(n){ const kill=new Set(), ctx=mineCtx(), hit=[], blasts=[]; rows.forEach(y=>{ for(let x=0;x<N;x++) kill.add(y*N+x); }); cols.forEach(x=>{ for(let y=0;y<N;y++) kill.add(y*N+x); });
      kill.forEach(k=>{ const y=Math.floor(k/N), x=k%N, mm=grid[y][x]; if(!mm) return; if(mm==='blast'){ blasts.push([y,x]); return; } if(MATS[mm].kind==='special'){ hit.push(specialHit(mm,y,x,ctx)); return; } mineCell(y,x,ctx); });
      score+=placePoints(0,n,0,false).total; flushCtx(ctx); showCombo(n>1?`${lineName(n)}`:'Line cleared');
      for(const [y,x] of blasts) if(grid[y][x]==='blast') await detonate(y,x,hit);
      for(const sp of hit){ showSkip(); await skippable(playSpecial(sp)); } }
    showSkip(); await skippable(playSplash('Sledgehammer',n?'The band dropped and cleared':'The band dropped','sledgehammer'));
    if(grid.every(row=>row.every(v=>!v))){ const ac=allClearBonus(); score+=ac; bigNext=3; showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300); }
  } else if(m==='extractor'){
    // 3.0.0 (F-24): every ore, gem and special in the group of blocks joined to this one (by edges) goes into the haul; rock stays
    const cl=extractorCluster(r,c), ctx=mineCtx(), hit=[]; SND.find();
    for(const [y,x] of cl){ const mm=grid[y][x]; if(MATS[mm].kind==='special') hit.push(specialHit(mm,y,x,ctx)); else mineCell(y,x,ctx); }
    flushCtx(ctx); for(const sp of hit){ showSkip(); await skippable(playSpecial(sp)); }
    showSkip(); await skippable(playSplash('Matter Extractor',`Pulled ${cl.length} into your haul`,'extractor'));
    if(grid.every(row=>row.every(v=>!v))){ const ac=allClearBonus(); score+=ac; bigNext=3; showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300); }
  }
  busy=false; $('skipHint').hidden=true; skipFlag=false;
  updateHUD(); drawTray(); updateHintBtn();
  if(starAt().length&&starsNow()>=3){ reachTarget(); saveBoard(); saveProfile(); return; }
  if(pieces.every(q=>!q||!canPlaceAnywhere(q))) gameOver();
  saveBoard(); saveProfile();
}
// the Sledgehammer's band: the column under the finger and its two neighbours (kept on the board at the edges)
function hammerBand(c){ const c0=Math.max(0,Math.min(N-3,c-1)), out=[]; for(let x=c0;x<c0+3;x++) for(let y=0;y<N;y++) out.push([y,x]); return out; }
// the Matter Extractor's pull: the blocks joined to (r,c) by edges (an empty cell or a diagonal breaks the chain), keeping only ore, gems
// and specials found on boards (a Blast Charge stays put)
function extractorCluster(r,c){
  if(!grid[r]||!grid[r][c]) return []; const seen=new Set([r*N+c]), st=[[r,c]], out=[];
  while(st.length){ const [y,x]=st.pop(), m=grid[y][x], k=MATS[m].kind; if((k==='ore'||k==='gem'||(k==='special'&&m!=='blast'))) out.push([y,x]);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const Y=y+a, X=x+b; if(Y<0||X<0||Y>=N||X>=N||!grid[Y][X]||seen.has(Y*N+X)) return; seen.add(Y*N+X); st.push([Y,X]); }); }
  return out; }
// the Star Drill: every block in the line is mined into your haul; specials in it go off as they would in a clear
async function useDrill(line,k){
  busy=true; skipFlag=false; undo=null; life.seen.drill=true;
  const cells=Array.from({length:N},(_,j)=>line==='row'?[k,j]:[j,k]), ctx=mineCtx(), hit=[], blasts=[];
  for(const [r,c] of cells){ const [sx,sy]=cellScreen(r,c); spawnFxParts('spark',sx,sy,REDUCE?1:3,['#ffffff','#e8ecf2','#ffd23f']); }
  SND.drill(); shake(false);
  for(const [r,c] of cells){ const m=grid[r][c]; if(!m) continue; if(m==='blast'){ blasts.push([r,c]); continue; } if(MATS[m].kind==='special'){ hit.push(specialHit(m,r,c,ctx)); continue; } mineCell(r,c,ctx); }
  flushCtx(ctx);
  for(const [r,c] of blasts) if(grid[r][c]==='blast') await detonate(r,c,hit);
  for(const sp of hit){ showSkip(); await skippable(playSpecial(sp)); if(sp.m==='sledgehammer'){ doShake(); await skippable(REDUCE?400:900); } }
  showSkip(); await skippable(playSplash('Star Drill','Mined the whole line','drill'));
  if(grid.every(row=>row.every(v=>!v))){ const ac=allClearBonus(); score+=ac; bigNext=3; showSkip(); playAllClear(ac); await skippable(REDUCE?600:1300); }
  busy=false; $('skipHint').hidden=true; skipFlag=false;
  updateHUD(); drawTray(); updateHintBtn();
  if(starAt().length&&starsNow()>=3){ reachTarget(); saveBoard(); saveProfile(); return; }
  if(pieces.every(q=>!q||!canPlaceAnywhere(q))) gameOver();
  saveBoard(); saveProfile();
}
window.addEventListener('pointermove',moveSpecialDrag);
window.addEventListener('pointerup',endSpecialDrag); window.addEventListener('pointercancel',endSpecialDrag);
