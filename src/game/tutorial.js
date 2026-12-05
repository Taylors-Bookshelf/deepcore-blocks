// The tutorial: the spotlight tour (map, belt, Craft), the hands-on first board 1-1, then the board's parts.
// ---------- the guided tour (v2.5.0): on the first play, the map, the belt and Craft, then board 1-1 hands-on, then the board's parts ----------
// coach(steps): each step spotlights one element ({sel, text, before, after}); Skip asks first. Replayable from the Guide and Settings.
let coachSteps=null, coachI=0, coachEndFn=null;
function coach(steps,onEnd){ coachSteps=steps; coachI=0; coachEndFn=onEnd; $('coach').hidden=false; coachShow(); }
function coachShow(){
  const st=coachSteps[coachI]; if(st.before) st.before();
  $('coachStep').textContent=`${st.group||'TUTORIAL'} · ${coachI+1} OF ${coachSteps.length}`; $('coachText').textContent=st.text; $('coachNext').textContent=st.next||(coachI===coachSteps.length-1?'Done':'Next');
  const place=()=>{ const el=st.sel&&document.querySelector(st.sel), hole=$('coachHole'), card=$('coachCard'); $('coach').classList.toggle('dim',!el);
    // v2.9.4 (B-18): a spotlit part scrolled out of sight (a layer chip far up the map mid-run) is scrolled into the middle first
    if(el){ const sc=el.closest('#mapScroll,#craftBody'); if(sc){ const r0=el.getBoundingClientRect(), s=sc.getBoundingClientRect();
      if(r0.top<s.top+8||r0.bottom>s.bottom-8) sc.scrollTop+=(r0.top+r0.height/2)-(s.top+s.height/2); } }
    if(el){ const r=el.getBoundingClientRect(), pad=6; hole.style.left=(r.left-pad)+'px'; hole.style.top=(r.top-pad)+'px'; hole.style.width=(r.width+2*pad)+'px'; hole.style.height=(r.height+2*pad)+'px';
      const below=r.top+r.height/2<innerHeight/2; card.style.top=below?Math.max(12,Math.min(innerHeight-card.offsetHeight-12,r.bottom+pad+14))+'px':''; card.style.bottom=below?'':Math.max(12,Math.min(innerHeight-card.offsetHeight-12,innerHeight-r.top+pad+14))+'px'; }   // the card (Next, Skip) always stays on screen
    else { card.style.top='50%'; card.style.bottom=''; card.style.transform='translateY(-50%)'; }
    if(el) card.style.transform=''; };
  requestAnimationFrame(()=>requestAnimationFrame(place));
  A.track('tour_step',{group:st.group||'',i:coachI});
}
function coachEnd(skipped){ $('coach').hidden=true; const fn=coachEndFn; coachSteps=null; coachEndFn=null; if(fn) fn(skipped); }
$('coachNext').onclick=()=>{ if(!coachSteps) return; const st=coachSteps[coachI]; if(st.after) st.after(); coachI++; if(coachI>=coachSteps.length) coachEnd(false); else coachShow(); };
$('coachSkip').onclick=async()=>{ if(!coachSteps) return; if(await ask('Skip the tutorial?','You can replay it any time from the Tutorial button on Home or from the Guide.','Skip','Keep going')){ const st=coachSteps[coachI]; if(st.after) st.after(); coachEnd(true); } };
window.addEventListener('resize',()=>{ if(coachSteps) coachShow(); });
// v2.9.2 (B-13): after the phone turns sideways and back, iOS can leave the page scrolled and the map's layers laid out for the old size,
// so taps land far from where the finger is. Once the turn settles: scroll the page back to the top, rebuild the map at the new size
// and its scrolling layer (keeping the scroll position), so what you see and where you tap line up again. On a board, lay it out again.
{ let rt=0; const refit=()=>{ clearTimeout(rt); rt=setTimeout(()=>{ window.scrollTo(0,0); if(curScreen==='game') layout();   // v2.9.4 (B-19): measure the board again once the turn has settled
    if(curScreen!=='map'||!MAP) return;
    const sc=$('mapScroll'), f=sc.scrollHeight?sc.scrollTop/sc.scrollHeight:0; buildMap();
    sc.style.overflowY='hidden'; void sc.offsetHeight; requestAnimationFrame(()=>{ sc.style.overflowY=''; void sc.offsetHeight; sc.scrollTop=f*sc.scrollHeight; }); },250); };
  window.addEventListener('resize',refit); window.addEventListener('orientationchange',refit); }
const tourPending=()=>!life.tutorialDone&&!(life.tips||{}).tour;
function mapTour(){
  if(curScreen!=='map'||coachSteps) return; if(!life.tips) life.tips={}; life.tips.tour=1; life.tips.map=1; life.tips.craft=1; saveLife(); A.track('tutorial_start',{part:'map'});
  const first=()=>'#mapNodes .node[data-i="0"]';   // board F-1, where the tour leads, also when it is replayed mid-run (B-18)
  coach([
    {group:'THE MINE',sel:first(),text:'Welcome to Deepcore! Each circle is a board. Clear boards to dig down through seven layers of rock to the Ancient Core.'},
    {group:'THE MINE',sel:'#runStats',text:'Up here: the stars you have earned this run, and every piece you have placed.'},
    {group:'THE MINE',sel:'.zchip',text:'Each layer counts its placements too. Tap a layer\'s chip to see its boards and their stars.'},
    {group:'YOUR BELT',sel:'#mapBeltSlots',text:'This is your belt: the special items you carry into a board. You start with one slot; more open as you earn stars.'},
    {group:'CRAFT',sel:'#mapCraft',text:'Craft makes everything: better tools to open the next layer, mining equipment and potions. Nothing can be made during a board, so pack your belt first.'},
    {group:'CRAFT',sel:'.toolrow',before:()=>{ if($('craftPanel').hidden) openCraft(); },text:'Your tools: each layer needs the next ones. They cost ore you mine on the boards.'},
    {group:'CRAFT',sel:'#craftBody .ci[data-id="drill"]',text:'Tap any row to make it (it asks first). What you make goes straight onto your belt.',after:()=>{ $('craftClose').onclick(); }},
    {group:'THE MINE',sel:first(),text:'Let\'s dig! Your first board shows you the basics.',next:'Start board 1'},
  ],skipped=>{ if(skipped){ tutorFinish(true); return; } if(curScreen==='map'){ const sb=savedBoard(); show('game'); if(sb&&sb.idx===0) restoreBoard(sb); else { clearBoardSave(); startBoard(0); } } });
}
function boardTour(){
  coach([
    {group:'SCORING',sel:'#goalsBar',text:'Every block placed and every line cleared scores points. Points fill the three stars on the right.'},
    {group:'SCORING',sel:'#nextBox',text:'NEXT is the piece that replaces the one you place. Look at it before you choose: it helps you plan.'},
    {group:'SCORING',sel:'#boardWell',text:'Clear 2, 3 or 4 lines with one piece for a combo, and clear on back-to-back placements for a streak. That is how you reach three stars.'},
    {group:'HAULING',sel:'#stash',text:'Ore and gems you mine are your haul: the green +numbers. They pay for tools and items in Craft.'},
    {group:'HAULING',sel:'#cartBar',text:'Once you have a star the mine cart lights up: tap it to haul out and keep everything. Keep mining for more stars, but the longer a board runs, the trickier the pieces get. If the cave caves in, you lose the board and its haul.'},
    {group:'YOUR BELT',sel:'#dock',text:'Your belt: the items you crafted ride here. Drag a Star Drill to an edge of the board, a Blast Charge or Matter Extractor onto it, or a Sledgehammer onto a column. Tap a potion to drink it.'},
    {group:'HELP',sel:'#hintBtn',text:'Stuck? Hint shows a good move for 5 coal (more for a second or third on the same board). The Guide next to it explains everything, and can replay this tutorial.'},
    {group:'YOUR TURN',sel:null,text:'That\'s it! Score your first star, then tap the mine cart to haul out.',next:'Let\'s go'},
  ],skipped=>tutorFinish(skipped));
}
// replay from the Tutorial button on Home or the Guide: board 1-1 is replayed (any board in progress elsewhere is given up, after asking)
async function replayTutorial(){
  const sb=savedBoard(); if(sb&&sb.idx!==0&&!await ask('Replay the tutorial?',`It plays board 1-1, which ends your board ${boardLabel(sb.idx)} in progress.`,'Replay','Cancel')) return;
  if(sb&&sb.idx!==0) clearBoardSave(); life.tutorialDone=false; if(!life.tips) life.tips={}; life.tips.tour=0; saveLife(); A.track('tutorial_replay');
  $('info').hidden=true; homeView('homeMain'); showMap({});
}
// ---- guided first board: a scripted first set that fills the bottom row, with the glowing hint and short captions ----
const tut={active:false,stage:0,placed:0}, TUT_SET=['###','###','##'], TUT_TARGETS=[[7,0],[7,3],[7,6]];
function showTutor(text,withNext){ $('tutorText').textContent=text; $('tutorNext').hidden=!withNext; $('tutor').style.top='calc(max(env(safe-area-inset-top,0px),14px) + 54px)'; $('tutor').hidden=false; }
function tutorHintFor(i){ const t=TUT_TARGETS[i]; if(!t||!pieces||!pieces[i]||!fitsAt(pieces[i],t[0],t[1])) return false; hintInfo={i,r0:t[0],c0:t[1]}; slots.forEach(sl=>sl.classList.remove('hint')); slots[i].classList.add('hint'); return true; }
function tutorStart(){ tut.active=true; tut.placed=0; showTutor('Drag a piece from the tray onto the glowing spot.',false); tutorHintFor(0); A.track('tutorial_start',{part:'board'}); }
function tutorFinish(skipped){ if(!tut.active&&life.tutorialDone) return; tut.active=false; life.tutorialDone=true; if(!life.tips) life.tips={}; life.tips.tour=1; saveLife(); $('tutor').hidden=true; if(coachSteps){ $('coach').hidden=true; coachSteps=null; coachEndFn=null; } clearHint(); A.track(skipped?'tutorial_skip':'tutorial_complete',{placed:tut.placed}); }
function tutorAfterPlace(n){
  if(!tut.active) return; tut.placed++;
  if(n>0){ $('tutor').hidden=true; clearHint(); setTimeout(()=>{ if(tut.active&&curScreen==='game') boardTour(); },500); return; }
  const next=tut.placed;   // the scripted pieces go in slot order; the slots they leave are refilled
  if(next<3&&tutorHintFor(next)) showTutor(tut.placed===1?'Nice! Fill the rest of the bottom row.':'One more piece completes the row.',false);
  else { clearHint(); showTutor('Fill a whole row or a whole column to clear it.',false); }
}
const tutorBlocks=(i,t)=>tut.active&&!!hintInfo&&(i!==hintInfo.i||t.r0!==hintInfo.r0||t.c0!==hintInfo.c0);
function tutorNudge(){ showTutor('Not there: drag the glowing piece onto the glowing spot.',false); $('tutor').classList.remove('nudge'); void $('tutor').offsetWidth; $('tutor').classList.add('nudge'); SND.nudge(); }
$('tutorNext').onclick=()=>tutorFinish(false); $('tutorSkip').onclick=async()=>{ if(await ask('Skip the tutorial?','You can replay it any time from the Tutorial button on Home or from the Guide.','Skip','Keep going')) tutorFinish(true); };
