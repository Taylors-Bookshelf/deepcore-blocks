// Board state, the run (dayState), potions, and the glue to the dealer in core.js.
// ---------- state ----------
let dealt={}, grid, pieces, score=0, combo=0, streakDim=false, sinceClear=0, over=false, busy=false, level=1, collected={}, shownCol={}, since={};
// the belt (F-13, v2.4.0): BELT_MAX slots shared by equipment and potions; specials[i] is what slot i holds (null = empty).
// A run starts with one slot; belt slots 2 and 3 are unlocked in Craft on the map. The workshop is kept for the run (dayState.wk), like tools.
let specials=[null,null,null];
const kindOf=m=>(RECIPES.find(r=>r.m===m)||{}).kind||'equip';
const wk=()=>dayState.wk||(dayState.wk={});
const beltCap=()=>Math.min(BELT_MAX,1+(wk().belt2?1:0)+(wk().belt3?1:0));
const beltFree=()=>{ for(let i=0;i<beltCap();i++) if(!specials[i]) return i; return -1; };
const dockCount=m=>specials.filter(x=>x===m).length;
const dockRemove=i=>{ if(i>=0&&i<BELT_MAX) specials[i]=null; };
// the belt always has BELT_MAX entries; anything in a locked slot moves to a free unlocked one, or goes back to the stash as its ore
function fitDock(){ let refund=false; const src=Array.isArray(specials)?specials:[], arr=Array(BELT_MAX).fill(null), cap=beltCap(), extra=[];
  src.forEach((m,i)=>{ if(!m||!RECIPES.some(r=>r.m===m)) return; if(i<cap) arr[i]=m; else extra.push(m); });
  extra.forEach(m=>{ const i=arr.findIndex((v,k)=>!v&&k<cap); if(i>=0) arr[i]=m; else { const rc=RECIPES.find(r=>r.m===m); Object.entries(rc.cost).forEach(([k,v])=>bank[k]=(bank[k]||0)+v); refund=true; } });
  specials=arr; if(refund) saveProfile(); return refund; }
let reached=false, reachScore=0, clearBonus=0, decided=true, hintInfo=null, sheetMode='';
let bank={}, hand={}, luck=0, luckLive=false, prot=0, protLive=false, sight=0, grav=0, moves=0, fragments=0, boardT0=0, lastAct=0;

// ---------- the descent: one run from the Forest to the Ancient Core, kept from day to day ----------
// Days are Pacific-time days (the daily twist follows them). Clear at least one board a day to keep
// your progress; miss a whole day and you drop back to the start of the layer you're in, or to its camp (its first board).
const PACIFIC=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
function todayKey(){ return PACIFIC.format(new Date()); }
const freshRun=day=>({v:2, seed:day+'#'+Math.floor(Math.random()*1e9).toString(36), started:day, day, lastClear:'', days:0, done:[], scores:{}, stars:{}, attempts:{}, fails:{}, tool:0, camp:0, notice:null, mined:{}});
let dayState=freshRun(todayKey());
const _bd={}; let curDiff=null, curDay=null;   // the difficulty (v2.6.0) and the day (v2.9.4) of the board in play
function boardDef(idx){
  const inPlay=idx===level-1&&pieces;
  const df=(curDiff&&inPlay)?curDiff:(settings.diff||'casual');   // a board keeps the difficulty it started with
  const day=(curDay&&inPlay)?curDay:dayState.day;   // and its day, so a new day's boost cannot change its ore halfway through (B-31)
  const key=dayState.seed+':'+day+':'+idx+':'+df+':'+fragments; if(_bd[key]) return _bd[key];
  const zi=zoneOfIdx(idx), j=jOfIdx(idx), z=ZONES[zi];
  const nm=boardName(zi,j);
  return _bd[key]={ idx, name:nm, ...DeepcoreData.boardParams(zi,j,modifierFor(day),df,fragments) };   // 3.0.0 (F-25): fragments add ore and gems
}
function levelDef(L){ return boardDef(L-1); }
// v2.1.1: boards are numbered within their layer ("Magmastone board #3"); the grid maps (F-11) will have far too many to name
function boardName(zi,j){ const z=ZONES[zi]; return z.core?'The Ancient Core':`${z.name.replace(/^The /,'')} board #${j+1}`; }
const boardLabel=idx=>idx===CORE_IDX?'Core':`${zoneOfIdx(idx)+1}-${jOfIdx(idx)+1}`;
// v2.9.2 (I-48): the map's board tags: the layer's letter and the board's number, F-1 (Forest board 1) to C-8 (the Crust's last)
const LAYER_LETTER='FLSGBMC', boardTag=idx=>idx===CORE_IDX?'Core':`${LAYER_LETTER[zoneOfIdx(idx)]}-${jOfIdx(idx)+1}`;

const emptyGrid=()=>Array.from({length:N},()=>Array(N).fill(null));
const difficulty=()=>levelDef(level).d;
function occBits(g){ let lo=0,hi=0; for(let r=0;r<N;r++)for(let c=0;c<N;c++) if(g[r][c]){ const [a,b]=bitOf(r,c); lo|=a; hi|=b; } return [lo>>>0,hi>>>0]; }

// ---------- dealer glue (the dealing rules live in core.js) ----------
function specialOnField(){
  for(let r=0;r<N;r++)for(let c=0;c<N;c++) if(grid[r][c] && MATS[grid[r][c]].kind==='special') return true;
  return (pieces||[]).concat([nextPiece]).some(p=>p && p.mats.some(m=>MATS[m].kind==='special'));
}
function pickBase(){ return DeepcoreCore.pickBase(levelDef(level)); }
function dressPiece(s,setSoFar){
  const def=levelDef(level), d2=luckLive?{...def,specialMul:(def.specialMul||1)*2}:def;   // a Potion of Fortune doubles random specials
  return DeepcoreCore.dressPiece(s,d2,{dealt,budgeted:true,specialBlocked:specialOnField()||setSoFar.some(p=>p.mats.some(m=>MATS[m].kind==='special'))});
}
// both potions count placements (v2.3.0, the rolling tray): five pips, each worth three placements
function potionBadge(id,txt,left,word,last){
  const lit=Math.ceil(left/3), b=$(id); b.hidden=left<=0;
  b.querySelector('.pips').innerHTML=Array.from({length:Math.ceil(POTION_MOVES/3)},(_,i)=>`<i class="${i<lit?'on':''}"></i>`).join('');
  $(txt).textContent=left>1?`${word}: ${left} placements`:last; return left>0; }
// The potions (3.0.0, F-24: four). Each lasts POTION_MOVES placements once drunk; the counters are luck (Fortune), prot, sight and grav.
const POTION={
  luck:   {badge:'luckBadge',  txt:'luckTxt',  word:'Fortune',   last:'Last fortunate placement', splash:`The next ${POTION_MOVES} placements favour you`, on:'Fortune is already working', off:'Fortune wore off', event:'luck_drunk'},
  rescue: {badge:'protBadge',  txt:'protTxt',  word:'Protected', last:'Last protected placement', splash:`Safe from cave-ins for ${POTION_MOVES} placements`, on:'You are already protected', off:'Protection wore off', event:'protection_drunk'},
  sight:  {badge:'sightBadge', txt:'sightTxt', word:'Sight',     last:'Last look ahead',           splash:`See the next 2 pieces for ${POTION_MOVES} placements`, on:'Sight is already working', off:'Sight wore off', event:'sight_drunk'},
  gravity:{badge:'gravBadge',  txt:'gravTxt',  word:'Gravity',   last:'Last heavy placement',      splash:`For ${POTION_MOVES} placements, a placement may mine itself and what it touches`, on:'Gravity is already working', off:'Gravity wore off', event:'gravity_drunk'},
};
const potLeft=m=>m==='luck'?luck:m==='rescue'?prot:m==='sight'?sight:grav;
const setPot=(m,v)=>{ if(m==='luck') luck=v; else if(m==='rescue') prot=v; else if(m==='sight') sight=v; else grav=v; };
function updateLuckUI(){
  luckLive=luck>0; protLive=prot>0;
  const on=Object.keys(POTION).filter(m=>potionBadge(POTION[m].badge,POTION[m].txt,potLeft(m),POTION[m].word,POTION[m].last));
  $('potionBadges').classList.toggle('both',on.length>1);
  $('tray').classList.toggle('lucky',luckLive); $('tray').classList.toggle('guarded',protLive);
}
// tap a potion on the belt to drink it: it lasts POTION_MOVES placements. Fortune leans the pieces dealt in that time, Protection undoes any
// cave-in in it, Sight shows a second piece ahead, Gravity may mine a placed piece and what it touches. Potions cost no points (3.0.0).
function drinkPotion(m){
  const i=specials.indexOf(m), P=POTION[m]; if(busy||over||uiOpen()||i<0||!P) return;
  if(potLeft(m)>0){ showCombo(P.on); return; }
  dockRemove(i); setPot(m,POTION_MOVES); if(m==='sight') dealAhead();
  renderBelt(); updateLuckUI(); updateCraftGlow(); drawTray(); saveProfile(); saveBoard();
  A.track(P.event,{idx:level-1,score,moves}); life.seen[m]=true;
  SND.potion(); busy=true; const d=playSplash(MATS[m].name,P.splash,m);
  setTimeout(()=>{ busy=false; },d);
}
const drinkLuck=()=>drinkPotion('luck');
let bigNext=0;   // after an All Clear: the next few pieces dealt lean big (a count; old saves have true)
// after 2 cave-ins on the same board today the dealer starts leaning your way (0, 0, .35, .7, then .75)
// 3.0.0 (Game Design topic 6): Casual only; Challenging is always dealt as is
const mercyTilt=()=>levelDef(level).tilt?Math.min(.75,Math.max(0,((dayState.fails||{})[level-1]||0)-1)*.35):0;
// The rolling tray (v2.3.0) on endless boards (F-14, v2.4.0): each placement is refilled at once with the "next" piece shown above the board,
// and a new next piece is dealt so the tray plus it can all be placed, until the board has lasted its grace (about the old board length).
// After that the dealer hardens (C.rampD) and, more and more often, deals an awkward piece with no promise (C.wildOf), so boards end.
// dealtN counts the pieces dealt (tray and next); each piece carries its share of the layer's ore (C.orePiece, def.orePer).
// nextPiece2: the piece after next, shown while a Potion of Sight lasts (3.0.0, F-24)
// acUsed: All Clear setups the dealer has offered on this board (3.0.1, I-57)
let dealtN=0, nextPiece=null, nextPiece2=null, acUsed=0, acQueue=[];
const dealOpts=()=>{ const dd=levelDef(level), g=dd.grace; return {luck:luck>0?1:0,tilt:mercyTilt(),big:bigNext>0,mercy:dd.ramp.mercy,acPlan:dd.acPlan,acLeft:(dd.acMax||0)-acUsed,acQueue,onAc:rest=>{ acUsed++; acQueue.push(...rest); },wild:(luck>0?.5:1)*(1-mercyTilt())*wildOf(moves,g,dd.ramp)}; };
const dealD=()=>rampD(difficulty(),moves,levelDef(level).grace,levelDef(level).ramp);
function dealPiece(s){ dealtN++; const p=dressPiece(s,(pieces||[]).filter(Boolean)); orePiece(p,levelDef(level),dealt); return p; }
// extra: pieces already dealt ahead of this one (the next piece, while Sight shows a second)
function dealOne(extra){
  const [lo,hi]=occBits(grid), held=(pieces||[]).filter(Boolean).concat(extra||[]).map(p=>SHAPES[p.sid]);
  const s=chooseNext(lo,hi,held,dealD(),dealOpts()); if(bigNext>0) bigNext--;
  return dealPiece(s);
}
// a whole tray: the start of a board, or a fresh tray after a Protection save or a Lucky Dodge (always solvable)
function dealSet(){
  const [lo,hi]=occBits(grid); let set;
  if(tut.active&&tut.stage===0){ set=TUT_SET.map(str=>SHAPES[SHAPE_STRS.indexOf(str)]); tut.stage=1; }
  else set=chooseTray(lo,hi,3,dealD(),{...dealOpts(),wild:0});
  nextPiece=null; nextPiece2=null; pieces=[null,null,null]; set.forEach((sh,i)=>{ pieces[i]=dealPiece(sh); });
  nextPiece=dealOne(); dealAhead(); updateLuckUI();
}
// each placement uses up a placement of any potion working
function tickPotions(){
  let t=0; for(const m of Object.keys(POTION)){ const v=potLeft(m); if(v<=0) continue; setPot(m,v-1);
    if(v===1){ const off=POTION[m].off; setTimeout(()=>showCombo(off),t); t+=200; SND.wore(); } }
  updateLuckUI();
}
// while Sight lasts, the piece after next is dealt too (so the tray, the next piece and it can all be placed, as the dealer promises)
function dealAhead(){ if(sight>0&&nextPiece&&!nextPiece2) nextPiece2=dealOne([nextPiece]); }
// Starter blocks: scattered clumps, never a locked hole or a tiny sealed pocket
function prefill(){
  const def=levelDef(level); if(!def.pre) return;
  const commonOres=def.ores.filter(k=>ORES[k].p>=.1);
  for(let attempt=0;attempt<80;attempt++){
    const g=emptyGrid(); let count=def.pre+Math.round(Math.random()*2-1);
    const rowN=Array(N).fill(0), colN=Array(N).fill(0);
    const ok=(r,c)=>r>=0&&c>=0&&r<N&&c<N&&!g[r][c]&&rowN[r]<4&&colN[c]<4;
    let guard=0;
    while(count>0&&guard++<200){
      let r=Math.floor(Math.random()*N), c=Math.floor(Math.random()*N); const clump=1+Math.floor(Math.random()*3);
      for(let k=0;k<clump&&count>0;k++){ if(!ok(r,c)) break;
        g[r][c]=pickBase();   // starter blocks are plain rock: all ore comes from the board's budget
        rowN[r]++; colN[c]++; count--;
        if(Math.random()<.5) r+=Math.random()<.5?1:-1; else c+=Math.random()<.5?1:-1; }
    }
    const [lo,hi]=occBits(g);
    if(hasLockedHole(lo,hi)) continue;
    // also reject sealed pockets of 2 cells
    let bad=false; const seen=new Uint8Array(64);
    for(let r=0;r<N&&!bad;r++)for(let c=0;c<N&&!bad;c++){ if(g[r][c]||seen[r*8+c]) continue;
      let size=0; const st=[[r,c]]; seen[r*8+c]=1;
      while(st.length){ const [a,b]=st.pop(); size++; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{ const A=a+dr,B=b+dc; if(A<0||B<0||A>=N||B>=N||seen[A*8+B]||g[A][B]) return; seen[A*8+B]=1; st.push([A,B]); }); }
      if(size<=2) bad=true; }
    if(bad) continue;
    grid=g; return;
  }
}
