// The game screen layer, split into plain scripts that share one scope: a name declared at the top of one part can be used
// in every later one. src/parts.js lists the parts in order; index.html runs them one after another in one go, once the sprites
// have loaded, so nothing (a resize, a tap) can land between two parts. This first part borrows names from the engine scripts.
const N = 8, T = 16;
const A = window.DCA || { track(){}, attempt(){}, setScreen(){}, setBoard(){}, isOn:()=>false, canConfigure:()=>false, setOptOut(){} };
const {GRAVITY_CHANCE,POTION_MOVES,WORKSHOP,BELT_MAX,FOSSIL_BONE,specialHaul,stepStreak,rng,hashStr,ORES,VAL,SPECIAL_RATE,SPECIAL_MIX,DROPS,tierOf,ZONES,BOARD_COUNT,RECIPES,STASH_KEYS,GEM_KEYS,lineName,STAR_ORES,SCORE,placePoints,starsFromScore,starBonus,modifierFor,toolCost,TOOLS,toolNeeded,Z_START,CORE_IDX,zoneOfIdx,jOfIdx,idxOf}=DeepcoreData;
const M=DeepcoreMaps, Meta=DeepcoreMeta;
const {SHAPES,SHAPE_STRS,SHAPE_BY_KEY,applyMove,countHoles,hasLockedHole,healthy,solveCount,pocketInfo,getBit,bitOf,chooseSet,chooseNext,chooseTray,BIG_IDS,pickWeighted,rankMoves,rampD,wildOf,orePiece,RAMP}=DeepcoreCore;
const FONT_D = '"Jersey 10", "Courier New", monospace';
