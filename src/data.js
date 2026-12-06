// Game data: tables only, no DOM. Shared by the game, the tests and the simulator (tools/sim.mjs).
(function(root){
function rng(seed){ let s = seed>>>0 || 1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)%100000)/100000; }; }
function hashStr(s){ let h=2166136261; for(const ch of s){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619)>>>0; } return h>>>0; }
// Ore rarity: p = chance per piece that the piece carries this ore, vein = how many touching cells it fills.
// Each zone multiplies these with its own `boost`; rates are tuned with tools/run.mjs (a whole descent with a typical player).
// Emeralds and diamonds are handled per zone (rates and per-board caps live with the zones).
const ORES = {
  coal:{p:.185, vein:[1,3]}, copper:{p:.175, vein:[1,2]}, ruby:{p:.078, vein:[1,2]}, iron:{p:.033, vein:[1,2]}, gold:{p:.038, vein:[1,1]},
  bone:{p:.12, vein:[1,2]}, meteorite:{p:.05, vein:[1,1]}, prismore:{p:.04, vein:[1,1]},
};
// Value of each block (deeper rock more, ore far more, gems most). Since v2.0.4 mining gives no points; VAL only ranks resources.
// Internal block ids keep their old names so saves stay valid: stone = limestone, deep = slate, obsidian = basalt, ember = magmastone.
const VAL = { grass:2, log:2, dirt:2, sand:2, stone:4, deep:5, granite:6, obsidian:8, ember:10, crust:12,
  coal:15, bone:15, copper:20, iron:30, ruby:30, gold:50, meteorite:60, prismore:80, emerald:150, diamond:200 };
// Specials: per-piece chance by difficulty tier, and how often each type is picked
const SPECIAL_RATE = {Easy:.003, Medium:.006, Hard:.012, Expert:.018};   // Easy is the Forest: rarer there, same contents
const SPECIAL_MIX = {fossil:.32, treasure:.28}; // random-only specials; the drill, blast, sledgehammer and potions are craft-only

const DROPS = {
  dirt:['Topsoil','dirt'], sand:['Sand','sand'], wood:['Wood','log'], stone:['Limestone','stone'], granite:['Granite','granite'], deep:['Slate','deep'],
  ember:['Magmastone','ember'], obsidian:['Basalt','obsidian'], crust:['Crust rock','crust'],
  coal:['Coal','coal'], copper:['Copper','copper'], ruby:['Ruby','ruby'], iron:['Iron','iron'], gold:['Gold','gold'], diamond:['Diamond','diamond'], emerald:['Emerald','emerald'],
  bone:['Bone','bone'], meteorite:['Meteorite','meteorite'], prismore:['Prism Ore','prismore'],
};
const tierOf=d=> d<.2?'Easy' : d<.5?'Medium' : d<.8?'Hard' : 'Expert';
// The descent: one row per layer, dug in order over several days. boards: how many boards the layer has (8 each since v2.1.0); d: dealer difficulty from its
// first board to its last; pre: starter blocks; mixes: base blocks, first board to last.
const ZONES=[
  {name:'The Forest', rock:'dirt', boards:8, d:[0,.14], pre:[0,1], mixes:[{log:.69,grass:1},{log:.49,grass:1,dirt:.5},{log:.35,dirt:2,grass:.6},{dirt:1,log:.14}], ores:['bone','coal'], oreFrom:{coal:1}, boost:{coal:1.6,bone:.8}},
  {name:'Limestone Caves', rock:'stone', boards:8, d:[.2,.34], pre:[2,4], mixes:[{dirt:1,stone:1},{stone:2,dirt:.8},{stone:3,dirt:.5},{stone:6,dirt:.25}], ores:['coal','copper','ruby','bone'], boost:{coal:1.1,copper:1.15}},
  {name:'Slate Caverns', rock:'deep', boards:8, d:[.32,.46], pre:[4,6], mixes:[{stone:1,deep:1},{deep:2,stone:.8},{deep:3,stone:.5},{deep:6,stone:.25}], ores:['coal','copper','iron','ruby'], boost:{iron:4.2,copper:.8,coal:.9}, gems:{emerald:{p:.006,cap:1}}},
  {name:'Granite Halls', rock:'granite', boards:8, d:[.44,.58], pre:[5,7], mixes:[{deep:1,granite:1},{granite:2,deep:.8},{granite:3,deep:.5},{granite:6,deep:.25}], ores:['coal','iron','copper','ruby','gold'], boost:{coal:1.25,iron:4.3,copper:.6}, gems:{emerald:{p:.008,cap:1}, diamond:{p:.006,cap:1}}},
  {name:'Basalt Depths', rock:'obsidian', boards:8, d:[.56,.7], pre:[6,8], mixes:[{granite:1,obsidian:1},{obsidian:2,granite:.8},{obsidian:3,granite:.5},{obsidian:6,granite:.25}], ores:['coal','iron','copper','gold','ruby','meteorite'], boost:{meteorite:1.85,iron:1.4,coal:.8}, gems:{emerald:{p:.014,cap:2}, diamond:{p:.01,cap:1}}},
  {name:'Magmastone', rock:'ember', boards:8, d:[.66,.76], pre:[7,9], mixes:[{obsidian:1,ember:1},{ember:2,obsidian:.6},{ember:4,obsidian:.3},{ember:6,obsidian:.15}], ores:['coal','iron','copper','gold','ruby','meteorite','prismore'], boost:{prismore:1.3,coal:.6}, gems:{emerald:{p:.016,cap:2}, diamond:{p:.012,cap:2}}},
  {name:'The Crust', rock:'crust', boards:8, d:[.82,.88], pre:[9,10], mixes:[{ember:1,crust:1},{crust:3,ember:.5},{crust:1}], ores:['coal','iron','copper','gold','ruby','meteorite','prismore'], boost:{prismore:1.25,gold:.6}, gems:{emerald:{p:.016,cap:2}, diamond:{p:.012,cap:2}}},
  {name:'Ancient Core', rock:'crust', boards:1, core:true, d:[0,0], pre:[0,0], mixes:[{crust:1}], ores:[]},
];
// board numbering: every board of the descent has one index, layer after layer
const Z_START=[]; { let n=0; ZONES.forEach((z,i)=>{ Z_START[i]=n; n+=z.boards; }); }
const BOARD_COUNT=ZONES.reduce((a,z)=>a+z.boards,0);
const CORE_IDX=BOARD_COUNT-1, CRUST_Z=6, MAGMA_Z=5;
const zoneOfIdx=i=>{ let z=0; for(let k=0;k<ZONES.length;k++) if(i>=Z_START[k]) z=k; return z; };
const jOfIdx=i=>i-Z_START[zoneOfIdx(i)];
const idxOf=(z,j)=>Z_START[z]+j;
// Tools: the pick you carry decides how deep you can dig. Layer z needs tool tier z (the Forest needs the branch tools you start with).
const TOOLS=[
  {id:'branch',  name:'Branch tools',       short:'Branch',       cost:{}},
  // v2.1.0: costs sized so a typical player needs a few replays per layer on top of its 8 boards (about 2 in the Forest, rising to
  // about 6 in Basalt), measured with tools/experiments/income.mjs. Digging straight down is rarely enough (backlog F-11 builds on this).
  // 3.0.0 (I-58): costs from the Resources tab (Nov 23), every tool with a 10-wood handle
  {id:'bone',    name:'Bone tools',         short:'Bone',         cost:{bone:24, wood:10}},
  {id:'copper',  name:'Copper tools',       short:'Copper',       cost:{copper:48, wood:10}},   // 50 in the Resources tab: 48 so a 3-star player never replays (topic 3)
  {id:'iron',    name:'Iron tools',         short:'Iron',         cost:{iron:40, wood:10}},
  {id:'steel',   name:'Steel tools',        short:'Steel',        cost:{iron:45, coal:90, wood:10}},
  // v2.7.0: Diamond tools (were Galaxy Alloy): diamond-tipped, on meteorite steel. Diamonds had no use once belt slots moved to stars. Internal id kept for saves.
  // Prism ore can't be part of their cost (Game Design topic 4 hoped so): it is mined only from Magmastone down, which these tools open
  {id:'galaxy',  name:'Diamond tools',      short:'Diamond',      cost:{iron:35, meteorite:10, diamond:6, wood:10}},
];
const toolNeeded=z=>Math.min(z,TOOLS.length-1);
// Craftable specials, made in Craft on the map. Never spawn randomly.
// Bone is mined only in the Forest; below it, bone comes from Fossils (FOSSIL_BONE), so potions stay scarce
const FOSSIL_BONE=[6,10];   // 3.0.0 (I-58): was 4-8; potions now need 6-8 bone
// Buried Treasure: [resource, least, most, weight above Granite, weight from Granite down]; deep down gems lean high
const TREASURE=[['iron',5,9,.35,.22],['gold',4,7,.30,.24],['emerald',2,4,.20,.29],['diamond',1,3,.15,.25]];
// what a random special pays when it is mined: {k: resource, n: how many, pts}
function specialHaul(m,zi,rnd){
  rnd=rnd||Math.random; const pts=0;   // random specials pay resources only (no points)
  if(m==='fossil') return {k:'bone', n:FOSSIL_BONE[0]+Math.floor(rnd()*(FOSSIL_BONE[1]-FOSSIL_BONE[0]+1)), pts};
  const deep=zi>=3, rows=TREASURE.map(([k,lo,hi,a,b])=>({k,lo,hi,w:deep?b:a})), tot=rows.reduce((t,r)=>t+r.w,0);
  let u=rnd()*tot, pick=rows[rows.length-1]; for(const r of rows){ if((u-=r.w)<0){ pick=r; break; } }
  let v=rnd(); if(deep&&(pick.k==='emerald'||pick.k==='diamond')) v=Math.pow(v,.55);
  return {k:pick.k, n:pick.lo+Math.min(pick.hi-pick.lo,Math.floor(v*(pick.hi-pick.lo+1))), pts};
}
// how many deals a potion lasts once drunk (v2.2.0: both potions; v2.1.2: Luck 7 -> 5)
const POTION_MOVES=15;   // v2.3.0: potions last 15 placements (5 deals before the rolling tray)
// Crafted specials (v2.4.0, F-13/F-16; the 3.0.0 set, F-24 / Game Design topic 5): made in Craft on the map and carried on the belt.
// kind: equip = dragged onto the board (needs the Workbench), potion = tapped to drink (needs the Brewing table). desc is the short line
// shown in Craft. Costs from the Resources tab (Nov 23): one special costs about what a board mines where it's first made, the top
// potions about two; prism ore goes into the Potion of Gravity (topic 4). Ids stay as saved: luck = the Potion of Fortune.
const RECIPES=[
  {m:'drill',        kind:'equip',  cost:{coal:9, copper:3},                                   desc:'Mines one row or column.'},
  {m:'blast',        kind:'equip',  cost:{coal:14, copper:4, iron:3},                          desc:'Mines a 3×3 patch.'},
  {m:'sledgehammer', kind:'equip',  cost:{wood:6, coal:18, copper:11, iron:4, gold:1, ruby:3}, desc:'Drops 3 columns to the bottom, then clears full rows.'},
  {m:'extractor',    kind:'equip',  cost:{coal:20, iron:4, gold:3, meteorite:2, ruby:4, emerald:1}, desc:'Pulls a joined cluster of ore and gems into your haul.'},
  {m:'rescue',       kind:'potion', cost:{bone:6, copper:5},                                   desc:'Undoes a cave-in, '+POTION_MOVES+' placements.'},
  {m:'luck',         kind:'potion', cost:{bone:6, iron:3, gold:2, ruby:2},                     desc:'Friendlier pieces and more finds, '+POTION_MOVES+' placements.'},
  {m:'sight',        kind:'potion', cost:{bone:8, copper:6, iron:4, gold:3, ruby:4, emerald:1}, desc:'Shows the next 2 pieces, '+POTION_MOVES+' placements.'},
  {m:'gravity',      kind:'potion', cost:{bone:8, gold:3, meteorite:3, prismore:2, ruby:10, emerald:2, diamond:1}, desc:'A placement may mine itself and what it touches, '+POTION_MOVES+' placements.'},
];
// Potion of Gravity (F-24): the chance, each placement while it lasts, that the piece and every block touching it are mined at once
const GRAVITY_CHANCE=.25;
// The belt (F-13, v2.4.0): 3 slots shared by equipment and potions. A run starts with 1; slots 2 and 3 open with the stars earned this run
// (v2.5.0, the user's call: stars, not resources; not spent). The Workbench (3.0.0, F-23) unlocks mining equipment, the brewing table potions.
// All kept for the run (dayState.wk), like tools.
// Star thresholds are first numbers: a typical player earns about 1.2 stars a board, so slot 2 comes around Slate/Granite and slot 3 deep down.
const BELT_MAX=3;
const WORKSHOP={
  bench: {id:'bench', name:'Workbench',     cost:{wood:8, coal:20}, desc:'Unlocks mining equipment.'},
  table: {id:'table', name:'Brewing table', cost:{wood:8, bone:4, copper:8, iron:4, ruby:8}, desc:'Unlocks potions.'},
  belt2: {id:'belt2', name:'Belt slot 2',   cost:{}, stars:24, desc:'Carry a second item into every board.'},
  belt3: {id:'belt3', name:'Belt slot 3',   cost:{}, stars:60, desc:'Carry a third item into every board.', needs:'belt2'},
};

// Daily boosts (v2.9.0, I-45; the user's call): most days have none. Fridays, Saturdays and Sundays (Pacific days) and a few holidays get
// one boost, chosen from the date: a little more ore, gems or random specials. Holidays get the stronger ones. Forge Day is gone
// (tools are forged when you reach a new layer, so a cheaper-tools day made no sense). modifierFor(day) is null on a day with no boost.
const MODIFIERS=[
  {id:'ore_10',   name:'Rich Seams',     desc:'10% more ore today.',                                            oreAll:1.1},
  {id:'ore_20',   name:'Mother Lode',    desc:'20% more ore today.',                                            oreAll:1.2,  strong:true},
  {id:'gem_5',    name:'Glimmer',        desc:'5% more emeralds and diamonds today.',                           gemMul:1.05},
  {id:'gem_10',   name:'Gem Fever',      desc:'10% more emeralds and diamonds today.',                          gemMul:1.1,  strong:true},
  {id:'find_5',   name:'Lucky Finds',    desc:'Fossils and Buried Treasure turn up 5% more often today.',       specialMul:1.05},
  {id:'find_10',  name:'Treasure Day',   desc:'Fossils and Buried Treasure turn up 10% more often today.',      specialMul:1.1, strong:true},
];
// holidays (a first, simple list; the user may widen it later): fixed dates, plus US Thanksgiving (the fourth Thursday of November)
const HOLIDAYS={'01-01':"New Year's Day",'02-14':"Valentine's Day",'10-31':'Halloween','12-24':'Christmas Eve','12-25':'Christmas Day','12-31':"New Year's Eve"};
function holidayFor(day){ const [y,m,d]=String(day).split('-').map(Number); if(!y||!m||!d) return null;
  const md=`${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`; if(HOLIDAYS[md]) return HOLIDAYS[md];
  if(m===11){ const first=new Date(Date.UTC(y,10,1)).getUTCDay(), thu=1+((4-first+7)%7)+21; if(d===thu) return 'Thanksgiving'; }
  return null; }
const weekdayOf=day=>{ const [y,m,d]=String(day).split('-').map(Number); return new Date(Date.UTC(y,m-1,d)).getUTCDay(); };   // 0 Sunday .. 6 Saturday
function modifierFor(day){
  const hol=holidayFor(day), wd=weekdayOf(day); if(!hol&&!(wd===5||wd===6||wd===0)) return null;
  const pool=MODIFIERS.filter(m=>!!m.strong===!!hol), m=pool[hashStr('mod:'+day)%pool.length];   // v2.9.2 (I-50): weekends get the small boosts, holidays the strong ones
  return hol?{...m,holiday:hol,desc:`${GREET[hol]||`Happy ${hol}!`} ${m.desc}`}:m; }
const GREET={"New Year's Day":'Happy New Year!',"Christmas Eve":'Merry Christmas!','Christmas Day':'Merry Christmas!',"New Year's Eve":'Happy New Year!'};
// what forging a tool costs on a given day
const toolCost=(tier,mod)=>{ const m=(mod&&mod.toolMul)||1; return Object.fromEntries(Object.entries(TOOLS[tier].cost).map(([k,v])=>[k,Math.ceil(v*m)])); };
// ---------- Scoring and stars (v2.0.4, I-15): points come from play, never from resources ----------
// Skill shows in multi-line clears (combo), clears in a row (streak) and All Clears; the 10 points a block are the same for everyone.
// Numbers set with tools/experiments/score2.mjs (bots on the real dealer); re-check them after playtests.
const SCORE={
  block:10,                       // every block placed
  line:100,                       // every line cleared
  combo:[0,0,250,600,1200],       // extra for clearing 2 / 3 / 4+ lines with one placement (Double, Triple, Quad)
  streakStep:30, streakMax:300,   // a clearing placement right after another: +30 for each clear in the run after the first, up to +300 (v2.8.0: was 50/500; lowered with the grace so scores stay level)
  streakGrace:1,                  // v2.8.0: a streak of 2+ survives one placement that clears nothing (it dims); a second one in a row ends it
  allClear:250,                   // the board emptied, on top of the clear's own points, where a board has no star lines (3.0.0: allClearBonus)
  // 3.0.0 (Game Design topic 5): specials and potions never add or take away points (it was +150/+200/+350 for the Star Drill, Blast Charge
  // and Sledgehammer, -150/-250 for the potions). Lines a special clears score like any clear.
};
const comboBonus=n=>n<2?0:SCORE.combo[Math.min(n,SCORE.combo.length-1)];
const streakBonus=st=>st<2?0:Math.min(SCORE.streakMax,SCORE.streakStep*(st-1));
// the streak after a placement: a clear adds one and relights it; a placement that clears nothing dims a streak of 2+ once (the grace),
// and a second one in a row ends it. Shared by the game and the simulators.
function stepStreak(st,dim,lines){ if(lines) return {st:st+1,dim:false}; if(SCORE.streakGrace&&st>=2&&!dim) return {st,dim:true}; return {st:0,dim:false}; }
// points for one placement: cells placed, lines it cleared, streak = clearing placements in a row including this one
// allClear: true, or the board's All Clear bonus (allClearBonus)
function placePoints(cells,lines,streak,allClear){
  const p={block:SCORE.block*cells, line:SCORE.line*lines, combo:comboBonus(lines), streak:lines?streakBonus(streak):0, allClear:lines&&allClear?(allClear===true?SCORE.allClear:+allClear):0};
  p.total=p.block+p.line+p.combo+p.streak+p.allClear; return p;
}
// Before v2.4.0 a board was a fixed number of deals (3 pieces each). Boards are endless now (F-14); DEALS×3 is kept as each layer's
// reference length: the dealer's grace before it hardens, and what the ore budget is spread over (orePer).
const DEALS=[4,5,5,6,6,7,7,0];
// The grace (3.0.0, I-56): how many placements every board deals with its full promise before the dealer hardens, the same on every
// layer (it grew with depth before, 12-21). Challenging keeps the promise for 40% of it (ramp.graceMul).
const GRACE=12;
// Difficulty (v2.6.0, Settings; Casual by default; reworked in 3.0.0, I-56 / Game Design topic 6). Both share one set of star lines.
// Casual: every piece keeps the promise that the tray plus it can be placed for the grace, crowded-board help, and the quiet help after
// repeated cave-ins on a board (tilt). Challenging: a quarter of pieces carry no promise from the start, the promise lasts 40% as long, no
// help; its dealer is eased layer by layer where needed to meet its targets (ease: taken off the dealer difficulty and the share of awkward pieces, and added to how long the promise lasts), and it pays +20% ore and gems
// (oreMul) and 1.3x Fossils and Buried Treasure (findMul). oreRate: how much ore each piece carries (Casual boards last longer), set so a
// cleared board hauls what the Resources tab says (npm run test:balance checks both).
const DIFFS={
  casual:      {id:'casual', name:'Casual', ramp:{wild0:0, graceMul:1, mercy:1}, tilt:true, oreRate:.6, oreMul:1, findMul:1, ease:0},
  challenging: {id:'challenging', name:'Challenging', ramp:{wild0:.25, graceMul:.4, mercy:0}, tilt:false, oreRate:.7, oreMul:1.2, findMul:1.3, ease:[-.07,.03,.22,.15,.1,.06,.09,0]},
};
// Star lines (3.0.0: one set for both difficulties), set from target first-star rates for the typical player (the "mid" bot): Casual about
// 92% in the Forest down to 55% in the Crust, Challenging about 70% down to 30%; the 3-star line so a 3-star board mines about 1.5x a
// 1-star one (Game Design topic 4), the 2-star line halfway. Board 1-1 (the tutorial) has a lower 1-star line.
// Set with tools/experiments/tune3.mjs (Dec 2026); the 1-star lines smoothed so they climb layer by layer.
const STAR_LINES=[[2450,3100,3700],[2700,3400,4100],[3200,4050,4850],[3400,4300,5150],[3450,4350,5200],[3500,4400,5250],[3550,4450,5350],[]];
const FIRST_BOARD_STARS=[1350,3100,3700];
// All Clears reward planning (3.0.1, I-57): per layer [fewest placements, most placements, setups per board]. A setup is only offered on a
// tidy board (every block within one or two rows or columns; core.js acSetup).
const AC_PLAN=[[2,2,2],[2,2,2],[3,4,2],[3,4,2],[3,4,2],[4,4,1],[4,4,1],[0,0,0]];
const diffOf=id=>DIFFS[id]||DIFFS.casual;
// 3.0.0 (I-57): an All Clear pays 5% of the board's 3-star line (it was a flat 250)
const allClearBonus=starAt=>starAt&&starAt[2]?Math.round(starAt[2]*.05/10)*10:SCORE.allClear;
const starsFromScore=(score,at)=>at.reduce((n,v)=>n+(score>=v?1:0),0);
// each star after the first adds 10% of the 1-star line to the day's points when the board is banked
const starBonus=(stars,line1)=>Math.max(0,stars-1)*Math.round(line1*.1/10)*10;
// Resources: each board deals a fixed budget of ore and gems (no luck in how much, only in where). Whole numbers are certain, the
// fraction is a chance per board (0.4 emerald = a 40% chance of one). Today's twist multiplies it. Wood comes from logs, not the budget.
// Set from the average haul per board in v2.0.3 (tools/experiments/alloc.mjs), then checked with npm run test:balance (Forest bone and
// Basalt meteorite raised: a share of every budget stays on the board unmined), so tools take about as long to forge as before.
const ORE_BUDGET=[
  {coal:2.5, bone:2.96},
  {coal:9.12, copper:5.73, ruby:1.77, bone:0.75},
  {coal:8.54, copper:5.15, iron:4.53, ruby:2.4, emerald:0.67},
  {coal:8.7, iron:5.47, copper:4.37, ruby:3.42, gold:1.15, emerald:0.94, diamond:0.6},
  {coal:8.91, iron:5.6, copper:2.68, gold:0.81, ruby:3.08, meteorite:2.32, emerald:1.36, diamond:1.17},
  {coal:8.34, iron:3.85, copper:3.38, gold:1.61, ruby:2.47, meteorite:3.47, prismore:1.26, emerald:1.85, diamond:1.63},
  {coal:6.65, iron:2.85, copper:3.11, gold:1.28, ruby:1.73, meteorite:3.21, prismore:1.17, emerald:1.47, diamond:1.59},
  {},
];
const STAR_ORES=['coal','bone','copper','iron','ruby','gold','meteorite','prismore','emerald','diamond'];   // the ores and gems (not wood or rock)
const STASH_KEYS=['wood','bone','coal','copper','iron','gold','meteorite','prismore','ruby','emerald','diamond'];
const GEM_KEYS=['ruby','emerald','diamond'];


const BASE_MATS=['grass','dirt','sand','log','stone','granite','deep','ember','obsidian','crust'];   // bulk filler blocks (everything else on the board is ore, a gem or a special)
// Core fragments (3.0.0, F-25): each one held adds 3% ore and gems, up to 5 (+15%), on top of the day's boost (so at most +25% on a weekend, +35% on a holiday)
const FRAG_BONUS=.03, FRAG_MAX=5;
// Everything that defines a board from the zone table, shared by the game and the simulator. frags: core fragments held
function boardParams(zi,j,mod,diff,frags){
  const df=diffOf(diff), fb=FRAG_BONUS*Math.max(0,Math.min(FRAG_MAX,frags||0));
  const z=ZONES[zi], n=z.boards, f=n>1?j/(n-1):0;
  const oreAll=((mod&&mod.oreAll)||1)+fb, gemMul=((mod&&mod.gemMul)||1)+fb;
  const oreMul=k=>((mod&&mod.ore&&mod.ore[k])||1)*oreAll;   // today's boost (and the fragments) on one ore
  const oreBoost={...(z.boost||{})}; z.ores.forEach(k=>{ if(oreMul(k)!==1) oreBoost[k]=(oreBoost[k]||1)*oreMul(k); });
  const gems={}; Object.entries(z.gems||{}).forEach(([k,g])=>{ gems[k]=gemMul!==1?{p:g.p*gemMul,cap:g.cap+((mod&&mod.gemCapAdd)||0)}:g; });
  const ores=z.ores.filter(k=>((z.oreFrom&&z.oreFrom[k])||0)<=j);
  // this board's ore budget: only what the board can carry, times today's twist
  const budget={}; Object.entries(ORE_BUDGET[zi]||{}).forEach(([k,v])=>{ const gem=!!(z.gems&&z.gems[k]); if(!ores.includes(k)&&!gem) return;
    budget[k]=v*(gem?gemMul:oreMul(k))*df.oreMul; });
  // endless boards (F-14, v2.4.0): the budget becomes a rate per piece dealt, over the old board length (DEALS×3 pieces)
  const orePer={}, oreCap={}; Object.entries(budget).forEach(([k,v])=>{ if(!DEALS[zi]) return; orePer[k]=df.oreRate*v/(DEALS[zi]*3); if(!ORES[k]) oreCap[k]=Math.max(1,Math.ceil(v*2)); });   // gems: at most twice the old budget a board
  const base=z.mixes[Math.min(z.mixes.length-1,Math.round(f*(z.mixes.length-1)))];
  const starAt=z.core?[]:(zi===0&&j===0?FIRST_BOARD_STARS:STAR_LINES[zi]).slice();
  const ease=(df.ease&&df.ease[zi])||0;   // Challenging's dealer, eased where its first-star target needs it
  return { zone:zi, j, starAt, deals:DEALS[zi], budget, orePer, oreCap, zoneName:z.name, rock:z.rock, base, ores, oreBoost, gems, specialMul:((mod&&mod.specialMul)||1)*df.findMul, tilt:df.tilt, acPlan:AC_PLAN[zi].slice(0,2), acMax:AC_PLAN[zi][2],
    target:starAt[0]||0, grace:GRACE, ramp:ease?{...df.ramp,wild0:Math.max(0,df.ramp.wild0-ease),graceMul:Math.min(1,df.ramp.graceMul+Math.max(0,ease))}:df.ramp, diff:df.id, core:!!z.core, d:Math.min(.97,Math.max(0,z.d[0]+(z.d[1]-z.d[0])*f-ease)), pre:Math.round(z.pre[0]+(z.pre[1]-z.pre[0])*f) };
}
const lineName=n=> n>=5?'Mega!' : n===4?'Quad!' : n===3?'Triple!' : n===2?'Double!' : '';
const api={AC_PLAN,GRAVITY_CHANCE,GRACE,allClearBonus,FRAG_BONUS,FRAG_MAX,DIFFS,diffOf,POTION_MOVES,WORKSHOP,BELT_MAX,SCORE,comboBonus,streakBonus,stepStreak,placePoints,DEALS,STAR_LINES,FIRST_BOARD_STARS,starsFromScore,ORE_BUDGET,FOSSIL_BONE,TREASURE,specialHaul,MODIFIERS,modifierFor,holidayFor,toolCost,TOOLS,toolNeeded,Z_START,CORE_IDX,CRUST_Z,MAGMA_Z,zoneOfIdx,jOfIdx,idxOf,STAR_ORES,starBonus,lineName,GEM_KEYS,boardParams,BASE_MATS,rng,hashStr,ORES,VAL,SPECIAL_RATE,SPECIAL_MIX,DROPS,tierOf,ZONES,BOARD_COUNT,RECIPES,STASH_KEYS};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.DeepcoreData=api;
})(typeof self!=='undefined'?self:globalThis);
