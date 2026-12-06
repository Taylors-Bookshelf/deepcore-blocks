// Pure game rules: the bitboard, the move solver and the piece dealer. No DOM, so it also runs in Node (tools/sim.mjs, tests).
(function(root){
// Board = two 32-bit ints: lo holds rows 0–3, hi holds rows 4–7 (bit = row*8+col).
const SHAPE_STRS=['#','##','#/#','###','#/#/#','####','#/#/#/#','#####','#/#/#/#/#','##/##','###/###/###','###/###','##/##/##',
 '#./##','.#/##','##/#.','##/.#',
 '#../#../###','..#/..#/###','###/#../#..','###/..#/..#',
 '#./#./##','.#/.#/##','##/#./#.','##/.#/.#','###/#..','###/..#','#../###','..#/###',
 '###/.#.','.#./###','#./##/#.','.#/##/.#',
 '##./.##','.##/##.','#./##/.#','.#/##/#.',
 '#./.#','.#/#.',
 '#../.#./..#','..#/.#./#..'];   // the last two (3-block diagonals) were added later: ids only ever append
const NB=8;
function pc(x){ x=x-((x>>>1)&0x55555555); x=(x&0x33333333)+((x>>>2)&0x33333333); return (((x+(x>>>4))&0x0F0F0F0F)*0x01010101)>>>24; }
const ROWM=[0,1,2,3].map(r=>((0xFF<<(r*8))>>>0));
const COLM=[0,1,2,3,4,5,6,7].map(c=>((0x01010101<<c)>>>0));
function bitOf(r,c){ return r<4 ? [((1<<(r*8+c))>>>0),0] : [0,((1<<((r-4)*8+c))>>>0)]; }
function getBit(lo,hi,r,c){ return r<4 ? (lo>>>(r*8+c))&1 : (hi>>>((r-4)*8+c))&1; }
const SHAPES=SHAPE_STRS.map((str,id)=>{
  const cells=[]; str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch==='#') cells.push([r,c]); }));
  let h=0,w=0; cells.forEach(([r,c])=>{h=Math.max(h,r+1);w=Math.max(w,c+1);});
  const key=cells.map(([r,c])=>r+','+c).sort().join(';');
  const inS=new Set(cells.map(([r,c])=>r+','+c));
  const pl=[];
  for(let r0=0;r0<=NB-h;r0++)for(let c0=0;c0<=NB-w;c0++){
    let lo=0,hi=0,nlo=0,nhi=0,border=0,nbN=0; const seen=new Set();
    cells.forEach(([r,c])=>{ const [a,b]=bitOf(r0+r,c0+c); lo|=a; hi|=b; });
    cells.forEach(([r,c])=>{ [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{
      const R=r0+r+dr, C=c0+c+dc;
      if(inS.has((r+dr)+','+(c+dc))) return;
      if(R<0||C<0||R>=NB||C>=NB){ border++; return; }
      const k=R*8+C; if(seen.has(k)) return; seen.add(k); nbN++; const [a,b]=bitOf(R,C); nlo|=a; nhi|=b; }); });
    pl.push({lo:lo>>>0,hi:hi>>>0,nlo:nlo>>>0,nhi:nhi>>>0,border,nbN,r0,c0});
  }
  const unusual = cells.length>=4 && h>1 && w>1 && cells.length!==h*w;
  return {id,cells,h,w,n:cells.length,key,pl,unusual};
});
const SHAPE_BY_KEY={}; SHAPES.forEach(s=>SHAPE_BY_KEY[s.key]=s);
const CHECK3=SHAPES.filter(s=>['###','#/#/#','#./##','##/##'].includes(SHAPE_STRS[s.id]));

function applyMove(lo,hi,mlo,mhi){
  lo=(lo|mlo)>>>0; hi=(hi|mhi)>>>0; let cl=0,ch=0,lines=0;
  for(let r=0;r<4;r++){ const m=ROWM[r]; if(((lo&m)>>>0)===m){ cl|=m; lines++; } if(((hi&m)>>>0)===m){ ch|=m; lines++; } }
  for(let c=0;c<8;c++){ const m=COLM[c]; if(((lo&m)>>>0)===m && ((hi&m)>>>0)===m){ cl|=m; ch|=m; lines++; } }
  return [(lo&~cl)>>>0,(hi&~ch)>>>0,lines];
}
// empty cells walled in on all four sides (blocks or board edge)
function countHoles(lo,hi){
  let n=0;
  for(let r=0;r<NB;r++)for(let c=0;c<NB;c++){
    if(getBit(lo,hi,r,c)) continue;
    if((r===0||getBit(lo,hi,r-1,c)) && (r===NB-1||getBit(lo,hi,r+1,c)) && (c===0||getBit(lo,hi,r,c-1)) && (c===NB-1||getBit(lo,hi,r,c+1))) n++;
  }
  return n;
}
const hasLockedHole=(lo,hi)=>countHoles(lo,hi)>0;
// a board the player can keep going from: no new locked holes and room for a small piece
function healthy(lo,hi,baseHoles){
  if(countHoles(lo,hi)>baseHoles) return false;
  for(const s of CHECK3) for(const p of s.pl) if(!(lo&p.lo) && !(hi&p.hi)) return true;
  return false;
}
// Count the ways a set of pieces can all be placed (any order, with line clears between placements).
// Also reports the most lines any solution clears and whether the set can wipe the board.
function solveCount(lo,hi,set,cap,budget,needHealthy,ordered,late=-1){
  let count=0,nodes=0,maxLines=0,allClear=false; const baseHoles=needHealthy?countHoles(lo,hi):0;
  const rec=(lo,hi,rem,lines,top)=>{
    if(!rem.length){ if(!needHealthy||(lo===0&&hi===0)||healthy(lo,hi,baseHoles)){ count++; if(lines>maxLines) maxLines=lines; } return; }
    const seen={};
    for(let i=0;i<rem.length;i++){
      const s=rem[i]; if(top&&i===late) continue; if(seen[s.id]) continue; seen[s.id]=1;
      const rest=rem.slice(0,i).concat(rem.slice(i+1));
      const moves=ordered?[]:null;
      for(const p of s.pl){
        if((lo&p.lo)||(hi&p.hi)) continue;
        if(++nodes>budget) return;
        const nb=applyMove(lo,hi,p.lo,p.hi); if(nb[0]===0&&nb[1]===0) allClear=true;
        if(ordered) moves.push(nb); else { rec(nb[0],nb[1],rest,lines+nb[2],false); if(nodes>budget||count>=cap) return; }
      }
      if(ordered){ moves.sort((x,y)=>y[2]-x[2]); for(const nb of moves){ rec(nb[0],nb[1],rest,lines+nb[2],false); if(nodes>budget||count>=cap) return; } }
    }
  };
  rec(lo>>>0,hi>>>0,set,0,late>=0);
  return {count,exhausted:nodes>budget,maxLines,allClear};
}
// Shapes the open board is "asking for": exact enclosed pockets, and snug fits
function pocketInfo(lo,hi){
  const boost=SHAPES.map(()=>1), exact=new Set();
  const seen=new Uint8Array(64);
  for(let r=0;r<NB;r++)for(let c=0;c<NB;c++){
    if(getBit(lo,hi,r,c)||seen[r*8+c]) continue;
    const comp=[], st=[[r,c]]; seen[r*8+c]=1;
    while(st.length){ const [a,b]=st.pop(); comp.push([a,b]);
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{ const A=a+dr,B=b+dc; if(A<0||B<0||A>=NB||B>=NB||seen[A*8+B]||getBit(lo,hi,A,B)) return; seen[A*8+B]=1; st.push([A,B]); }); }
    if(comp.length>=2 && comp.length<=9){
      const mr=Math.min(...comp.map(x=>x[0])), mc=Math.min(...comp.map(x=>x[1]));
      const s=SHAPE_BY_KEY[comp.map(([a,b])=>(a-mr)+','+(b-mc)).sort().join(';')];
      if(s){ exact.add(s.id); boost[s.id]*= s.unusual?10:6; }
    }
  }
  SHAPES.forEach(s=>{ if(s.n<3||exact.has(s.id)) return; let bestR=0;
    for(const p of s.pl){ if((lo&p.lo)||(hi&p.hi)) continue;
      const ratio=(p.border+pc(lo&p.nlo)+pc(hi&p.nhi))/(p.border+p.nbN); if(ratio>bestR) bestR=ratio; }
    if(bestR>=.85) boost[s.id]*= s.unusual?3:2; });
  return {boost,exact};
}

// ---------- piece families ----------
// Every rotation and mirror image of a shape is one "family". Weights are set per family and shared equally
// between its orientations, so no variant of a piece (an L, an S, a diagonal pair) is ever more common than its mirror.
function dihedralKey(cells){
  const norm=cs=>{ const mr=Math.min(...cs.map(x=>x[0])), mc=Math.min(...cs.map(x=>x[1])); return cs.map(([r,c])=>(r-mr)+','+(c-mc)).sort().join(';'); };
  const out=[]; let cur=cells;
  for(let k=0;k<4;k++){ cur=cur.map(([r,c])=>[c,-r]); out.push(norm(cur)); out.push(norm(cur.map(([r,c])=>[r,-c]))); }
  return out.sort()[0];
}
const FAM={}, FAMSIZE={};
SHAPES.forEach(s=>{ const k=dihedralKey(s.cells); s.fam=k; FAMSIZE[k]=(FAMSIZE[k]||0)+1; });
// how much each family is liked, on top of its size weight: the big 3x3 corner is dialled down, diagonal pairs are a gentle spice
const famBias=s=>{ const str=SHAPE_STRS[s.id];
  if(str==='#../#../###'||str==='..#/..#/###'||str==='###/#../#..'||str==='###/..#/..#') return .6;
  if(s.cells.length<=3 && s.h>1 && s.w>1 && s.cells.length===s.h && s.cells.length===s.w) return .7;   // diagonal pairs/triples
  if(str==='#./.#'||str==='.#/#.') return .75;
  return 1; };
const FAMW=SHAPES.map(s=>famBias(s)/Math.pow(FAMSIZE[s.fam],.7));
function sizeWeight(s,d){
  if(s.n===1) return .45*(1-d)+.08;
  if(s.n===2) return .8-.4*d;
  if(s.n<=4) return 1.2-.45*d;
  if(s.n===5) return .6+.8*d;
  if(s.n===6) return .3+1.0*d;
  return .12+1.1*d;
}

function pickIdx(ws,rnd=Math.random){ const tot=ws.reduce((a,b)=>a+b,0); if(tot<=0) return 0; let v=rnd()*tot; for(let i=0;i<ws.length;i++){ v-=ws[i]; if(v<=0) return i; } return ws.length-1; }
// How many ways a set should be placeable (any order), by difficulty. The floor keeps late boards from hinging on one lucky placement.
const TUNE={waysFloor:8,waysExp:.78,assistExp:1.5,mercy:1,mercyStart:.35,acPull:14,acCells:22,acTries:90,acLean:.75};   // the dealer's fairness knobs (sim.mjs can override them)
const targetWays=d=>Math.max(TUNE.waysFloor,Math.pow(400,1-d*TUNE.waysExp));
// Dealer assistance: 1 on the easiest board, fading with difficulty
const assistOf=d=>Math.pow(1-d,TUNE.assistExp);
const BIG_SET=[['###/###/###'],['###/###','##/##/##'],['#####','#/#/#/#/#']];
const BIG_IDS=BIG_SET.map(o=>o.map(x=>SHAPE_STRS.indexOf(x)));
// opts: {luck:0..1 (Potion of Luck), rnd}
function chooseSet(lo,hi,d,opts={}){
  const rnd=opts.rnd||Math.random, luck=opts.luck||0;
  if(opts.tilt) d=d*(1-.4*opts.tilt);   // repeated cave-ins on a board: deal as if the board were easier
  // mercy: the more crowded the board, the more the dealer leans toward sets that help (completing lines, fitting pockets)
  const fill=(pc(lo)+pc(hi))/64, mercy=TUNE.mercy*Math.max(0,Math.min(1,(fill-TUNE.mercyStart)/.3));
  // tilt (0..1): extra kindness after repeated cave-ins on the same board; it stacks on top of the fill-based mercy
  const tilt=opts.tilt||0, merc=1-(1-mercy)*(1-tilt);
  const A0=assistOf(d), A=Math.max(A0+(1-A0)*merc,luck?.8:0);
  const {boost,exact}=pocketInfo(lo,hi);
  const fits=SHAPES.map(s=>s.pl.some(p=>!(lo&p.lo)&&!(hi&p.hi)));
  const ws=SHAPES.map((s,i)=>fits[i]?sizeWeight(s,d)*FAMW[i]*Math.pow(boost[i],A):0);
  // "completers": shapes that finish a row/column right now, or exactly fill a pocket
  const cw=SHAPES.map(()=>0);
  SHAPES.forEach((s,i)=>{ if(!fits[i]) return; let bl=0;
    for(const p of s.pl){ if((lo&p.lo)||(hi&p.hi)) continue; const l=applyMove(lo,hi,p.lo,p.hi)[2]; if(l>bl) bl=l; }
    cw[i]=(bl?bl*bl*2:0)+(exact.has(i)?4:0); if(cw[i]) cw[i]*=(.5+sizeWeight(s,d))*FAMW[i]*3; });
  const hasC=cw.some(x=>x>0);
  const target=targetWays(d)*(luck?3:1)*(1+merc*3); let best=null;
  // draw three pieces; a second piece from the same family is much less likely
  const sample=()=>{ const out=[], fams=new Set();
    for(let k=0;k<3;k++){
      const base=(hasC && rnd()<A*(k===0?.95:.55)) ? cw : ws;
      const w=base.map((x,i)=>fams.has(SHAPES[i].fam)?x*.3:x);
      const sh=SHAPES[pickIdx(w,rnd)]; out.push(sh); fams.add(sh.fam); }
    return out; };
  // a nearly empty board is the chance for an All Clear: look harder for a set that can wipe it, and prefer one when found
  const cells=pc(lo)+pc(hi), acHunt=cells<=TUNE.acCells, acPull=acHunt?TUNE.acPull:TUNE.acPull*.15;
  const tries=(needHealthy,K)=>{
    for(let k=0;k<K;k++){
      const set=sample();
      const res=solveCount(lo,hi,set,400,20000,needHealthy,A>.1);
      if(!res.count) continue;
      const cnt=res.exhausted?Math.max(res.count,250):res.count;
      const tight=-Math.abs(Math.log(cnt)-Math.log(target));
      const help=res.maxLines*(luck?2.2:1.4) + (res.allClear?(luck?16:10):0) + set.filter(s=>exact.has(s.id)).length*2.5 + (luck&&res.maxLines>0?14:0);
      const sc=(1-A)*tight + A*help + (res.allClear?acPull:0) + rnd()*(.3+.9*(1-A));
      if(!best||sc>best.sc) best={set,sc};
    }
  };
  tries(true, luck?60:(acHunt?TUNE.acTries:(A>.3?36:30)));
  if(d>.45 && (!best || best.sc<-1)){ SHAPES.forEach((s,i)=>{ if(s.n>=4) ws[i]*=1.8; }); tries(true,30); }
  if(!best) tries(false,26);
  if(!best){
    const small=SHAPES.filter((s,i)=>fits[i]&&s.n<=3);
    outer: for(const a of small) for(const b of small) for(const c of small){
      if(solveCount(lo,hi,[a,b,c],1,30000,false,false).count){ best={set:[a,b,c]}; break outer; } }
  }
  if(!best){ const f=SHAPES.filter((s,i)=>fits[i]); best={set:[0,1,2].map(()=>f.length?f[0]:SHAPES[0])}; }
  return best.set.map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
// ---------- the rolling tray (v2.3.0): one piece at a time ----------
// Each placement is refilled with one new piece, and the piece after that is shown as "next". chooseNext picks that next piece so
// the tray you hold plus the next piece can all be placed (the next one never first: it arrives after your next placement), so a
// cave-in is still always the player's doing. Same weights, help and mercy as chooseSet. held: the shapes in the tray.
// opts: {luck, tilt, rnd, big (prefer one of the big All Clear pieces), wild (chance to skip the solvability check: endless boards)}
const ROLL={ways:4,tries:22,cap:900,budget:24000};   // the 4-piece version of targetWays, and the search effort (sim.mjs can override)
function chooseNext(lo,hi,held,d,opts={}){
  const rnd=opts.rnd||Math.random, luck=opts.luck||0;
  if(opts.tilt) d=d*(1-.4*opts.tilt);
  const fill=(pc(lo)+pc(hi))/64, mercy=TUNE.mercy*(opts.mercy??1)*Math.max(0,Math.min(1,(fill-TUNE.mercyStart)/.3));
  const tilt=opts.tilt||0, merc=1-(1-mercy)*(1-tilt);
  const A0=assistOf(d), A=Math.max(A0+(1-A0)*merc,luck?.8:0);
  const {boost,exact}=pocketInfo(lo,hi);
  const fits=SHAPES.map(s=>s.pl.some(p=>!(lo&p.lo)&&!(hi&p.hi)));
  const fams=new Set(held.map(s=>s.fam));
  const ws=SHAPES.map((s,i)=>fits[i]?sizeWeight(s,d)*FAMW[i]*Math.pow(boost[i],A)*(fams.has(s.fam)?.3:1):0);
  const cw=SHAPES.map(()=>0);
  SHAPES.forEach((s,i)=>{ if(!fits[i]) return; let bl=0;
    for(const p of s.pl){ if((lo&p.lo)||(hi&p.hi)) continue; const l=applyMove(lo,hi,p.lo,p.hi)[2]; if(l>bl) bl=l; }
    cw[i]=(bl?bl*bl*2:0)+(exact.has(i)?4:0); if(cw[i]) cw[i]*=(.5+sizeWeight(s,d))*FAMW[i]*3*(fams.has(s.fam)?.3:1); });
  const hasC=cw.some(x=>x>0);
  // a planned All Clear (I-57): the board is tidy and the dealer still has a setup left for this board
  if(opts.acQueue&&opts.acQueue.length){ const id=opts.acQueue.shift(); if(fits[id]) return SHAPES[id]; }   // the rest of a setup
  if(opts.acPlan&&opts.acLeft>0&&held.length){ const set=acSetup(lo,hi,held,opts.acPlan,rnd); if(set&&fits[set[0].id]){ if(opts.onAc) opts.onAc(set.slice(1).map(s=>s.id)); return set[0]; }
    // on a tidy board, lean toward pieces that fit inside its holes, so a planner can work toward a setup (an untidy board never gets this)
    if(rnd()<TUNE.acLean){ const fit=acHoleFit(lo,hi); if(fit.length) return fit[Math.floor(rnd()*fit.length)]; } }
  // endless boards, late on: an awkward piece, one of the shapes with the fewest spots left on the board (it fits, but nothing more is promised)
  if(opts.wild&&rnd()<opts.wild&&!opts.big){ const room=SHAPES.map((s,i)=>fits[i]&&s.n>=3?{s,k:s.pl.filter(p=>!(lo&p.lo)&&!(hi&p.hi)).length}:null).filter(Boolean).sort((a,b)=>a.k-b.k);
    if(room.length) return room[Math.floor(rnd()*Math.min(RAMP.awk,room.length))].s; }
  const n=held.length+1, target=targetWays(d)*Math.pow(ROLL.ways,n-3)*(luck?3:1)*(1+merc*3);
  const cells=pc(lo)+pc(hi), acHunt=cells<=TUNE.acCells, acPull=acHunt?TUNE.acPull:TUNE.acPull*.15;
  const tried={}; let best=null;
  const judge=(sh,needHealthy)=>{
    const key=sh.id+(needHealthy?'h':''); if(tried[key]) return; tried[key]=1;
    const set=held.concat([sh]);
    const res=solveCount(lo,hi,set,ROLL.cap,ROLL.budget,needHealthy,A>.1,held.length?set.length-1:-1);
    if(!res.count) return;
    const cnt=res.exhausted?Math.max(res.count,ROLL.cap*.6):res.count;
    const tight=-Math.abs(Math.log(cnt)-Math.log(target));
    const help=res.maxLines*(luck?2.2:1.4)+(res.allClear?(luck?16:10):0)+(exact.has(sh.id)?2.5:0)+(luck&&res.maxLines>0?14:0);
    const sc=(1-A)*tight+A*help+(res.allClear?acPull:0)+rnd()*(.3+.9*(1-A))+(opts.big&&BIG_IDS.some(o=>o.includes(sh.id))?50:0);
    if(!best||sc>best.sc) best={sh,sc};
  };
  if(opts.big) BIG_IDS.forEach(o=>{ const id=o[Math.floor(rnd()*o.length)]; if(fits[id]) judge(SHAPES[id],true); });
  const K=luck?ROLL.tries+10:(acHunt?ROLL.tries+14:ROLL.tries);
  for(let k=0;k<K;k++){ const base=(hasC&&rnd()<A*.75)?cw:ws; judge(SHAPES[pickIdx(base,rnd)],true); }
  if(!best) SHAPES.forEach((s,i)=>{ if(fits[i]) judge(s,true); });
  if(!best) SHAPES.forEach((s,i)=>{ if(fits[i]) judge(s,false); });
  if(!best){ const f=SHAPES.filter((s,i)=>fits[i]&&s.n<=3); return f.length?f[Math.floor(rnd()*f.length)]:(SHAPES.find((s,i)=>fits[i])||SHAPES[0]); }
  return best.sh;
}
// ---------- All Clears reward planning (3.0.1, I-57, Taylor's rule) ----------
// An All Clear never comes by chance. Only when the player has kept every block within one or two rows (or columns) may the dealer
// offer, as NEXT, a piece that lets some of the tray plus it fill the holes in those lines exactly (every piece inside them), emptying the
// board in no fewer than plan[0] and at most plan[1] placements (2 early on, 3 or 4 from Slate down; data.js AC_PLAN). If the tray alone
// can already do it, or fewer placements would, no setup is offered. The game limits how many per board.
// the shapes that fit entirely inside the holes of a tidy board's lines (every block within one or two rows or columns)
function acHoleFit(lo,hi){ let R=[],Cl=[]; for(let a=0;a<8;a++){ let r=0,c=0; for(let b=0;b<8;b++){ r|=getBit(lo,hi,a,b); c|=getBit(lo,hi,b,a); } if(r) R.push(a); if(c) Cl.push(a); }
  const out=new Set(); for(const [L,rows] of [[R,true],[Cl,false]]){ if(!L.length||L.length>2) continue; let hl=0,hh=0;
    for(const a of L) for(let b=0;b<8;b++){ const r=rows?a:b, c=rows?b:a; if(!getBit(lo,hi,r,c)){ const [x,y]=bitOf(r,c); hl|=x; hh|=y; } }
    SHAPES.forEach(sh=>{ if(sh.pl.some(pl=>!(pl.lo&~hl)&&!(pl.hi&~hh))) out.add(sh); }); }
  return [...out]; }
function acSetup(lo,hi,held,plan,rnd=Math.random){
  if(!plan||!plan[1]) return null;
  let rs=0,cs=0,R=[],Cl=[]; for(let a=0;a<8;a++){ let r=0,c=0; for(let b=0;b<8;b++){ r|=getBit(lo,hi,a,b); c|=getBit(lo,hi,b,a); } if(r){ rs++; R.push(a); } if(c){ cs++; Cl.push(a); } }
  if(!rs) return null;
  const holes=(useRows)=>{ let hl=0,hh=0; for(const a of (useRows?R:Cl)) for(let b=0;b<8;b++){ const r=useRows?a:b, c=useRows?b:a; if(!getBit(lo,hi,r,c)){ const [x,y]=bitOf(r,c); hl|=x; hh|=y; } } return [hl>>>0,hh>>>0]; };
  // the fewest pieces from pcs (each used once) that tile the cells (hl,hh) exactly, within limit; Infinity if none
  const tile=(hl,hh,pcs,limit)=>{ if(!hl&&!hh) return 0; if(limit<=0) return Infinity;
    let k=0; while(k<64&&!(k<32?(hl>>>k)&1:(hh>>>(k-32))&1)) k++; const [fl,fh]=k<32?[(1<<k)>>>0,0]:[0,(1<<(k-32))>>>0];
    let best=Infinity; const seen={};
    for(let i=0;i<pcs.length;i++){ const sh=pcs[i]; if(seen[sh.id]) continue; seen[sh.id]=1; const rest=pcs.slice(0,i).concat(pcs.slice(i+1));
      for(const pl of sh.pl){ if(!((pl.lo&fl)||(pl.hi&fh))) continue; if((pl.lo&~hl)||(pl.hi&~hh)) continue;
        const n=1+tile((hl&~pl.lo)>>>0,(hh&~pl.hi)>>>0,rest,Math.min(limit,best)-1); if(n<best) best=n; } }
    return best; };
  const sides=[]; if(rs<=2) sides.push(true); if(cs<=2) sides.push(false);
  for(const useRows of rnd()<.5?sides:sides.reverse()){
    const [hl,hh]=holes(useRows); if(pc(hl)+pc(hh)>20) continue;
    if(tile(hl,hh,held,plan[1])<Infinity) continue;   // the tray alone can already do it: no help needed
    const order=SHAPES.map(sh=>[rnd(),sh]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
    for(const sh of order){ const n=tile(hl,hh,held.concat([sh]),plan[1]); if(n>=Math.max(2,plan[0])&&n<=plan[1]&&tile(hl,hh,held,n)===Infinity) return [sh]; }
    // or two pieces, dealt one after the other: the second arrives after the next placement, so the player has to plan around it
    if(plan[1]>=3) for(let t=0;t<240;t++){ const a=order[t%order.length], b=SHAPES[Math.floor(rnd()*SHAPES.length)];
      if(a.n+b.n>pc(hl)+pc(hh)) continue; const n=tile(hl,hh,held.concat([a,b]),plan[1]);
      if(n>=Math.max(3,plan[0])&&n<=plan[1]&&tile(hl,hh,held.concat([a]),n)===Infinity) return [a,b]; }
  }
  return null;
}
// ---------- endless boards (F-14, v2.4.0): the dealer hardens as a board goes on ----------
// A board has no piece limit, so the dealer's difficulty climbs once the board has lasted its grace (about the old board length):
// step more per placement, up to max. It keeps every tray-plus-next solvable; it just helps less and allows tighter sets.
// Past the grace the solvability guarantee also fades: each new piece is, with chance wildOf(), an awkward one (one of the RAMP.awk shapes
// with the fewest spots on the board right now; it fits somewhere, but nothing promises it works with the tray). Without that a board
// never caves in: the bots played 120+ placements on every layer even with plain random pieces.
// v2.5.0 (playtest: deliberate bad placements took 40 placements to cave in): a quarter of pieces carry no promise from the start (wild0),
// the full promise lasts only 40% of the old board length (graceMul), and there is no crowded-board mercy on endless boards (mercy).
// tools/experiments/endless.mjs: a worst-move player caves in after about 10 placements, a random one about 14, a typical one about 23.
const RAMP={step:.02,max:.97,wild:.08,wildMax:.9,awk:3,wild0:.25,graceMul:.4,mercy:0};
// r: the difficulty's ramp ({wild0, graceMul, mercy}, data.js DIFFS); without one, RAMP's own values (Challenging)
const rampD=(d,placed,grace,r)=>Math.min(Math.max(d,RAMP.max),d+RAMP.step*Math.max(0,placed-Math.round((grace||0)*((r&&r.graceMul)??RAMP.graceMul))));
const wildOf=(placed,grace,r)=>Math.min(RAMP.wildMax,((r&&r.wild0)??RAMP.wild0)+RAMP.wild*Math.max(0,placed-Math.round((grace||0)*((r&&r.graceMul)??RAMP.graceMul))));
// a whole tray of k pieces (start of a board, a Protection save): a dealt set of three, or fewer one at a time near the end
function chooseTray(lo,hi,k,d,opts={}){
  if(k>=3) return chooseSet(lo,hi,d,opts);
  const out=[]; for(let i=0;i<k;i++) out.push(chooseNext(lo,hi,out,d,opts)); return out;
}
// ---------- dressing a piece with materials ----------
const D=(typeof require!=='undefined'&&typeof module!=='undefined')?require('./data.js'):root.DeepcoreData;
function pickWeighted(items,rnd=Math.random){ const tot=items.reduce((a,x)=>a+x.w,0); if(tot<=0) return null; let v=rnd()*tot; for(const x of items){ v-=x.w; if(v<=0) return x; } return items[items.length-1]; }
function pickBase(def,rnd=Math.random){ return pickWeighted(Object.entries(def.base).map(([k,w])=>({k,w})),rnd).k; }
function veinCells(s,mats,count,rnd=Math.random){
  const free=s.cells.map((_,i)=>i).filter(i=>D.BASE_MATS.includes(mats[i]));
  if(!free.length) return [];
  const out=[free[Math.floor(rnd()*free.length)]];
  while(out.length<count){
    const nb=free.filter(i=>!out.includes(i) && out.some(j=>Math.abs(s.cells[i][0]-s.cells[j][0])+Math.abs(s.cells[i][1]-s.cells[j][1])===1));
    if(!nb.length) break; out.push(nb[Math.floor(rnd()*nb.length)]);
  }
  return out;
}
// o: {rnd, dealt (gem counts so far this board, mutated), specialBlocked (a special is already in play), oreBoost:{ore:multiplier}}
function dressPiece(s,def,o={}){
  const rnd=o.rnd||Math.random, dealt=o.dealt||{}, boost=o.oreBoost||def.oreBoost||{};
  const base=pickBase(def,rnd), mats=s.cells.map(()=>base);
  if(!o.budgeted) for(const ore of def.ores){
    const {p,vein}=D.ORES[ore];
    if(rnd()<Math.min(.9,p*(boost[ore]||1))){ const count=vein[0]+Math.floor(rnd()*(vein[1]-vein[0]+1)); veinCells(s,mats,Math.min(count,s.n),rnd).forEach(i=>mats[i]=ore); }
  }
  if(!o.budgeted) for(const [g,{p,cap}] of Object.entries(def.gems||{})){
    if((dealt[g]||0)>=cap || rnd()>=p) continue;
    const c=veinCells(s,mats,1,rnd); if(c.length){ mats[c[0]]=g; dealt[g]=(dealt[g]||0)+1; }
  }
  const rate=D.SPECIAL_RATE[D.tierOf(def.d)]*(def.specialMul||1);
  if(rate && !o.specialBlocked && rnd()<rate){
    mats[Math.floor(rnd()*s.n)]=pickWeighted(Object.entries(D.SPECIAL_MIX).map(([k,w])=>({k,w})),rnd).k;
  }
  return {cells:s.cells,h:s.h,w:s.w,mats,sid:s.id};
}
// ---------- the board's ore budget (v2.0.4): a fixed amount of each ore and gem, spread over the deals at random ----------
// rollBudget: whole numbers from the board's budget (the fraction of each is a chance). Returns {ore: count} to hand out.
function rollBudget(budget,rnd=Math.random){ const out={}; Object.entries(budget||{}).forEach(([k,v])=>{ const n=Math.floor(v)+(rnd()<v-Math.floor(v)?1:0); if(n>0) out[k]=n; }); return out; }
// spreadOre: put this deal's share of what is left (left / deals still to come, the last of them gets the rest) into the set's plain
// blocks, in veins of the ore's usual size. Mutates the pieces' mats and `left`.
function spreadOre(pieces,left,dealsToCome,rnd=Math.random){
  const total=Object.values(left).reduce((a,b)=>a+b,0); if(!total) return;
  let want=dealsToCome<=1?total:Math.min(total,Math.floor(total/dealsToCome+rnd()));
  for(let guard=0;want>0&&guard<40;guard++){
    const k=pickWeighted(Object.entries(left).filter(([,v])=>v>0).map(([k,v])=>({k,w:v})),rnd); if(!k) break;
    const open=pieces.filter(p=>p.mats.some(m=>D.BASE_MATS.includes(m))); if(!open.length) break;
    const p=open[Math.floor(rnd()*open.length)], vein=(D.ORES[k.k]&&D.ORES[k.k].vein)||[1,1];
    const n=Math.min(want,left[k.k],vein[0]+Math.floor(rnd()*(vein[1]-vein[0]+1)));
    const cells=veinCells(SHAPES[p.sid],p.mats,n,rnd); if(!cells.length) continue;
    cells.forEach(i=>p.mats[i]=k.k); left[k.k]-=cells.length; want-=cells.length;
  }
}
// orePiece (F-14, v2.4.0): endless boards have no fixed budget; each piece dealt carries ore at the layer's rate per piece (def.orePer:
// expected cells per piece, the old budget over the old board length), in veins of the ore's usual size. Gems are capped per board
// (def.oreCap), counted in `dealt`. Mutates the piece's mats.
function orePiece(p,def,dealt={},rnd=Math.random){
  for(const [k,e] of Object.entries(def.orePer||{})){
    const vein=(D.ORES[k]&&D.ORES[k].vein)||[1,1], avg=(vein[0]+vein[1])/2, gem=!D.ORES[k];
    if(gem&&(dealt[k]||0)>=((def.oreCap||{})[k]||1)) continue;
    if(rnd()>=e/avg) continue;
    const n=vein[0]+Math.floor(rnd()*(vein[1]-vein[0]+1)), cells=veinCells(SHAPES[p.sid],p.mats,n,rnd);
    cells.forEach(i=>p.mats[i]=k); if(gem&&cells.length) dealt[k]=(dealt[k]||0)+cells.length;
  }
  return p;
}
// ---------- move evaluation (used by the Hint button and by tools/sim.mjs) ----------
function evalBoard(lo,hi){
  let tight=0,trans=0,filled=0,near=0; const rowN=Array(8).fill(0), colN=Array(8).fill(0);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const v=getBit(lo,hi,r,c); if(v){ filled++; rowN[r]++; colN[c]++; } else { let n=0;
      if(r===0||getBit(lo,hi,r-1,c)) n++; if(r===7||getBit(lo,hi,r+1,c)) n++; if(c===0||getBit(lo,hi,r,c-1)) n++; if(c===7||getBit(lo,hi,r,c+1)) n++; if(n>=3) tight++; }
    if(c<7&&v!==getBit(lo,hi,r,c+1)) trans++; if(r<7&&v!==getBit(lo,hi,r+1,c)) trans++; }
  for(let i=0;i<8;i++){ if(rowN[i]>=6&&rowN[i]<8) near++; if(colN[i]>=6&&colN[i]<8) near++; }
  return -countHoles(lo,hi)*14 - tight*1.4 - trans*.35 - filled*.15 + near*.8;
}
// every legal (piece, placement) ranked best first; moves that leave the rest of the set unplaceable sink to the bottom
// next (optional): the piece that arrives after the move; a move that leaves the rest of the tray plus it unplaceable ranks low (v2.9.4, B-21)
function rankMoves(lo,hi,shapes,next){
  const opts=[];
  shapes.forEach((sh,i)=>{ if(!sh) return; const rest=shapes.filter((q,j)=>q&&j!==i).concat(next?[next]:[]);
    for(const pl of sh.pl){ if((lo&pl.lo)||(hi&pl.hi)) continue; const nb=applyMove(lo,hi,pl.lo,pl.hi); opts.push({i,pl,nb,rest,v:0}); } });
  for(const o of opts){
    o.v=evalBoard(o.nb[0],o.nb[1])+o.nb[2]*9+(o.nb[0]===0&&o.nb[1]===0?30:0);
    if(o.rest.length&&solveCount(o.nb[0],o.nb[1],o.rest,1,2500,false,false).count===0) o.v-=400;
  }
  return opts.sort((a,b)=>b.v-a.v);
}
const api={rollBudget,spreadOre,orePiece,evalBoard,rankMoves,TUNE,pickWeighted,pickBase,veinCells,dressPiece,N:8,NB,SHAPE_STRS,SHAPES,SHAPE_BY_KEY,CHECK3,FAMSIZE,FAMW,pc,ROWM,COLM,bitOf,getBit,applyMove,countHoles,hasLockedHole,healthy,solveCount,pocketInfo,
  sizeWeight,pickIdx,targetWays,assistOf,BIG_SET,BIG_IDS,chooseSet,chooseNext,chooseTray,ROLL,RAMP,rampD,wildOf,acSetup};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.DeepcoreCore=api;
})(typeof self!=='undefined'?self:globalThis);
