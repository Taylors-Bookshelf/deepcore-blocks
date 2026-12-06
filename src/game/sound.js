// The sound kit (SND: every sound the game makes), the audio buses, the sound popover, and the board banner.
// ---------- sound ----------
let comboQueue=[], comboBusy=false;
function showCombo(text){ comboQueue.push(text); if(!comboBusy) nextCombo(); }
function nextCombo(){ const t=comboQueue.shift(); if(!t){ comboBusy=false; return; } comboBusy=true;
  const el=$('combo'); el.textContent=t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); setTimeout(nextCombo,700); }
let ac=null, master=null, soundOn=true;
try{ if(localStorage.getItem('deepcore-sound')==='off') soundOn=false; }catch(e){}
function audioCtx(){
  if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); master=ac.createGain(); master.gain.value=1;
    sfxBus=ac.createGain(); musicBus=ac.createGain(); sfxBus.connect(master); musicBus.connect(master); applyAudioSettings();
    const comp=ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); }catch(e){ ac=null; } }
  return ac;
}
// iPhones keep Web Audio silent until a tap/touch starts it (and mute it with the ring switch unless the page asks for "playback" audio)
function unlockAudio(){
  try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
  const c=audioCtx(); if(!c) return;
  if(c.state!=='running') c.resume().then(()=>{ if(soundMusicWanted()) startMusic(); }).catch(()=>{}); else if(soundMusicWanted()&&(!music||!music.isOn())) startMusic();
  try{ const b=c.createBuffer(1,1,22050), src=c.createBufferSource(); src.buffer=b; src.connect(c.destination); src.start(0); }catch(e){}
}
['pointerdown','touchstart','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlockAudio,{capture:true,passive:true}));
// v2.6.1: coming back to the game (another app, a locked phone, Control Center) resumes the audio AND restarts the music if it should be playing;
// before, it only resumed and waited for your next tap. A light watchdog retries while visible; a tap anywhere still unlocks it (unlockAudio).
function wakeAudio(){ if(!ac||document.visibilityState!=='visible') return; const go=()=>{ if(soundMusicWanted()&&(!music||!music.isOn())) startMusic(); };
  if(ac.state!=='running') ac.resume().then(go).catch(()=>{}); else go(); }
document.addEventListener('visibilitychange',()=>{ if(!ac) return; if(document.visibilityState==='visible') wakeAudio(); else if(settings.music) ac.suspend().catch(()=>{}); });
window.addEventListener('pageshow',wakeAudio); window.addEventListener('focus',wakeAudio);
setInterval(()=>{ if(ac&&settings.music&&document.visibilityState==='visible'&&(ac.state!=='running'||!music||!music.isOn())) wakeAudio(); },4000);
// the buzz on phones that support it (Android) lives with the effects below
// v2.9.0 sounds, picked by the user in the sound lab (rounds 2 to 6; backlog I-39): no echo or reverb anywhere. Each sound is a real
// struck object built from its own overtones (modal synthesis), so it sounds full with nothing added: a marimba bar, a kalimba tine,
// a crystal, a small bell, a felt piano hammer, a wood block, a stone, a pickaxe tink. Rules: instant start and a natural tail;
// frequent sounds short, quiet and slightly different each time; rewards grow in notes and length; losses soft and low, never
// buzzers; tonal notes in the music's key (C major pentatonic); impacts carry their weight in the low-mids so phones can play them.
const semi=s=>261.63*Math.pow(2,s/12);   // semitones from C4
const PENTA=[0,2,4,7,9], pn=i=>PENTA[((i%5)+5)%5]+12*Math.floor(i/5);   // pentatonic step i above C4
function sfxAt(w){ if(!soundOn) return null; const c=audioCtx(); if(!c||c.state!=='running') return null; return [c,c.currentTime+.03+w]; }
function modal(f,w,p,parts,bright=9000,att=.002){ const a=sfxAt(w); if(!a) return; const [c,t]=a;
  try{ const g=c.createGain(), lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=bright; g.gain.value=p; g.connect(lp); lp.connect(sfxBus);
    parts.forEach(([r,amp,d])=>{ const o=c.createOscillator(), e=c.createGain(); o.frequency.value=f*r; e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(amp,t+att); e.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(e); e.connect(g); o.start(t); o.stop(t+d+.03); }); }catch(e){} }
function noiseHit(w,p,dur,shape,filt){ const a=sfxAt(w); if(!a) return; const [c,t]=a;   // a burst of noise through filters: clicks, thuds, rubble
  try{ const n=Math.max(1,Math.floor(c.sampleRate*dur)), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*shape(i/n);
    const s=c.createBufferSource(), g=c.createGain(); s.buffer=b; g.gain.value=p; let node=s; filt(c,t).forEach(f=>{ node.connect(f); node=f; }); node.connect(g); g.connect(sfxBus); s.start(t); }catch(e){} }
const bq=(c,type,f,q=.7)=>{ const x=c.createBiquadFilter(); x.type=type; x.frequency.value=f; x.Q.value=q; return x; };
const click=(w=0,p=.03,f=2500,dur=.014,q=1.2)=>noiseHit(w,p,dur,x=>Math.pow(1-x,3),c=>[bq(c,'bandpass',f,q)]);
const dull=(w=0,p=.08,cut=700,dur=.09)=>noiseHit(w,p,dur,x=>Math.pow(1-x,2.5),c=>[bq(c,'lowpass',cut),bq(c,'highpass',120)]);
function wash(w=0,dur=.8,p=.04,from=1400,to=500,att=.08){ noiseHit(w,p,dur,x=>Math.min(1,x*dur/att)*Math.pow(1-x,1.6),(c,t)=>{ const lp=bq(c,'lowpass',from); lp.frequency.setValueAtTime(from,t); lp.frequency.exponentialRampToValueAtTime(to,t+dur); return [lp,bq(c,'highpass',180)]; }); }   // rubble and dust
const jit=(s,amt=.12)=>s+(Math.random()*2-1)*amt;   // a few cents of variation so repeated sounds never sound machine-identical
const MAR=[[1,1,.55],[3.99,.32,.12],[10.65,.07,.035]], KAL=[[1,1,1.1],[5.4,.16,.14],[13.1,.04,.03]], CRY=[[1,1,1.9],[2.32,.42,1],[4.25,.2,.5],[6.63,.08,.25]];
const BEL=[[1,1,1.5],[2,.45,.9],[3.01,.22,.45],[4.17,.1,.22]], PNO=[[1,1,1.3],[2,.32,.6],[3,.1,.28],[4,.04,.12]], WOOD=[[1,1,.075],[2.57,.42,.035],[4.1,.14,.02]];
const STONE=[[1,1,.05],[1.58,.6,.035],[2.31,.32,.025],[3.4,.12,.018]], TINK=[[1,1,.4],[2.76,.45,.2],[5.4,.2,.09],[8.93,.07,.045]];
const mar=(s,w=0,p=.11)=>{ modal(semi(s),w,p,MAR,6000); click(w,p*.15,3200,.006); };
const marS=(s,w=0,p=.07,bright=1900)=>modal(semi(s),w,p,MAR,bright,.005);          // soft mallets
const kal=(s,w=0,p=.09)=>modal(semi(s),w,p,KAL,7000);
const kalS=(s,w=0,p=.06,bright=2600)=>modal(semi(s),w,p,KAL,bright,.006);          // played gently
const cry=(s,w=0,p=.07)=>modal(semi(s),w,p,CRY,9000);
const bel=(s,w=0,p=.07)=>modal(semi(s),w,p,BEL,7000);
const pno=(s,w=0,p=.1,bright=2400)=>modal(semi(s),w,p,PNO,bright,.004);
const wood=(s,w=0,p=.1)=>{ modal(semi(s),w,p,WOOD,4000,.001); click(w,p*.2,1800,.008); };
const stone=(s,w=0,p=.09)=>{ modal(semi(s),w,p,STONE,5000,.001); click(w,p*.4,2200,.012,.8); };
const stoneS=(s,w=0,p=.06,bright=2200)=>{ modal(semi(s),w,p,STONE,bright,.004); click(w,p*.18,1200,.016,.7); };   // rounder
const tnk=(s,w=0,p=.06)=>{ modal(semi(s),w,p,TINK,10000,.001); click(w,p*.2,6000,.004); };
const GL=[24,26,28,31,33,36];
const glints=(w=0,n=6,p=.03,gap=.06)=>{ for(let k=0;k<n;k++) modal(semi(GL[Math.floor(Math.random()*GL.length)]),w+k*gap+Math.random()*.015,p,[[1,1,.35],[2.76,.2,.08]],9000,.001); };
function sOsc(w,type,f0,f1,glide,len,p,cut){ const a=sfxAt(w); if(!a) return; const [c,t]=a;   // one shaped tone: thumps, bubbles, a pad voice
  try{ const o=c.createOscillator(), g=c.createGain(), lp=bq(c,'lowpass',cut); o.type=type; o.frequency.setValueAtTime(f0,t); if(f1!==f0) o.frequency.exponentialRampToValueAtTime(f1,t+glide);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(p,t+.005); g.gain.exponentialRampToValueAtTime(.0001,t+len); o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t+len+.03); }catch(e){} }
const thump=(w=0,p=.12,lo=52)=>sOsc(w,'sine',lo*2.1,lo,.3,.38,p,4000);
const bubble=(s,w=0,p=.05,up=true,len=.16)=>{ const f=semi(s); sOsc(w,'sine',up?f*.6:f*1.35,f,len*.45,len,p,3200); };
// a low-mid thud with overtones a phone can play. 3.0.1: its gain starts at 0 from creation (it was 1 until the scheduled start, so the
// shaper's tiny resting offset leaked out as a click just before the Sledgehammer's thud)
function body(f,w=0,dur=.22,p=.12,drop=.7){ const a=sfxAt(w); if(!a) return; const [c,t]=a;
  try{ const o=c.createOscillator(), ws=c.createWaveShaper(), g=c.createGain(), lp=bq(c,'lowpass',2400), cur=new Float32Array(256); for(let i=0;i<256;i++) cur[i]=Math.tanh(2.2*(i/128-1)); ws.curve=cur;
    o.type='sine'; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f*drop,t+dur); g.gain.value=0; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(p,t+.004); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(ws); ws.connect(g); g.connect(lp); lp.connect(sfxBus); o.start(t); o.stop(t+dur+.02); }catch(e){} }
const thunk=(w=0,p=.13,f=170)=>{ body(f,w,.3,p,.55); dull(w,p*.8,750,.1); };   // iron on stone, heard from inside the rock
function swell(ss,w=0,len=1.8,p=.035,att=.5){ const a=sfxAt(w); if(!a) return; const [c,t]=a;   // a dry warm pad
  try{ ss.forEach((s,k)=>{ const o=c.createOscillator(), g=c.createGain(), lp=bq(c,'lowpass',1600); o.type='sine'; o.frequency.value=semi(s); o.detune.value=k%2?5:-5;
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(p,t+att); g.gain.setValueAtTime(p,t+len*.5); g.gain.linearRampToValueAtTime(0,t+len); o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t+len+.05); }); }catch(e){} }
// the sounds, by moment (the names match the sound lab's cards)
const SND={
  place:()=>stone(jit(-5,.4),0,.07),                                                     // Stone set down
  praise:()=>{ pno(7,0,.032); pno(12,.08,.024); },                                       // Piano sixth, an octave lower and half as loud (v2.9.2)
  gem:()=>{ tnk(31,.2,.05); glints(.28,4,.022); },                                       // Tink and glints
  combo:n=>{ if(n<=2){ kal(16,0,.09); kal(19,.11,.095); }                                // Double: kalimba pair
    else if(n===3){ kal(12,0,.09); kal(16,.09,.095); kal(19,.18,.1); glints(.3,3,.02); }  // Triple: kalimba run
    else { mar(-12,0,.1); [12,14,16,19,21,24].forEach((s,j)=>kal(s,j*.075,.08)); } },    // Quad and up: kalimba cascade
  callout:st=>{ const l=({3:0,5:2,8:4,12:7})[st]||0; [9,12,16].forEach((s,j)=>kalS(s+l,j*.06,.055)); },   // Kalimba flutter, higher at each milestone
  dim:()=>cry(0,0,.011),                                                                 // Faint crystal, lower and quieter (v2.9.2)
  lost:()=>mar(-5,0,.022),                                                               // One soft low marimba tick, so a lost streak never reads as a mistake (v2.9.2)
  allClear:()=>{ [0,4,7,12,16,19,24].forEach((s,j)=>mar(s,j*.06,.1)); bel(24,.45,.07); glints(.5,6,.02); },   // Golden cascade
  find:()=>{ [12,16,19,24,19].forEach((s,j)=>kal(s,.12+j*.09,.08)); glints(.6,4,.018); }, // Kalimba sparkle
  drill:()=>{ for(let j=0;j<8;j++) wood(pn(12-j),j*.04,.07); cry(24,.36,.05); },         // Wood rattle
  blastBoom:(w=0)=>{ blip(60,.6,'sawtooth',.11,w); blip(42,.7,'square',.08,w+.04); blip(120,.25,'triangle',.06,w+.02); },   // the Blast Charge boom (kept as it was)
  sledge:()=>{ thunk(0,.1,165); SND.blastBoom(0); [0,4,7].forEach((s,j)=>marS(s,.85+j*.05,.055,1300)); },   // Heavier boom and chord
  potion:()=>{ for(let j=0;j<5;j++) bubble(pn(10+j),j*.07,.05); },                       // Bubbles only
  wore:()=>bubble(12,0,.045),                                                            // Last bubble
  saved:()=>{ swell([0,7],0,1.4,.025,.3); [12,19,24].forEach((s,j)=>cry(s,.05+j*.1,.05)); },   // Crystal relief
  mined:()=>{ [-5,2,7].forEach((s,j)=>pno(s,j*.04,.06)); [0,4,7,12].forEach((s,j)=>pno(s,.3+j*.04,.07)); },   // Piano cadence
  noStar:()=>{ wood(4,0,.07); wood(0,.12,.07); },                                        // Two wood taps
  caveIn:()=>{ [0,.14,.32].forEach((w,j)=>stoneS(jit(pn(6-j*2),.3),w,.05,1800)); marS(-5,.5,.065,1400); },   // Settling
  craft:()=>{ wood(4,0,.07); wood(7,.1,.07); mar(16,.22,.1); },                          // Wood and marimba
  forge:()=>{ [0,.2,.4].forEach(w=>{ thump(w,.05,90); tnk(7,w,.05); }); bel(24,.62,.07); },   // Anvil and bell
  build:()=>{ [0,4,7].forEach((s,j)=>pno(s,j*.04,.06)); bel(12,.15,.055); bel(19,.28,.055); },   // Bell and piano
  belt:()=>wood(12,0,.07),                                                               // Wood tap
  notice:()=>cry(19,0,.04),                                                              // Crystal
  coal:q=>wood(pn(8+Math.min(q,6)),0,.055), hint:()=>cry(24,0,.045),                     // Hint: wood and crystal
  nudge:()=>{ stone(0,0,.06); stone(0,.12,.06); },                                       // Two stones
  vol:()=>mar(12,0,.11),                                                                 // Marimba
  core:()=>[-5,0,4,7].forEach((s,j)=>cry(s,j*.4,.05)),                                   // Slow crystals
  portal:()=>{ swell([-12,0,4,7,12],0,3.2,.03,1); [0,4,7,12,16,19,24,28].forEach((s,j)=>kal(s,j*.17,.08)); },   // Kalimba ascent
};
// in the iOS and Android apps a pattern plays as haptic taps (src/native.js); on the web, navigator.vibrate (Android browsers only)
function buzz(p){ try{ if(!soundOn) return; if(window.DeepcoreNative&&DeepcoreNative.isNative) DeepcoreNative.buzz(p); else if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }
// crisp title text: the glow is a soft halo behind the letters, never a blur on them (v2.7.0: treasure text looked fuzzy)
function crispText(ctx,text,x,y,px,fill,glow,weight=700){ if(settings.large&&px<30) px*=1.18;   // v2.9.2 (B-15): small canvas text grows with Larger text too
  ctx.save(); ctx.font=`${weight} ${px}px ${FONT_D}`; ctx.textAlign='center'; ctx.textBaseline='middle';
  if(glow){ ctx.shadowColor=glow; ctx.shadowBlur=px*.5; ctx.globalAlpha*=.55; ctx.fillStyle=glow; ctx.fillText(text,x,y); ctx.globalAlpha/=.55; }
  ctx.shadowBlur=0; ctx.lineJoin='round'; ctx.lineWidth=Math.max(4,px*.16); ctx.strokeStyle='#120a04'; ctx.strokeText(text,x,y); ctx.fillStyle=fill; ctx.fillText(text,x,y); ctx.restore(); }
function blip(freq,dur=.08,type='square',vol=.05,when=0){
  if(!soundOn) return;
  try{ const c=audioCtx(); if(!c) return; if(c.state!=='running'){ c.resume().catch(()=>{}); return; }
    const t=c.currentTime+when, o=c.createOscillator(), g=c.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t); o.frequency.exponentialRampToValueAtTime(freq*.6,t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(sfxBus); o.start(t); o.stop(t+dur); }catch(e){}
}
// every speaker button (home, map, board) shows the same state: crossed out when both music and effects are off
function setSoundUI(){ const on=soundOn||!!settings.music;
  document.querySelectorAll('.soundBtn').forEach(b=>{ b.setAttribute('aria-pressed',on); b.title=on?'Sound':'Sound off'; });
  $('sfxOn').checked=soundOn; $('musicOn').checked=!!settings.music; $('sfxVol').value=settings.sfxVol; $('musicVol').value=settings.musicVol;
  $('sfxVol').disabled=!soundOn; $('musicVol').disabled=!settings.music; }
// the speaker opens a small drop-down under it: music and effects, each with a switch and a volume slider
function toggleSoundPop(btn){
  const pop=$('soundPop'); if(!pop.hidden){ pop.hidden=true; return; }
  setSoundUI(); const r=btn.getBoundingClientRect(); pop.style.top=(r.bottom+6)+'px'; pop.style.left=Math.max(8,Math.min(innerWidth-248,r.right-240))+'px'; pop.hidden=false; A.track('sound_open',{screen:curScreen});
}
document.querySelectorAll('.soundBtn').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); unlockAudio(); toggleSoundPop(b); }));
document.addEventListener('pointerdown',e=>{ const pop=$('soundPop'); if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('.soundBtn')) pop.hidden=true; },true);
$('sfxOn').addEventListener('change',e=>{ soundOn=e.target.checked; try{ localStorage.setItem('deepcore-sound',soundOn?'on':'off'); }catch(err){} setSoundUI(); A.track('setting_change',{setting:'sound',value:soundOn}); if(soundOn){ unlockAudio(); SND.vol(); } });
$('musicOn').addEventListener('change',e=>{ settings.music=e.target.checked; saveSettings(); unlockAudio(); applyAudioSettings(); setSoundUI(); A.track('setting_change',{setting:'music',value:settings.music}); });
$('sfxVol').addEventListener('input',e=>{ settings.sfxVol=+e.target.value; saveSettings(); applyAudioSettings(); });
$('sfxVol').addEventListener('change',()=>{ A.track('setting_change',{setting:'sfx_volume',value:settings.sfxVol}); unlockAudio(); SND.vol(); });
$('musicVol').addEventListener('input',e=>{ settings.musicVol=+e.target.value; saveSettings(); applyAudioSettings(); });
$('musicVol').addEventListener('change',()=>A.track('setting_change',{setting:'music_volume',value:settings.musicVol}));
function shake(big){ if(REDUCE) return; const w=$('boardWell'); w.classList.remove('shake','bigshake'); void w.offsetWidth; w.classList.add(big?'bigshake':'shake'); }

function showBanner(ms=2200){
  const def=levelDef(level);
  $('bLvl').textContent=def.core?'':`Layer ${def.zone+1} of ${ZONES.length-1}`; $('bName').textContent=def.name;
  $('bGoals').textContent=`${def.target.toLocaleString()} points for a star`;   // v2.9.4 (B-26): boards have no placement limit since 2.4.0
  $('banner').classList.add('show'); setTimeout(()=>$('banner').classList.remove('show'),ms);
}
