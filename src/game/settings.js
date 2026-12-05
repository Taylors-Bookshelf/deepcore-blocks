// Settings and the lifetime profile.
// ---------- settings and the lifetime profile (rank, streaks, records, discovery log) ----------
const K_SET='deepcore-settings', K_LIFE='deepcore-life', K_INST='deepcore-install';
let settings={sfxVol:70,musicVol:50,music:true,reduce:false,large:false,diff:'casual'}, life=Meta.newLife();
function saveSettings(){ lsSet(K_SET,settings); }
function loadSettings(){ const v=lsGet(K_SET); if(v){ Object.assign(settings,v); if(v.volume!==undefined&&v.sfxVol===undefined){ settings.sfxVol=v.volume; delete settings.volume; } } }   // one volume became two in v2.1.0
function saveLife(){ lsSet(K_LIFE,life); }
function loadLife(){ const v=lsGet(K_LIFE), base=Meta.newLife(); if(v&&v.v===1) life=Object.assign(base,v,{streak:{...base.streak,...v.streak},records:{...base.records,...v.records}}); else life=base; }
const runScore=()=>Object.values(dayState.scores).reduce((a,b)=>a+b,0)+(dayState.bonus||0);   // this descent's points so far
function applyDisplaySettings(){ REDUCE=MEDIA_REDUCE||settings.reduce; document.documentElement.classList.toggle('reduce',!!settings.reduce); document.documentElement.classList.toggle('large',!!settings.large); }
// two buses into the master: sound effects and music, each with its own volume (70 = the old default level)
const busLevel=v=>2.2*(v/70);
let sfxBus=null, musicBus=null;
function applyAudioSettings(){ if(sfxBus) sfxBus.gain.value=busLevel(settings.sfxVol); if(musicBus) musicBus.gain.value=busLevel(settings.musicVol); if(settings.music&&soundMusicWanted()) startMusic(); else stopMusic(); }
// v2.9.4 (B-30): the Ancient Core is quiet (musicHold); the music comes back when the run starts over (it used to stay off until a tap,
// or creep back in during the Core when the 4-second check woke it)
let music=null, musicHold=false; const soundMusicWanted=()=>!!settings.music&&!musicHold;
function startMusic(){ const c=audioCtx(); if(!c||!master) return; if(c.state!=='running'){ c.resume().catch(()=>{}); } if(!music) music=Meta.createMusic(c,musicBus); music.start(); }
function stopMusic(){ if(music) music.stop(); }
