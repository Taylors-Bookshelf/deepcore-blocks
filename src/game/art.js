// Block art and the block catalog: procedural textures, MATS, the sprite pipeline (TEX, OVERC, SPR) built from the design PNGs.
// ---------- texture helpers (procedural, original 16×16 pixel art) ----------
function hex(h){ return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; }
function shade(rgb,f){ return rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))); }

// palettes ordered dark → light
const PAL = {
  stone:   ['#656565','#717171','#7c7c7c','#878787','#939393'],
  granite: ['#8c7f84','#988b90','#a4979b','#b0a4a8','#bcb1b4'],
  deep:    ['#3b3f4d','#454a59','#4f5565','#5a6072','#666d80'],
  dirt:    ['#5b402d','#6a4b35','#79573d','#876246','#966e4f'],
  sand:    ['#cbbf8d','#d5ca98','#ddd2a3','#e4daad','#ebe2b9'],
  grass:   ['#477a29','#528b2f','#5e9c37','#69aa3f','#76b749'],
  ember:   ['#6a1d1b','#7d2522','#902e29','#a2382f','#b44436'],
  obsidian:['#2b1f3d','#36284d','#43325e','#503c70','#5f4884'],
  bark:    ['#3b2b17','#4b371f','#5a4427','#69502f','#775c38'],
};

// ---------- BLOCK CATALOG ----------
// kind: base (bulk filler) · ore · gem · special
const MATS = {
  // base blocks — the bulk of every piece; clearing mines their resource
  grass:   {kind:'base', gen:'grass',  drop:'dirt'},   // surface look of dirt
  dirt:    {kind:'base', gen:'dirt',   drop:'dirt'},
  sand:    {kind:'base', gen:'sand',   drop:'sand'},
  log:     {kind:'base', gen:'log',    drop:'wood'},
  stone:   {kind:'base', gen:'stone',  drop:'stone'},
  granite: {kind:'base', gen:'granite', drop:'granite'},
  deep:    {kind:'base', gen:'deep',   drop:'deep'},
  ember:   {kind:'base', gen:'ember',  drop:'ember'},
  obsidian:{kind:'base', gen:'obsidian', drop:'obsidian'},
  crust:   {kind:'base', gen:'crust',  drop:'crust'},
  // ores — drawn on the level's host rock (stone, deep stone or ember rock)
  coal:    {kind:'ore', style:'blob',  ore:'#1e1e1e', hi:'#6e6e6e', dk:'#0a0a0a', rimDark:'#b3aca0', drop:'coal'},
  copper:  {kind:'ore', style:'blob',  ore:'#f08a3c', hi:'#ffc896', dk:'#2fbf9a', drop:'copper'},
  ruby:    {kind:'gem', cut:'oval', ore:'#ff3b55', hi:'#ffd0d6', facets:{X:'#3a0610',L:'#ffd0d6',H:'#ff5a6e',M:'#d81e3a',D:'#8a0e24'}, drop:'ruby'},
  iron:    {kind:'ore', style:'fleck', ore:'#e3cdb8', hi:'#ffffff', dk:'#9a8070', drop:'iron'},
  gold:    {kind:'ore', style:'fleck', ore:'#ffd21a', hi:'#fff6b0', dk:'#d27a00', spark:'#ffffff', drop:'gold'},
  bone:    {kind:'ore', style:'shard', ore:'#efe6cf', hi:'#ffffff', dk:'#a89878', drop:'bone'},
  meteorite:{kind:'ore', style:'blob', ore:'#4a4466', hi:'#c8b8ff', dk:'#1a1828', spark:'#9fe8ff', drop:'meteorite'},
  prismore:{kind:'ore', style:'shard', ore:'#ff7ad9', hi:'#ffffff', dk:'#6ae3ff', spark:'#fff6b0', drop:'prismore'},
  // gems
  diamond: {kind:'gem', cut:'brilliant', ore:'#7fe8ff', hi:'#ffffff', facets:{X:'#0e3446',L:'#ffffff',H:'#c2f4ff',M:'#5cc8ee',D:'#2a86b8'}, drop:'diamond'},
  emerald: {kind:'gem', cut:'step', ore:'#22c25a', hi:'#b6ffc9', facets:{X:'#05301a',L:'#c8ffd6',H:'#4fe07f',M:'#17a64a',D:'#0a6a2c'}, drop:'emerald'},
  // special blocks — ultra-rare, Medium and up; trigger when their line clears
  blast:   {kind:'special', gen:'blast',    drop:null, name:'Blast Charge',    pts:0},   // crafted specials score no points (3.0.0)
  fossil:  {kind:'special', gen:'fossil',   drop:null, name:'Fossil',          pts:0},   // random specials pay resources only
  treasure:{kind:'special', gen:'treasure', drop:null, name:'Buried treasure', pts:0},
  sledgehammer:{kind:'special', gen:'sledgehammer', drop:null, name:'Sledgehammer', pts:0},
  drill:{kind:'special', gen:'drill', drop:null, name:'Star Drill', pts:0},   // F-16: crafted only, dragged to an edge of the board (never on the board itself)
  rescue:{kind:'potion', gen:'rescue', drop:null, name:'Potion of Protection', pts:0},
  luck:{kind:'potion', gen:'luck', drop:null, name:'Potion of Fortune', pts:0},   // the Potion of Luck until 3.0.0 (the id stays for saves)
  // 3.0.0 (F-24): new specials, crafted only
  extractor:{kind:'special', gen:'extractor', drop:null, name:'Matter Extractor', pts:0},
  sight:{kind:'potion', gen:'sight', drop:null, name:'Potion of Sight', pts:0},
  gravity:{kind:'potion', gen:'gravity', drop:null, name:'Potion of Gravity', pts:0},
};
const FX = {
  grass:['#5e9c37','#6a4b35'], dirt:['#79573d','#5b402d'], sand:['#ddd2a3','#cbbf8d'], log:['#5a4427','#3b2b17'],
  stone:['#7c7c7c','#656565'], granite:['#a4979b','#8c7f84'], deep:['#4a4a51','#36363d'], obsidian:['#5a5f6e','#8a90a2'], ember:['#88312e','#561818'], crust:['#ffb04a','#5a1a0a'],
  blast:['#ffd23f','#ff6a1f'], fossil:['#fbf3dc','#c6a066'], treasure:['#ffe36a','#f5c93c'], sledgehammer:['#ffd23f','#9fb4cc'], drill:['#e8ecf2','#9aa0aa'], rescue:['#ff6a9a','#ffd0e0'], extractor:['#ff5a4a','#e8ecf2'], sight:['#b58cff','#efe2ff'], gravity:['#4a7cff','#c8d8ff'], luck:['#7dff9a','#ffe36a'],
};
Object.entries(MATS).forEach(([k,m])=>{ if(!FX[k]) FX[k]=[m.ore,m.hi]; });


// Fixed inclusion layout per ore: 3 pieces, seeded only by the ore's name so every rock shows the same pattern
const INCL={};
const BIG_NUGGETS=[
  [[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2]],
  [[0,0],[1,0],[0,1],[1,1],[2,1],[1,2]],
  [[1,0],[0,1],[1,1],[2,1],[1,2],[2,2]],
  [[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]],
  [[1,0],[0,1],[1,1],[2,1],[1,2]],
];
const FLECKS=[[[0,0],[1,0],[2,0],[1,1],[2,1],[2,2]],[[0,0],[0,1],[1,1],[2,1],[1,2],[2,2]],[[1,0],[2,0],[0,1],[1,1],[2,1],[1,2]]];
const SHARDS=[[[0,0],[1,0],[1,1],[2,1],[2,2],[3,2],[3,3]],[[3,0],[2,0],[2,1],[1,1],[1,2],[0,2],[0,3]],[[0,0],[1,1],[1,0],[2,1],[2,2],[3,3],[3,2]]];
const LAYOUTS=[[[2,2],[10,4],[4,10]],[[9,1],[2,6],[9,10]],[[3,1],[10,7],[2,11]],[[2,3],[9,2],[7,10]],[[8,2],[2,8],[10,10]]];
function inclusionMask(key,style){
  if(INCL[key]) return INCL[key];
  let h=0; for(const ch of key) h=(h*31+ch.charCodeAt(0))>>>0;
  const ri=rng(h+77), lay=LAYOUTS[h%LAYOUTS.length];
  const shapes = style==='fleck'?FLECKS : style==='shard'?SHARDS : BIG_NUGGETS;
  const mask=new Map();
  lay.forEach(([ox,oy])=>{
    const shape=shapes[Math.floor(ri()*shapes.length)];
    const cells=shape.map(([a,b])=>[ox+a,oy+b]).filter(([a,b])=>a>=1&&b>=1&&a<T-1&&b<T-1);
    let lo=cells[0], hiC=cells[0]; cells.forEach(cc=>{ if(cc[0]+cc[1]<lo[0]+lo[1]) lo=cc; if(cc[0]+cc[1]>hiC[0]+hiC[1]) hiC=cc; });
    cells.forEach(cc=>mask.set(cc[0]+','+cc[1], cc===lo?'hi':cc===hiC?'dk':'ore'));
    if(MATS[key].spark){ const mid=cells[Math.floor(cells.length/2)]; if(mid!==lo&&mid!==hiC) mask.set(mid[0]+','+mid[1],'spark'); }
  });
  INCL[key]=mask; return mask;
}
function makeTex(key, seedN, rock, ov){
  const m = MATS[key], r = rng(7919*(seedN+5)+13);
  const c=document.createElement('canvas'); c.width=c.height=T;
  const x=c.getContext('2d'); const img=x.createImageData(T,T); const d=img.data;
  const px=(i,j,rgb)=>{ if(i<0||j<0||i>=T||j>=T) return; const k=(j*T+i)*4; d[k]=rgb[0];d[k+1]=rgb[1];d[k+2]=rgb[2];d[k+3]=255; };
  const get=(i,j)=>{ const k=(j*T+i)*4; return [d[k],d[k+1],d[k+2]]; };
  const cluster=(palName,mix=.55)=>{
    const p=PAL[palName].map(hex); const cl=[]; for(let k=0;k<64;k++) cl.push(r());
    for(let j=0;j<T;j++)for(let i=0;i<T;i++){ const v=mix*cl[(j>>1)*8+(i>>1)]+(1-mix)*r(); px(i,j,p[Math.min(p.length-1,Math.floor(v*p.length))]); }
  };
  const rockBase=(rk)=>{
    if(rk==='granite'){ cluster('granite',.5); for(let n=0;n<16;n++){ const i=Math.floor(r()*14), j=Math.floor(r()*15); px(i,j,hex(r()<.5?'#4d4347':'#e2d9da')); if(r()<.5) px(i+1,j,hex('#6b5f63')); } }
    else if(rk==='stone'){ cluster('stone',.6); for(let n=0;n<6;n++){ const i=Math.floor(r()*14), j=Math.floor(r()*16); px(i,j,hex('#5d5d5d')); px(i+1,j,hex('#5d5d5d')); } }
    else if(rk==='deep'){ cluster('deep',.5); for(let j=1;j<T;j+=4) for(let i=0;i<T;i++) if(r()<.55) px(i,j,shade(get(i,j),.78)); }
    else if(rk==='obsidian'){ cluster('obsidian',.55);
      for(let n=0;n<5;n++){ let i=Math.floor(r()*T), j=Math.floor(r()*T); for(let s=0;s<4;s++){ px(i,j,hex(s===0?'#a98ad8':'#7a5cad')); i=(i+1)%T; j=(j+(r()<.5?1:0))%T; } } }
    else if(rk==='crust'){ cluster('ember',.4); for(let n=0;n<5;n++){ let i=Math.floor(r()*T), j=Math.floor(r()*T); for(let s2=0;s2<6;s2++){ px(i,j,hex(s2%2?'#ffb04a':'#ffe58a')); i=(i+(r()<.5?1:-1)+T)%T; j=(j+1)%T; } } }
    else if(rk==='dirt'){ cluster('dirt',.45); }
    else { cluster('ember',.5);
      for(let n=0;n<4;n++){ let i=Math.floor(r()*T), j=Math.floor(r()*T); for(let s=0;s<5;s++){ px(i,j,hex('#3e0f0f')); i=(i+(r()<.6?1:0))%T; j=(j+1)%T; } }
      for(let n=0;n<6;n++) px(Math.floor(r()*T),Math.floor(r()*T),hex('#b14a3c')); }
  };
  const DARK_ROCK = rock==='deep'||rock==='ember'||rock==='obsidian'||rock==='crust';
  // ore inclusions: one fixed arrangement of 3 pieces per ore, identical on every host rock
  const inclusions=(style,col)=>{
    const mask=inclusionMask(key,style);
    const rim = col.rim ? hex(col.rim) : null;
    mask.forEach((_,k)=>{ const [a,b]=k.split(',').map(Number);
      [[1,0],[-1,0],[0,1],[0,-1],[1,1]].forEach(([dx,dy])=>{ const kk=(a+dx)+','+(b+dy); if(!mask.has(kk)){
        const isShadow = dx===1&&dy===1;
        px(a+dx,b+dy, rim ? (isShadow?shade(rim,.8):rim) : hex(isShadow?'#050302':'#140d08')); } }); });
    mask.forEach((t,k)=>{ const [a,b]=k.split(',').map(Number); px(a,b,hex(t==='spark'?col.spark:col[t])); });
  };
  // a faceted cut gem sprite: X outline, L/H/M/D light→dark facets
  const gem=(sprite,col,ox,oy)=>{ sprite.forEach((row,j)=>[...row].forEach((ch,i)=>{ if(col[ch]) px(ox+i,oy+j,hex(col[ch])); })); };
  const sparkle=(a,b,c1,c2)=>{ px(a,b,hex(c1)); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>px(a+dx,b+dy,hex(c2))); };
  const gen = (m.kind==='ore'||m.kind==='gem') ? 'ore' : m.gen;
  switch(gen){
    case 'stone': case 'granite': case 'deep': case 'ember': case 'obsidian': case 'crust': rockBase(gen); break;
    case 'dirt': cluster('dirt',.45); for(let n=0;n<10;n++) px(Math.floor(r()*T),Math.floor(r()*T),hex(r()<.5?'#4a3424':'#a07a58')); break;
    case 'sand': cluster('sand',.3); for(let n=0;n<8;n++) px(Math.floor(r()*T),Math.floor(r()*T),hex('#bfb281')); break;
    case 'grass': {
      cluster('dirt',.45); for(let n=0;n<8;n++) px(Math.floor(r()*T),5+Math.floor(r()*11),hex('#4a3424'));
      const g=PAL.grass.map(hex);
      for(let i=0;i<T;i++){ let depth=3+(r()<.5?1:0); if(r()<.3) depth+=1+Math.floor(r()*2);
        for(let j=0;j<depth;j++) px(i,j,g[Math.min(4,Math.floor((j===0?.6:.25+r()*.75)*5))]);
        px(i,depth,shade(get(i,depth),.78)); }
      break; }
    case 'log': {
      const p=PAL.bark.map(hex);
      for(let i=0;i<T;i++){ let idx=1+((i*7+Math.floor(r()*3))%4), run=0;
        for(let j=0;j<T;j++){ if(run--<=0){ idx=Math.max(1,Math.min(4,idx+Math.round(r()*2-1))); run=2+Math.floor(r()*4); } px(i,j,p[idx]); } }
      for(let n=0;n<4;n++){ const i=Math.floor(r()*T), j0=Math.floor(r()*12), len=3+Math.floor(r()*5); for(let j=j0;j<Math.min(T,j0+len);j++) px(i,j,p[0]); }
      break; }
    case 'ore':
      rockBase(rock);
      if(m.kind==='gem'){
        const S = GEM_SPR[m.cut];
        const spots = m.cut==='brilliant' ? [[1,2],[8,8]] : m.cut==='oval' ? [[1,2],[7,8]] : [[2,1],[9,8]];
        spots.forEach(([a,b])=>{ // dark socket shadow under each stone
          S.forEach((row,j)=>[...row].forEach((ch,i)=>{ if(ch!=='.') px(a+i+1,b+j+1,shade(get(a+i+1,b+j+1),.55)); }));
          gem(S,m.facets,a,b); });
        sparkle(spots[0][0]+1,spots[0][1]+1,'#ffffff',m.facets.H);
        px(13,2,hex('#ffffff')); px(3,13,hex(m.facets.H));
      } else {
        inclusions(m.style||'blob', {ore:m.ore,hi:m.hi,dk:m.dk,spark:m.spark, rim:(m.rimDark&&DARK_ROCK)?m.rimDark:null});
      }
      break;
    case 'blast': {
      // riveted iron casing around a white-hot core
      const steel=['#24242a','#2e2e35','#38383f'].map(hex);
      for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,steel[Math.floor(r()*3)]);
      for(let i=1;i<T-1;i++){ px(i,1,hex('#5c5c66')); px(1,i,hex('#5c5c66')); px(i,T-2,hex('#17171b')); px(T-2,i,hex('#17171b')); }
      [[2,2],[13,2],[2,13],[13,13]].forEach(([a,b])=>{ px(a,b,hex('#9a9aa6')); px(a+1,b+1,hex('#111114')); });
      const ramp=['#ffffff','#fff6b8','#ffd23f','#ff9a1f','#e2481a','#8a1e10'];
      for(let j=3;j<13;j++)for(let i=3;i<13;i++){ const dd=Math.hypot(i-7.5,j-7.5)+(r()-.5)*.5; const k=Math.floor(dd/1.05); if(k<ramp.length) px(i,j,hex(ramp[k])); }
      // vents
      [[7,3],[8,3],[7,12],[8,12],[3,7],[3,8],[12,7],[12,8]].forEach(([a,b])=>px(a,b,hex('#ffb23a')));
      sparkle(13,5,'#fff6b8','#ff9a1f'); px(11,2,hex('#ffd23f'));
      break; }
    case 'fossil': {
      // sandstone with a ridged ammonite
      const sand=['#a8844e','#b8925a','#c6a066','#d2ad73'].map(hex);
      for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,sand[Math.floor(r()*4)]);
      for(let j=0;j<T;j++)for(let i=0;i<T;i++){
        const dx=i-7.5, dy=j-7.5, rr=Math.hypot(dx,dy); if(rr>6.7) continue;
        if(rr>6.0){ px(i,j,hex('#6b5332')); continue; }
        const th=Math.atan2(dy,dx); const u=rr/2.1 - (th+Math.PI)/(2*Math.PI); const fr=u-Math.floor(u);
        const rib=(Math.floor((th+Math.PI)/(Math.PI/7))%2)===0;
        let col = fr<.34 ? (fr<.17?'#5e4a2c':'#8a7148') : (dx+dy<-2 ? '#fbf3dc' : rib ? '#e9dcb8' : '#d9c9a0');
        px(i,j,hex(col));
      }
      sparkle(12,3,'#fffbe8','#ffe9a8'); px(3,12,hex('#fff4c8')); px(5,4,hex('#ffffff'));
      break; }
    case 'sledgehammer': {
      // fallback art (the design package's sprite is used when it loads)
      const bg=['#121826','#172033','#1c2740'].map(hex);
      for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      for(let i=2;i<14;i++){ px(i,1,hex('#5a6270')); px(i,2,hex('#2e333c')); }
      [[2,1],[3,1],[12,1],[13,1]].forEach(([a,b])=>px(a,b,hex('#1a1d22'))); px(2,2,hex('#111316')); px(13,2,hex('#111316'));
      for(let j=3;j<11;j++) for(let i=5;i<11;i++) px(i,j,hex(i===5?'#ffe58a':i===10?'#b8860b':(j%3===0?'#c9960f':'#f2b81c')));
      for(let i=5;i<11;i++){ px(i,3,hex('#3a3f48')); px(i,10,hex('#3a3f48')); }
      px(7,6,hex('#2a2a2a')); px(8,6,hex('#2a2a2a')); px(7,7,hex('#2a2a2a')); px(8,7,hex('#2a2a2a'));
      for(let j=11;j<14;j++){ px(7,j,hex('#d8e2ee')); px(8,j,hex('#7d8a9e')); }
      px(7,14,hex('#ffffff')); px(8,14,hex('#b8c4d4')); px(7,15,hex('#e4ecf6'));
      [[2,10],[13,12],[12,5]].forEach(([a,b])=>{ px(a,b,hex('#fff6b8')); px(a+1,b,hex('#ffd23f')); px(a-1,b,hex('#ffd23f')); px(a,b+1,hex('#ffd23f')); px(a,b-1,hex('#ffd23f')); });
      break; }
    case 'drill': {
      // a classic miner's star drill: a long steel rod, the battered striking end bottom-left, the star-shaped bit top-right
      const bg=['#121826','#172033','#1c2740'].map(hex);
      if(!ov) for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      const pm=new Map(), P=(i,j,col)=>{ if(i>=0&&j>=0&&i<T&&j<T) pm.set(i+','+j,col); };
      for(let j=0;j<T;j++)for(let i=0;i<T;i++){ const sd=i+j, dd=i-j;
        if((sd===15||sd===16)&&dd>=-8&&dd<=6) P(i,j,sd===15?'#d8dce4':'#7e848e');
        if(sd>=13&&sd<=18&&dd>=-11&&dd<=-9) P(i,j,sd===13||sd===18||dd===-11?'#4a4e56':'#9aa0aa');
        if(dd>=7&&dd<=10&&sd>=13&&sd<=18&&Math.abs(sd-15.5)<=(11-dd)*.9) P(i,j,dd>=9?'#ffffff':'#c8ccd4');
        if(dd===11&&(sd===15||sd===16)) P(i,j,'#ffffff'); }
      P(13,2,'#ffe9a0'); P(14,1,'#ffe9a0');
      const rim=[]; pm.forEach((_,k)=>{ const [i,j]=k.split(',').map(Number); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const n=(i+a)+','+(j+b); if(!pm.has(n)&&i+a>=0&&j+b>=0&&i+a<T&&j+b<T) rim.push(n); }); });
      rim.forEach(n=>pm.set(n,'#140e0a')); pm.forEach((col,k)=>{ const [i,j]=k.split(',').map(Number); px(i,j,hex(col)); });
      break; }
    case 'rescue': {
      // round glass flask with rose liquid and a cork
      const bg=['#1a1020','#20142a','#261832'].map(hex);
      if(!ov) for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      for(let i=6;i<10;i++){ px(i,1,hex('#a8743c')); px(i,2,hex('#7a4f24')); }
      for(let j=3;j<6;j++){ px(6,j,hex('#cfe6ee')); px(9,j,hex('#8fb0bc')); px(7,j,hex('#e8f6fb')); px(8,j,hex('#bcd8e2')); }
      for(let j=5;j<15;j++) for(let i=2;i<14;i++){ const d=Math.hypot(i-7.5,j-9.5); if(d>5.6) continue;
        let col = d>4.9 ? '#cfe6ee' : j<8 ? '#3a2a44' : (d<2.4?'#ff9ab8':(i+j)%5===0?'#ff4f86':'#ff6a9a');
        px(i,j,hex(col)); }
      px(5,8,hex('#ffffff')); px(5,9,hex('#ffffff')); px(6,7,hex('#ffffff'));
      px(9,10,hex('#ffe0ea')); px(7,12,hex('#ffe0ea')); px(10,12,hex('#ffd0e0'));
      [[2,3],[13,4]].forEach(([a,b])=>{ px(a,b,hex('#ffffff')); px(a+1,b,hex('#ffb0c8')); px(a-1,b,hex('#ffb0c8')); px(a,b+1,hex('#ffb0c8')); px(a,b-1,hex('#ffb0c8')); });
      break; }
    case 'luck': {
      // round flask of green-gold liquid with a four-leaf clover
      const bg=['#0f1d17','#13251c','#182d22'].map(hex);
      if(!ov) for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      for(let i=6;i<10;i++){ px(i,1,hex('#a8743c')); px(i,2,hex('#7a4f24')); }
      for(let j=3;j<6;j++){ px(6,j,hex('#cfe6ee')); px(9,j,hex('#8fb0bc')); px(7,j,hex('#e8f6fb')); px(8,j,hex('#bcd8e2')); }
      for(let j=5;j<15;j++) for(let i=2;i<14;i++){ const d=Math.hypot(i-7.5,j-9.5); if(d>5.6) continue;
        let col = d>4.9 ? '#cfe6ee' : j<8 ? '#2a4034' : (d<2.4?'#b8ffcc':(i+j)%5===0?'#2fd870':'#4fe88a');
        px(i,j,hex(col)); }
      [[7,8],[8,8],[6,9],[9,9],[7,10],[8,10]].forEach(([a,b])=>px(a,b,hex('#1a7a3c'))); px(7,9,hex('#ffe36a')); px(8,9,hex('#ffe36a')); px(7,11,hex('#1a7a3c'));
      px(5,8,hex('#ffffff')); px(5,9,hex('#ffffff')); px(6,7,hex('#ffffff'));
      [[2,3],[13,4]].forEach(([a,b])=>{ px(a,b,hex('#ffffff')); px(a+1,b,hex('#ffe36a')); px(a-1,b,hex('#ffe36a')); px(a,b+1,hex('#ffe36a')); px(a,b-1,hex('#ffe36a')); });
      break; }
    case 'sight': case 'gravity': {
      // round flask like the other potions: violet with an open eye (Sight), deep blue with a falling stone (Gravity)
      const S=gen==='sight', bg=(S?['#160f22','#1b1329','#211731']:['#0d1424','#10192c','#141f35']).map(hex);
      if(!ov) for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      for(let i=6;i<10;i++){ px(i,1,hex('#a8743c')); px(i,2,hex('#7a4f24')); }
      for(let j=3;j<6;j++){ px(6,j,hex('#cfe6ee')); px(9,j,hex('#8fb0bc')); px(7,j,hex('#e8f6fb')); px(8,j,hex('#bcd8e2')); }
      const L=S?['#3a2a52','#d8c2ff','#9a6cff','#b58cff']:['#1c2a4a','#aac4ff','#2f5fe0','#4a7cff'];
      for(let j=5;j<15;j++) for(let i=2;i<14;i++){ const d=Math.hypot(i-7.5,j-9.5); if(d>5.6) continue;
        px(i,j,hex(d>4.9?'#cfe6ee':j<8?L[0]:(d<2.4?L[1]:(i+j)%5===0?L[2]:L[3]))); }
      if(S){ [[6,9],[7,8],[8,8],[9,9],[7,10],[8,10]].forEach(([a,b])=>px(a,b,hex('#ffffff'))); px(7,9,hex('#2a1a44')); px(8,9,hex('#2a1a44')); }
      else { [[7,8],[8,8],[6,9],[7,9],[8,9],[9,9],[7,10],[8,10]].forEach(([a,b])=>px(a,b,hex(b===8?'#c8ccd4':'#7e848e'))); px(7,12,hex('#e8ecf2')); px(8,12,hex('#e8ecf2')); px(7,13,hex('#aac4ff')); }
      px(5,8,hex('#ffffff')); px(5,9,hex('#ffffff')); px(6,7,hex('#ffffff'));
      const tw=S?'#e2d0ff':'#c8d8ff'; [[2,3],[13,4]].forEach(([a,b])=>{ px(a,b,hex('#ffffff')); px(a+1,b,hex(tw)); px(a-1,b,hex(tw)); px(a,b+1,hex(tw)); px(a,b-1,hex(tw)); });
      break; }
    case 'extractor': {
      // a horseshoe magnet with steel tips, pulling two bits of ore toward it
      const bg=['#121826','#172033','#1c2740'].map(hex);
      if(!ov) for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,bg[Math.floor(r()*3)]);
      for(let j=2;j<14;j++) for(let i=2;i<14;i++){ const d=Math.hypot(i-7.5,j-7.5); const top=j<=7;
        if(top&&d>=3.2&&d<=5.6) px(i,j,hex(d>5?'#7a1a14':d<3.7?'#ff8a7a':'#e2382a'));
        if(!top&&((i>=2&&i<=4)||(i>=11&&i<=13))&&j<=11) px(i,j,hex(i===2||i===11?'#ff8a7a':i===4||i===13?'#7a1a14':'#e2382a')); }
      for(let i=2;i<5;i++){ px(i,12,hex('#e8ecf2')); px(i,13,hex('#9aa0aa')); } for(let i=11;i<14;i++){ px(i,12,hex('#e8ecf2')); px(i,13,hex('#9aa0aa')); }
      px(6,13,hex('#ffd23f')); px(7,14,hex('#ffb23a')); px(9,14,hex('#7fe8ff')); px(10,13,hex('#ffffff'));
      [[6,11],[9,11]].forEach(([a,b])=>px(a,b,hex('#fff6b8')));
      break; }
    case 'treasure': {
      // half-open chest spilling gold light
      const earth=['#24180f','#2d1f13','#362617'].map(hex);
      for(let j=0;j<T;j++)for(let i=0;i<T;i++) px(i,j,earth[Math.floor(r()*3)]);
      const wood=['#5e3a1c','#774a24','#8f5c2e','#a46c37'].map(hex), gold=hex('#f5c93c'), goldD=hex('#b07d12'), goldL=hex('#fff2a6');
      for(let j=3;j<7;j++) for(let i=(j===3?3:2);i<(j===3?13:14);i++) px(i,j, wood[j===3?3:2]);
      for(let i=2;i<14;i++){ px(i,7,hex('#fff7c2')); }
      for(let i=4;i<12;i++){ px(i,7,hex('#ffffff')); }
      for(let j=8;j<15;j++) for(let i=1;i<15;i++) px(i,j, wood[j===14?0:(j%3===2?1:2)]);
      for(let j=3;j<15;j++){ if(j!==7){ px(3,j,gold); px(12,j,goldD); } }
      for(let i=1;i<15;i++) px(i,14,goldD);
      for(let j=8;j<11;j++) for(let i=7;i<9;i++) px(i,j,gold); px(7,8,goldL); px(8,10,goldD);
      // light rays and coins above the lid
      [[5,1],[8,0],[11,1],[6,2],[10,2]].forEach(([a,b])=>px(a,b,hex('#ffe36a')));
      sparkle(8,1,'#ffffff','#ffe36a'); px(2,1,hex('#fff2a6')); px(14,4,hex('#fff2a6'));
      break; }
  }
  if(!ov) for(let i=0;i<T;i++){ px(i,0,shade(get(i,0),1.12)); px(0,i,shade(get(0,i),1.12)); px(i,T-1,shade(get(i,T-1),.68)); px(T-1,i,shade(get(T-1,i),.68)); }
  x.putImageData(img,0,0);
  return c;
}
const GEM_SPR={ brilliant:['.XXXXX.','XLHLHMX','XHHHMMX','.XHMMX.','..XMX..','...X...'], step:['.XXXX.','XLLHHX','XLHHMX','XHHMMX','XHMMDX','XMMDDX','.XXXX.'],
  oval:['..XXXX..','.XLHHMX.','XLHHMMMX','XHHMMMDX','XHMMMDDX','.XMMDDX.','..XXXX..'] };
const TEX = {}, OVERC = {}, ROCKC = {}, SPR = {};
// --- the design package's sprites (loaded by assets.js before this file runs); procedural art above is the fallback ---
const AIMG=(window.DeepcoreAssets&&window.DeepcoreAssets.img)||{};
function imgCanvas(name){ const im=AIMG[name]; if(!im) return null; const c=document.createElement('canvas'); c.width=c.height=T; const x=c.getContext('2d'); x.imageSmoothingEnabled=false; x.drawImage(im,0,0,T,T); return c; }
const ROCKS=['dirt','stone','granite','deep','ember','obsidian','crust'];
const ROCK_ASSET={stone:'blocks/limestone',granite:'blocks/granite',deep:'blocks/slate',obsidian:'blocks/basalt',ember:'blocks/magmastone',crust:'blocks/crust'};
const BASE_ASSET={grass:'blocks/topsoil',log:'blocks/wood-bark',...ROCK_ASSET};
const OVER_ASSET={bone:'ores/bone',meteorite:'ores/meteorite',prismore:'ores/prism-ore',coal:'ores/coal',iron:'ores/iron',copper:'ores/copper',gold:'ores/gold',ruby:'gems/ruby',emerald:'gems/emerald',diamond:'gems/diamond',blast:'specials/blast-charge',sledgehammer:'specials/sledgehammer'};
function compose(base,over){ const c=document.createElement('canvas'); c.width=c.height=T; const x=c.getContext('2d'); x.drawImage(base,0,0); x.drawImage(over,0,0); return c; }
// plain dirt: the topsoil block with its grass painted over by soil from lower down
function dirtFromTopsoil(){
  const t=imgCanvas('blocks/topsoil'); if(!t) return null; const c=document.createElement('canvas'); c.width=c.height=T; const x=c.getContext('2d'); x.drawImage(t,0,0);
  x.drawImage(t,0,9,T,5,0,0,T,5); x.drawImage(t,0,10,T,3,0,5,T,3);
  x.fillStyle='rgba(255,255,255,.14)'; x.fillRect(0,0,T,1); return c;
}
Object.entries(OVER_ASSET).forEach(([k,n])=>{ const c=imgCanvas(n); if(c) OVERC[k]=c; });
ROCKS.forEach(rk=>{ ROCKC[rk]=(rk==='dirt'?dirtFromTopsoil():imgCanvas(ROCK_ASSET[rk]))||makeTex(rk,0); });
Object.keys(MATS).forEach((k,i)=>{
  const m=MATS[k];
  if(m.kind==='ore'||m.kind==='gem') ROCKS.forEach(rk=>{ TEX[k+'@'+rk]=OVERC[k]?compose(ROCKC[rk],OVERC[k]):makeTex(k,i,rk); });
  else if(OVERC[k]) TEX[k]=compose(ROCKC.deep,OVERC[k]);                       // blast charge, sledgehammer: shown on slate
  else if(ROCKC[k]) TEX[k]=ROCKC[k];
  else if(BASE_ASSET[k]&&imgCanvas(BASE_ASSET[k])) TEX[k]=imgCanvas(BASE_ASSET[k]);
  else if(k==='dirt') TEX[k]=dirtFromTopsoil()||makeTex(k,i);
  else TEX[k]=makeTex(k,i);
});
// transparent versions for the belt and the resource strip: package overlays, or procedural potions without their background square
Object.keys(MATS).forEach((k,i)=>{ if(OVERC[k]) SPR[k]=OVERC[k]; else if(MATS[k].kind==='potion'||MATS[k].kind==='special') SPR[k]=makeTex(k,i,undefined,true); });
// glow, per the design tokens (values are for a 42px cell and scale with the cell)
const GLOWS={ meteorite:{c:'rgba(160,140,255,.7)',lo:3,hi:5,period:3600}, prismore:{c:'rainbow',lo:4,hi:7,period:2400}, gold:{c:'rgba(255,220,80,.70)',lo:2,hi:3,period:3200}, ruby:{c:'rgba(255,50,80,.75)',lo:4,hi:6,period:4000}, emerald:{c:'rgba(50,230,120,.70)',lo:4,hi:6,period:4000}, diamond:{c:'rgba(90,235,255,.75)',lo:4,hi:6,period:4000} };
function overlayGlow(ctx,m,x,y,size,now,dpr){
  const ov=OVERC[m]; if(!ov||!(MATS[m].kind==='ore'||MATS[m].kind==='gem')) return;
  const k=size/42, g=GLOWS[m]; ctx.save(); ctx.imageSmoothingEnabled=false;
  ctx.shadowColor=MATS[m].kind==='gem'?'rgba(255,255,255,.6)':'rgba(255,255,255,.55)'; ctx.shadowBlur=.8*k*dpr; ctx.drawImage(ov,x,y,size,size);
  if(g){ const ph=.5-.5*Math.cos(((now||0)%g.period)/g.period*Math.PI*2); ctx.shadowColor=g.c==='rainbow'?`hsla(${Math.round(((now||0)/12)%360)},100%,65%,.85)`:g.c; ctx.shadowBlur=(g.lo+(g.hi-g.lo)*ph)*k*dpr; ctx.drawImage(ov,x,y,size,size); }
  ctx.restore();
}

// ---------- ore and gems drawn on the rock of the current layer ----------
const texOf=m=> (MATS[m].kind==='ore'||MATS[m].kind==='gem') ? TEX[m+'@'+levelDef(level).rock] : TEX[m];
