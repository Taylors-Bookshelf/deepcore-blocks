// Effects on the board: bursts, items flying to the resource strip, special cards, combos, the streak chip, the All Clear show.
// ---------- loose items (ore/gem freed from rock) ----------
const ITEM={};
(function makeItems(){
  const nug=[[[1,0],[0,1],[1,1],[2,1],[1,2]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[2,1]]];
  const spots=[[6,3],[2,9],[9,9]];
  const SPR=GEM_SPR;
  Object.entries(MATS).forEach(([k,m])=>{
    if(m.kind!=='ore'&&m.kind!=='gem') return;
    if(OVERC[k]){ ITEM[k]=OVERC[k]; return; }
    const c=document.createElement('canvas'); c.width=c.height=T; const x=c.getContext('2d');
    const P=(i,j,col)=>{ x.fillStyle=col; x.fillRect(i,j,1,1); };
    if(m.kind==='gem'){
      const S=SPR[m.cut], ox=Math.floor((T-S[0].length)/2), oy=Math.floor((T-S.length)/2);
      S.forEach((row,j)=>[...row].forEach((ch,i)=>{ if(m.facets[ch]) P(ox+i,oy+j,m.facets[ch]); }));
    } else {
      // one chunky nugget: the biggest cluster of the ore's block art, doubled in size and centred, with a dark outline
      const mask=inclusionMask(k,m.style||'blob'), rim='#140e0a', seen=new Set(); let best=[];
      mask.forEach((_,kk)=>{ if(seen.has(kk)) return; const comp=[], st=[kk]; seen.add(kk);
        while(st.length){ const q=st.pop(); comp.push(q); const [a,b]=q.split(',').map(Number);
          [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].forEach(([dx,dy])=>{ const n=(a+dx)+','+(b+dy); if(mask.has(n)&&!seen.has(n)){ seen.add(n); st.push(n); } }); }
        if(comp.length>best.length) best=comp; });
      const pts=best.map(q=>q.split(',').map(Number)), x0=Math.min(...pts.map(q=>q[0])), y0=Math.min(...pts.map(q=>q[1]));
      const w=Math.max(...pts.map(q=>q[0]))-x0+1, h=Math.max(...pts.map(q=>q[1]))-y0+1, sc=Math.max(1,Math.min(2,Math.floor(12/Math.max(w,h))));
      const ox=Math.floor((T-w*sc)/2)-x0*sc, oy=Math.floor((T-h*sc)/2)-y0*sc, cells=new Set(pts.map(q=>q.join(',')));
      const R=(a,b,col)=>{ P(ox+a*sc+0,oy+b*sc+0,col); if(sc>1){ P(ox+a*sc+1,oy+b*sc,col); P(ox+a*sc,oy+b*sc+1,col); P(ox+a*sc+1,oy+b*sc+1,col); } };
      cells.forEach(kk=>{ const [a,b]=kk.split(',').map(Number); [[1,0],[-1,0],[0,1],[0,-1],[1,1]].forEach(([dx,dy])=>{ if(!cells.has((a+dx)+','+(b+dy))) R(a+dx,b+dy,rim); }); });
      cells.forEach(kk=>{ const [a,b]=kk.split(',').map(Number); const tp=mask.get(kk); R(a,b,tp==='spark'?m.spark:m[tp]); });
    }
    ITEM[k]=c;
  });
  // wood: a short log seen end-on with its rings, plus one lying behind it
  const w=document.createElement('canvas'); w.width=w.height=T; const wx=w.getContext('2d'); const WP=(i,j,col)=>{ wx.fillStyle=col; wx.fillRect(i,j,1,1); };
  for(let j=0;j<T;j++)for(let i=0;i<T;i++){ const dx=i-7.5, dy=j-8, d=Math.hypot(dx,dy); if(d>6.4) continue;
    WP(i,j, d>5.6?'#140e0a' : d>4.6?'#5a3d20' : d>3.3?'#b88a52' : d>2.4?'#8f6838' : d>1.4?'#c79a62' : '#8f6838'); }
  WP(5,5,'#e8c892'); WP(6,5,'#e8c892'); WP(5,6,'#e8c892');
  ITEM.wood=w;
  // tools: an old miner's hammer crossed with a chisel. v2.6.0: each tier looks clearly better than the last: a twig mallet and a stick for
  // branch, bone, copper with rivets, iron with wrapped handles, polished steel with a leather grip and a glint, and diamond-tipped tools glowing
  // with a cyan outline and stars. Pixels are placed by their two diagonals (s=x+y, d=x-y).
  const TL={
    branch:{h:['#6b4a24','#8a6234','#4a3218'], c:['#7a5630','#9a7040','#4a3218'], wood:['#7a5630','#5a3d20'], head:4},
    bone:  {h:['#e6dcc2','#ffffff','#a89878'], c:['#e6dcc2','#ffffff','#a89878'], wood:['#a87444','#6a4520'], head:4, notch:true},
    copper:{h:['#e0803a','#ffc08a','#9a4a1a'], c:['#e0803a','#ffc08a','#9a4a1a'], wood:['#a87444','#6a4520'], head:5, rivets:'#5a2a0a'},
    iron:  {h:['#a8adb6','#e6e9ee','#5e636c'], c:['#b8bcc4','#eef0f4','#6e737c'], wood:['#a87444','#6a4520'], head:5, wraps:'#3a3a40', rivets:'#3a3f46'},
    steel: {h:['#7fa6cc','#f2f9ff','#3a5878'], c:['#9cc0e0','#ffffff','#4a6a8a'], wood:['#4a3020','#2e1d12'], head:5, wraps:'#1c1410', shine:true, glint:true},
    galaxy:{h:['#5fd8ff','#e8fbff','#1f7fb0'], c:['#7fe4ff','#ffffff','#2a8cc0'], wood:['#3a4250','#20262e'], head:5, wraps:'#7fe8ff', shine:true, glow:'#7fe8ff', stars:true},   // Diamond tools: icy, glowing, sparkling
  };
  TOOLS.forEach(t0=>{ const cc=document.createElement('canvas'); cc.width=cc.height=T; const cx=cc.getContext('2d'); const px=new Map(), L=TL[t0.id];
    const P=(i,j,col)=>{ if(i>=0&&j>=0&&i<T&&j<T) px.set(i+','+j,col); };
    const each=(f)=>{ for(let j=0;j<T;j++)for(let i=0;i<T;i++) f(i,j,i+j,i-j); };
    const [cm,cl,cd]=L.c, [hm,hl,hd]=L.h;
    // the chisel, bottom-left to top-right: a shank, an edge, a struck end
    each((i,j,s,d)=>{ const sh=s>=14&&s<=16&&d>=-7&&d<=9, tip=s===15&&d>=10&&d<=11; if(sh||tip) P(i,j, tip||d>=8?(L.shine?'#ffffff':cl) : s===14?cl:s===15?cm:cd); });
    each((i,j,s,d)=>{ if(s>=13&&s<=17&&d>=-11&&d<=-8) P(i,j, s===13||s===17||d===-11?cd:cm); });
    // the hammer's handle, top-left to bottom-right, with wraps on the better tools
    each((i,j,s,d)=>{ if((d===0||d===1)&&s>=10&&s<=27){ const wrap=L.wraps&&s>=18&&(s%3===0); P(i,j, wrap?L.wraps:d===0?L.wood[0]:L.wood[1]); } });
    if(t0.id==='branch'){ P(9,9,'#4a3218'); P(12,12,'#4a8a2c'); P(13,12,'#3a6a22'); }   // a knot and a leaf
    // the head across its top: wider for the metal tools
    const hw=L.head; each((i,j,s,d)=>{ if(s>=6&&s<=9&&Math.abs(d)<=hw) P(i,j, Math.abs(d)===hw||s===9?hd : s===6?hl:hm); });
    if(L.shine) each((i,j,s,d)=>{ if(s===6&&Math.abs(d)<=hw-1) P(i,j,'#ffffff'); });
    if(L.stars){ each((i,j,s,d)=>{ if(s>=7&&s<=8&&Math.abs(d)<=hw-1&&(d%3===0)) P(i,j,'#ffffff'); if(s===15&&d>=-6&&d<=8&&d%3===0) P(i,j,'#ffffff'); }); }   // Diamond: sparkling facets
    if(L.rivets){ P(3,4,L.rivets); P(6,1,L.rivets); }
    if(L.notch){ P(4,4,hd); }
    // outline: dark, or an icy glow for the Diamond tools
    const rim=[]; px.forEach((_,k)=>{ const [i,j]=k.split(',').map(Number); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const n=(i+a)+','+(j+b); if(!px.has(n)&&i+a>=0&&j+b>=0&&i+a<T&&j+b<T) rim.push(n); }); });
    rim.forEach(n=>px.set(n,L.glow?'#1f5f7a':'#140e0a'));
    if(L.glow){ const halo=[]; px.forEach((_,k)=>{ const [i,j]=k.split(',').map(Number); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const n=(i+a)+','+(j+b); if(!px.has(n)&&i+a>=0&&j+b>=0&&i+a<T&&j+b<T) halo.push(n); }); });
      halo.forEach(n=>px.set(n,'rgba(127,232,255,.45)')); }
    if(L.glint){ P(14,1,'#ffffff'); P(13,1,'#cfe8ff'); P(14,2,'#cfe8ff'); }
    if(L.stars){ [[1,1,'#ffffff'],[14,0,'#ffffff'],[15,4,'#bff6ff'],[0,9,'#ffffff'],[11,14,'#bff6ff'],[6,8,'#ffffff']].forEach(([i,j,c])=>px.set(i+','+j,c)); }
    px.forEach((col,k)=>{ const [i,j]=k.split(',').map(Number); cx.fillStyle=col; cx.fillRect(i,j,1,1); });
    ITEM['tool_'+t0.id]=cc; });
  // the portal piece for the Core: a violet ring around a white-hot heart
  { const cc=document.createElement('canvas'); cc.width=cc.height=T; const cx=cc.getContext('2d');
    for(let j=0;j<T;j++)for(let i=0;i<T;i++){ const d=Math.hypot(i-7.5,j-7.5); cx.fillStyle=d>7.4?'rgba(0,0,0,0)':d>6.2?'#2a1a5a':d>4.8?'#8a6aff':d>3.2?'#c8b8ff':d>1.8?'#f0e8ff':'#ffffff'; cx.fillRect(i,j,1,1); }
    ITEM.portal=cc; }
})();

// ---------- effects layer ----------
let particles=[], flashes=[], fxList=[], fxParts=[];
function burst(r,c,k,n=7){
  const f=FX[k]; const cx=(c+.5)*cell, cy=(r+.5)*cell;
  for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, sp=1.5+Math.random()*4;
    particles.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-2.5,s:cell*(.12+Math.random()*.14),col:f[Math.floor(Math.random()*2)],life:1}); }
}
const easeOut=t=>1-Math.pow(1-t,3), easeIn=t=>t*t*t;
function cellScreen(r,c){ const B=boardC.getBoundingClientRect(); return [B.left+(c+.5)*cell, B.top+(r+.5)*cell]; }
function targetFor(res){
  const el=document.querySelector(`.si[data-k="${res}"] canvas`) || $('goalsBar');
  const R=el.getBoundingClientRect(); return [R.left+R.width/2, R.top+R.height/2];
}
// an item pops out of its block, then flies to its count in the resource strip
function flyItem(img,res,x0,y0,delay,glowCol,onLand){
  const t0=performance.now()+delay, D=REDUCE?320:540;
  fxList.push({draw(ctx,now){
    const t=(now-t0)/D; if(t<0) return true;
    if(t>=1){ onLand&&onLand(); const [tx,ty]=targetFor(res); ring(tx,ty,glowCol,18,260); return false; }
    const [tx,ty]=targetFor(res); const pop=.28;
    let x,y,s;
    if(t<pop){ const e=easeOut(t/pop); x=x0; y=y0-cell*.35*e; s=cell*(.7+.6*e); }
    else { const e=easeIn((t-pop)/(1-pop)); const sx=x0, sy=y0-cell*.35;
      const cx=(sx+tx)/2+(sx<tx?-1:1)*cell*.6, cy=Math.min(sy,ty)-cell*1.4;
      x=(1-e)*(1-e)*sx+2*(1-e)*e*cx+e*e*tx; y=(1-e)*(1-e)*sy+2*(1-e)*e*cy+e*e*ty; s=cell*(1.3-.75*e); }
    ctx.save(); ctx.shadowColor=glowCol; ctx.shadowBlur=14; ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,x-s/2,y-s/2,s,s); ctx.restore();
    return true; }});
}
// an item flies on an arc from one element to another (v2.1.1: the hint's coal, stash to Hint button)
function flyBetween(img,fromEl,toEl,delay,glowCol,onLand){
  const t0=performance.now()+delay, D=REDUCE?260:520, mid=e=>{ const R=e.getBoundingClientRect(); return [R.left+R.width/2,R.top+R.height/2]; };
  const [sx,sy]=mid(fromEl);
  fxList.push({draw(ctx,now){
    const t=(now-t0)/D; if(t<0) return true; const [tx,ty]=mid(toEl);
    if(t>=1){ onLand&&onLand(); ring(tx,ty,glowCol,16,240); return false; }
    const e=easeIn(t), cx=(sx+tx)/2+(sx<tx?-1:1)*40, cy=Math.min(sy,ty)-60;
    const x=(1-e)*(1-e)*sx+2*(1-e)*e*cx+e*e*tx, y=(1-e)*(1-e)*sy+2*(1-e)*e*cy+e*e*ty, s=26*(1-.45*e);
    ctx.save(); ctx.shadowColor=glowCol; ctx.shadowBlur=12; ctx.imageSmoothingEnabled=false; ctx.drawImage(img,x-s/2,y-s/2,s,s); ctx.restore(); return true; }});
}
function ring(x,y,col,maxR,D){
  const t0=performance.now();
  fxList.push({draw(ctx,now){ const t=Math.max(0,(now-t0)/D); if(t>=1) return false;   // a frame's timestamp can be a little older than t0
    ctx.save(); ctx.strokeStyle=col; ctx.globalAlpha=1-t; ctx.lineWidth=3*(1-t)+1; ctx.beginPath(); ctx.arc(x,y,maxR*easeOut(t),0,Math.PI*2); ctx.stroke(); ctx.restore(); return true; }});
}
function spawnFxParts(kind,x,y,n,cols){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2;
    let sp = kind==='ember'? 4+Math.random()*9 : kind==='coin'? 3+Math.random()*6 : 1+Math.random()*3;
    const p={kind,x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:.008+Math.random()*.01,s:kind==='coin'?6+Math.random()*4:3+Math.random()*4,col:cols[Math.floor(Math.random()*cols.length)],spin:Math.random()*6};
    if(kind==='coin'){ p.vy=-(6+Math.random()*8); p.vx=(Math.random()-.5)*9; }
    if(kind==='spark'){ p.vy=-(.5+Math.random()*2); p.decay=.006+Math.random()*.008; }
    fxParts.push(p);
  }
}
const SPECIAL_LOOK={
  blast:{rays:['#ffd23f','#ff6a1f'], parts:'ember', cols:['#fff6b8','#ffd23f','#ff9a1f','#e2481a']},
  fossil:{rays:['#fbf3dc','#e6c37a'], parts:'spark', cols:['#fffbe8','#ffe9a8','#e6c37a']},
  treasure:{rays:['#ffe36a','#f5b21c'], parts:'coin', cols:['#ffe36a','#f5c93c','#fff6c2']},
  sledgehammer:{rays:['#ffd23f','#cfe8ff'], parts:'ember', cols:['#ffffff','#ffd23f','#9fb4cc','#7d8a9e']},
  drill:{rays:['#e8ecf2','#ffd23f'], parts:'ember', cols:['#ffffff','#e8ecf2','#ffd23f','#9aa0aa']},
  rescue:{rays:['#ff6a9a','#ffd0e0'], parts:'spark', cols:['#ffffff','#ff9ab8','#ffd0e0']},
  luck:{rays:['#7dff9a','#ffe36a'], parts:'spark', cols:['#ffffff','#7dff9a','#ffe36a','#c8ffd6']},
};
function hexA(hx,a){ return hx+Math.round(Math.max(0,Math.min(1,a))*255).toString(16).padStart(2,'0'); }
// the grand moment: block rises to center in a burst of light, title card, themed particle show
function playSpecial(sp){
  const D=REDUCE?800:1800, t0=performance.now(), look=SPECIAL_LOOK[sp.m];
  let burstDone=false, extraDone=false;
  fxList.push({draw(ctx,now){
    const t=(now-t0)/D; if(t>=1||skipFlag) return false;
    const B=boardC.getBoundingClientRect(), cx=B.left+B.width/2, cy=B.top+B.height/2;
    const [sx,sy]=[B.left+(sp.c+.5)*cell, B.top+(sp.r+.5)*cell];
    const dim = t<.1? t/.1 : t>.84 ? (1-t)/.16 : 1;
    ctx.fillStyle=`rgba(6,4,10,${.62*dim})`; ctx.fillRect(B.left-8,B.top-8,B.width+16,B.height+16);
    if(t<.1){ ctx.fillStyle=`rgba(255,250,230,${.85*(1-t/.1)})`; ctx.fillRect(B.left-8,B.top-8,B.width+16,B.height+16); }
    const e=t<.22?easeOut(t/.22):1, px=sx+(cx-sx)*e, py=sy+(cy-sy)*e;
    const shrink=t>.84?1-(t-.84)/.16:1;
    const sz=cell*(1+1.8*e)*shrink*(1+.05*Math.sin(now/80));
    // light rays
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.translate(px,py); ctx.rotate(now/700);
    const R=B.width*.85*e*dim;
    for(let k=0;k<16;k++){ ctx.rotate(Math.PI/8); ctx.fillStyle=hexA(look.rays[k%look.rays.length],.22*dim);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(R,-R*.09); ctx.lineTo(R,R*.09); ctx.closePath(); ctx.fill(); }
    const g=ctx.createRadialGradient(0,0,0,0,0,sz*1.3); g.addColorStop(0,hexA(look.rays[0],.7*dim)); g.addColorStop(1,hexA(look.rays[0],0));
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,sz*1.3,0,Math.PI*2); ctx.fill();
    ctx.restore();
    // shockwave rings
    [.2,.3].forEach((st,i)=>{ if(t>st&&t<st+.35){ const q=(t-st)/.35; ctx.save(); ctx.strokeStyle=hexA(look.rays[i%look.rays.length],1-q); ctx.lineWidth=6*(1-q)+1;
      ctx.beginPath(); ctx.arc(cx,cy,B.width*.75*easeOut(q),0,Math.PI*2); ctx.stroke(); ctx.restore(); } });
    // the block itself
    ctx.save(); ctx.imageSmoothingEnabled=false; ctx.shadowColor=look.rays[0]; ctx.shadowBlur=30*dim;
    ctx.translate(px,py); ctx.rotate(Math.sin(now/160)*.06*e); ctx.drawImage(TEX[sp.m],-sz/2,-sz/2,sz,sz); ctx.restore();
    // title card
    if(t>.2){ const a=Math.min(1,(t-.2)/.08)*dim, pop=1+.3*Math.max(0,1-(t-.2)/.1);
      ctx.save(); ctx.globalAlpha=a;
      crispText(ctx,sp.title,cx,B.top+B.height*.17,Math.round(B.width*.095*pop*1.15),'#fff8e6',look.rays[0]);
      // the reward line on a dark plate so it reads cleanly over the rays
      { const fs=Math.round(B.width*.065*1.15); ctx.font=`700 ${fs}px ${FONT_D}`; const w=ctx.measureText(sp.sub).width+fs*.9, h=fs*1.25, y=B.top+B.height*.84;
        ctx.fillStyle='rgba(14,10,6,.82)'; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(cx-w/2,y-h/2,w,h,h*.3); else ctx.rect(cx-w/2,y-h/2,w,h); ctx.fill();
        crispText(ctx,sp.sub,cx,y,fs,'#fff3c4',null); }
      ctx.restore(); }
    if(!burstDone && t>.2){ burstDone=true; spawnFxParts(look.parts,cx,cy,look.parts==='coin'?46:look.parts==='ember'?60:40,look.cols);
      if(sp.m==='blast'){ shake(true); spawnFxParts('ember',sx,sy,30,look.cols); } }
    if(!extraDone && t>.55){ extraDone=true;
      if((sp.m==='treasure'||sp.m==='fossil') && sp.res){ const img=ITEM[sp.res];
        for(let q=0;q<Math.min(9,sp.n);q++) flyItem(img,sp.res,cx,cy,q*80,'#ffffff',()=>{ updateStash([sp.res]); blip(1200+q*120,.08,'sine',.05); }); }
      if(sp.m==='treasure'||sp.m==='fossil') spawnFxParts(look.parts,cx,cy,30,look.cols); }
    return true; }});
  // fanfare
  if(sp.m==='blast'){ blip(60,.7,'sawtooth',.1); blip(45,.8,'square',.07,.05); }
  if(sp.m==='treasure'||sp.m==='fossil') SND.find();   // v2.9.0: a kalimba sparkle, dry (2.8.0 had an echo; before that a bright fanfare)
  buzz([30,40,60]);
  return D;
}
// brief title splash over the board
function playSplash(title,sub,key){
  const D=REDUCE?450:900, t0=performance.now(), look=SPECIAL_LOOK[key];
  let sparked=false;
  fxList.push({draw(ctx,now){
    const t=(now-t0)/D; if(t>=1||skipFlag) return false;
    const B=boardC.getBoundingClientRect(), cx=B.left+B.width/2, cy=B.top+B.height/2;
    const a=Math.min(1,t/.15)*(t>.75?(1-t)/.25:1);
    ctx.fillStyle=`rgba(6,4,10,${.4*a})`; ctx.fillRect(B.left-8,B.top-8,B.width+16,B.height+16);
    ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.translate(cx,cy); ctx.rotate(now/800);
    for(let k=0;k<12;k++){ ctx.rotate(Math.PI/6); ctx.fillStyle=hexA(look.rays[k%look.rays.length],.16*a);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(B.width*.7,-B.width*.06); ctx.lineTo(B.width*.7,B.width*.06); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    if(!sparked){ sparked=true; spawnFxParts('spark',cx,cy,24,look.cols); }
    const pop=1+.3*Math.max(0,1-t/.15);
    ctx.save(); ctx.globalAlpha=a;
    crispText(ctx,title,cx,cy-B.height*.05,Math.round(B.width*.1*pop*1.15),'#fff8e6',look.rays[0]);
    crispText(ctx,sub,cx,cy+B.height*.08,Math.round(B.width*.065*1.15),look.rays[0],null,600);
    ctx.restore(); return true; }});
  buzz(35);   // v2.9.0: the card itself is silent; the special's own sound carries the moment (the user's pick)
  return D;
}
// v2.7.0: a line combo is a moment: a big DOUBLE / TRIPLE / QUAD banner sized to the combo, confetti bursting out of the cleared lines,
// the board's edge glowing in the combo's colour, a chord that grows with it, a shake and a buzz. It doesn't hold up play.
const COMBO_LOOK={2:['DOUBLE!','#7fe8ff'],3:['TRIPLE!','#ffd23f'],4:['QUAD!','#ff7ad9'],5:['MEGA!','#b8ff7a']};
function playCombo(n,rows,cols,pts){
  A.track('combo_shown',{lines:n});
  const [word,col]=COMBO_LOOK[Math.min(5,n)], D=REDUCE?500:1100, t0=performance.now(), B0=boardC.getBoundingClientRect();
  const lines=[...rows.map(r=>[B0.left+B0.width/2,B0.top+(r+.5)*cell,true]),...cols.map(c=>[B0.left+(c+.5)*cell,B0.top+B0.height/2,false])];
  lines.forEach(([x,y,row])=>{ for(let k=0;k<N;k++){ const px=row?B0.left+(k+.5)*cell:x, py=row?y:B0.top+(k+.5)*cell; spawnFxParts('spark',px,py,REDUCE?1:(n>=3?4:3),[col,'#ffffff','#fff3c4']); } });
  fxList.push({draw(ctx,now){ const t=(now-t0)/D; if(t>=1) return false; const B=boardC.getBoundingClientRect(), cx=B.left+B.width/2, cy=B.top+B.height*.42;
    const a=t<.1?t/.1:t>.75?(1-t)/.25:1;
    ctx.save(); ctx.strokeStyle=hexA(col,.85*a); ctx.lineWidth=4+n*1.5; ctx.shadowColor=col; ctx.shadowBlur=18+n*6; ctx.strokeRect(B.left-6,B.top-6,B.width+12,B.height+12); ctx.restore();
    const pop=t<.18?.4+.9*easeOut(t/.18):1+.06*Math.sin((t-.18)*14)*(1-t); ctx.save(); ctx.globalAlpha=a; ctx.translate(cx,cy); ctx.rotate(-.06*(1-Math.min(1,t/.2)));
    crispText(ctx,word,0,0,Math.round(B.width*(.13+.02*Math.min(3,n-2))*pop),'#ffffff',col); crispText(ctx,`+${pts}`,0,B.width*.13,Math.round(B.width*.065),col,null,600);
    ctx.restore(); return true; }});
  SND.combo(n);
  shake(n>=3); buzz(n>=4?[40,30,40,30,90]:n>=3?[40,30,70]:50);
}
// v2.7.0: the streak shows as a flame chip by the score that heats up as it grows, with a callout at 3, 5, 8 and 12 clears in a row;
// v2.8.0: it dims after a placement that clears nothing (one more clear keeps it going)
const STREAK_CALL={3:'On a roll!',5:'On fire!',8:'Unstoppable!',12:'Legendary!'};
// quiet: a bigger sound already plays on this placement (v2.9.0: one sound per placement)
function updateStreak(st,grew,quiet){ const el=$('streakChip'); if(!el) return; el.classList.toggle('dim',!!streakDim&&st>=2); if(st<2){ if(!el.hidden){ el.classList.add('out'); setTimeout(()=>{ el.hidden=true; el.classList.remove('out'); },300); } return; }
  el.hidden=false; el.classList.remove('out'); el.textContent=`STREAK ×${st}`; el.dataset.heat=Math.min(4,Math.floor(st/2)); if(grew){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  if(grew&&STREAK_CALL[st]){ showCombo(STREAK_CALL[st]); if(!quiet) SND.callout(st); buzz(30); } }
// golden wave across the empty board + title card
function playAllClear(pts){
  const D=REDUCE?600:1300, t0=performance.now();
  let sparked=false;
  fxList.push({draw(ctx,now){
    const t=(now-t0)/D; if(t>=1||skipFlag) return false;
    const B=boardC.getBoundingClientRect(), cx=B.left+B.width/2;
    const front=t*22-4;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){
      const dd=Math.abs((r+c)-front); if(dd>3) continue;
      const a=(1-dd/3)*(t>.8?(1-t)/.2:1);
      ctx.fillStyle=`rgba(255,214,90,${.55*a})`; ctx.fillRect(B.left+c*cell+2,B.top+r*cell+2,cell-4,cell-4);
      ctx.fillStyle=`rgba(255,255,230,${.6*a*a})`; ctx.fillRect(B.left+c*cell+cell*.3,B.top+r*cell+cell*.3,cell*.4,cell*.4);
    }
    if(!sparked && t>.25){ sparked=true; spawnFxParts('spark',cx,B.top+B.height/2,50,['#fff6c2','#ffd23f','#ffffff']); }
    const a=Math.min(1,t/.12)*(t>.82?(1-t)/.18:1), pop=1+.35*Math.max(0,1-t/.15);
    ctx.save(); ctx.globalAlpha=a;
    crispText(ctx,'ALL CLEAR!',cx,B.top+B.height*.44,Math.round(B.width*.13*pop*1.15),'#fff3c4','#ffd23f');
    crispText(ctx,`+${pts}`,cx,B.top+B.height*.58,Math.round(B.width*.07*1.15),'#ffd23f',null,600);
    ctx.restore(); return true; }});
  SND.allClear(); buzz([40,30,80]);
}
function renderFx(now){
  const w=innerWidth, h=innerHeight;
  fx.setTransform(dpr,0,0,dpr,0,0); fx.clearRect(0,0,w,h);
  const cur=fxList; fxList=[]; const keep=cur.filter(f=>{ fx.save(); try{ return f.draw(fx,now); }catch(e){ return false; }finally{ fx.restore(); } }); fxList=keep.concat(fxList);   // a broken effect is dropped: it must never stop the render loop
  fxParts=fxParts.filter(p=>(p.life-=p.decay)>0);
  fx.save(); fx.globalCompositeOperation='lighter';
  fxParts.forEach(p=>{
    p.x+=p.vx; p.y+=p.vy;
    if(p.kind==='coin'){ p.vy+=.35; p.vx*=.99; } else if(p.kind==='ember'){ p.vx*=.94; p.vy=p.vy*.94+.12; } else { p.vx*=.97; p.vy*=.98; }
    fx.globalAlpha=Math.min(1,p.life*1.4); fx.fillStyle=p.col;
    if(p.kind==='coin'){ const wv=Math.abs(Math.cos(now/90+p.spin)); fx.fillRect(p.x-p.s*wv/2,p.y-p.s/2,Math.max(1,p.s*wv),p.s); }
    else if(p.kind==='spark'){ const tw=.5+.5*Math.sin(now/70+p.spin); const s=p.s*tw; fx.fillRect(p.x-s/2,p.y-s*1.5,s,s*3); fx.fillRect(p.x-s*1.5,p.y-s/2,s*3,s); }
    else fx.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s);
  });
  fx.restore();
}
