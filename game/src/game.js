'use strict';
/* Ember Vale — The Lantern Road. A complete open-world game in canvas:
   cross the vale on foot or horseback, follow the quest road, fight thorn
   wolves, light the beacons and face the Warden. Day turns to night. */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lerp=(a,b,t)=>a+(b-a)*t;
function resize(){ cv.width=innerWidth; cv.height=innerHeight; }
addEventListener('resize',resize); resize();

const S={ mode:'title', t:0, dayT:0.32, cam:{x:620,y:1500}, shake:0,
  quest:0, shards:0, wolvesDown:0, beaconsLit:0, coins:12, potions:2,
  dialog:null, toast:'', toastT:0, map:false, won:false, rain:0, stam:100 };
const P={ x:620,y:1560,vx:0,vy:0,face:1,walk:0,hp:100,maxhp:100,stam:100,
  atkT:0,hurtT:0,mounted:false,swim:false };
const HORSE={ x:760,y:1560,face:-1,graze:0 };
let enemies=[], drops=[], parts=[], floaters=[];
function spawnWolves(n,cx,cy){
  for(let i=0;i<n;i++) enemies.push({x:cx+Math.cos(i*2.2)*260,y:cy+Math.sin(i*2.2)*200,
    hp:40,maxhp:40,vx:0,vy:0,face:1,biteT:0,hurtT:0,boss:false,phase:Math.random()*6});
}
function spawnBoss(){ enemies.push({x:2960,y:1080,hp:260,maxhp:260,vx:0,vy:0,face:-1,
  biteT:0,hurtT:0,boss:true,phase:0}); }
spawnWolves(6,2050,1650); spawnWolves(4,1750,1050);

const keys={};
addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true;
  if(['arrowup','arrowdown',' '].includes(e.key.toLowerCase())) e.preventDefault();
  if(S.mode==='title'&&(e.key==='Enter'||e.key===' ')) startGame();
  else if(S.mode==='play'){
    if(e.key.toLowerCase()==='m') S.map=!S.map;
    if(e.key.toLowerCase()==='e') interact();
    if(e.key.toLowerCase()==='f') toggleHorse();
    if(e.key.toLowerCase()==='q') drinkPotion();
    if(e.key===' '||e.key.toLowerCase()==='j') attack();
    if(e.key.toLowerCase()==='c') saveGame(true);
  }
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('pointerdown',()=>{ if(S.mode==='title') startGame(); else attack(); });
document.querySelectorAll('#touch button').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();
    if(k==='attack')attack(); else if(k==='interact')interact();
    else if(k==='map')S.map=!S.map; else keys[k]=true;});
  b.addEventListener('pointerup',()=>keys[k]=false);
});
function startGame(){ if(S.mode==='title'){ S.mode='play'; toast('Speak with Mira — follow the golden route'); } }
function toast(m){ S.toast=m; S.toastT=4; }
function objective(){
  if(S.quest===0) return {x:660,y:1460,label:'Mira'};
  if(S.quest===1){ const s=SHARDS.find(s=>!s.taken); return s?{x:s.x,y:s.y,label:'Ember shard'}:{x:660,y:1460,label:'Return to Mira'}; }
  if(S.quest===2){ const e=enemies.find(e=>!e.boss); return e?{x:e.x,y:e.y,label:'Thorn wolf'}:{x:1750,y:900,label:'Beacon'}; }
  if(S.quest===3){ const b=BEACONS.find(b=>!b.lit); return b?{x:b.x,y:b.y,label:'Beacon'}:{x:2960,y:1080,label:'Shrine'}; }
  if(S.quest===4) return {x:2960,y:1080,label:'Thorn Warden'};
  return {x:620,y:1500,label:'Emberwick'};
}
function interact(){
  if(S.dialog){ S.dialog.i++; if(S.dialog.i>=S.dialog.lines.length) S.dialog=null; return; }
  for(const n of NPCS) if(dist(P,n)<86){
    S.dialog={name:n.name,lines:n.lines,i:0};
    if(n.name.startsWith('Mira')){
      if(S.quest===0){ S.quest=1; toast('Quest: gather 5 ember shards'); }
      else if(S.quest===1&&S.shards>=5){ S.quest=2; S.potions+=2;
        S.dialog={name:n.name,i:0,lines:['Your lantern burns true again. Take these potions.','Now drive off the thorn wolves by the chapel road.']};
        toast('Quest: drive off 3 thorn wolves'); }
    }
    return;
  }
  for(const b of BEACONS) if(!b.lit&&dist(P,b)<92){
    if(S.quest<3){ toast('The beacon is cold. Mira may know why.'); return; }
    b.lit=true; S.beaconsLit++; burst(b.x,b.y-70,'#ffb703',42); chime(660);
    toast('Beacon lit '+S.beaconsLit+' / 3');
    if(S.beaconsLit>=3){ S.quest=4; spawnBoss(); toast('The Thorn Warden wakes at the shrine!'); }
    return;
  }
  toast('Nothing here. The road goes on.');
}
function toggleHorse(){
  if(P.mounted){ P.mounted=false; HORSE.x=P.x+44; HORSE.y=P.y+10; toast('You dismount.'); }
  else if(dist(P,HORSE)<96){ P.mounted=true; toast('Riding! Shift to gallop, F to dismount.'); chime(440); }
  else toast('Your horse is not near. It waits by the stable.');
}
function drinkPotion(){
  if(S.potions>0&&P.hp<P.maxhp){ S.potions--; P.hp=Math.min(P.maxhp,P.hp+45);
    floater(P.x,P.y-56,'+45','#7bf1a8'); chime(880); }
  else toast(S.potions?'Already hale.':'No potions left.');
}
function attack(){
  if(S.mode!=='play'||P.atkT>0||S.dialog) return;
  P.atkT=0.34; swing();
  for(const e of enemies){
    const d=dist(P,e), reach=e.boss?118:92;
    if(d<reach&&Math.sign(e.x-P.x)===P.face||d<44){
      e.hp-=e.boss?16:20; e.hurtT=0.18; e.vx+=P.face*230; S.shake=Math.max(S.shake,3);
      burst(e.x,e.y-24,'#ffd166',10); floater(e.x,e.y-58,'-'+(e.boss?16:20),'#ffe9b0');
      if(e.hp<=0) killEnemy(e);
    }
  }
}
function killEnemy(e){
  e.dead=true; burst(e.x,e.y-20,e.boss?'#c77dff':'#95d5b2',e.boss?90:30);
  drops.push({x:e.x,y:e.y,kind:Math.random()<0.5?'heart':'coin',t:0});
  if(e.boss){ S.quest=5; S.won=true; S.dayT=0.30; toast('Dawn breaks over Ember Vale!'); fanfare(); }
  else if(S.quest===2){ S.wolvesDown++; toast('Thorn wolves driven off '+Math.min(3,S.wolvesDown)+' / 3');
    if(S.wolvesDown>=3){ S.quest=3; toast('Quest: light the three beacons'); } }
  saveGame(false);
}
function burst(x,y,c,n){ for(let i=0;i<n;i++){ const a=Math.random()*6.28,v=40+Math.random()*170;
  parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:0.9,c,r:2+Math.random()*3}); } }
function floater(x,y,text,c){ floaters.push({x,y,text,c,t:0}); }
function saveGame(manual){
  try{ localStorage.setItem('ember-vale',JSON.stringify({x:P.x,y:P.y,hp:P.hp,quest:S.quest,
    shards:S.shards,coins:S.coins,potions:S.potions,beacons:BEACONS.map(b=>b.lit),
    taken:SHARDS.map(s=>s.taken)}));
    if(manual) toast('Journey saved (C).'); }catch(e){}
}
function loadGame(){
  try{ const d=JSON.parse(localStorage.getItem('ember-vale')); if(!d) return;
    Object.assign(P,{x:d.x,y:d.y,hp:d.hp}); S.quest=d.quest; S.shards=d.shards;
    S.coins=d.coins; S.potions=d.potions;
    d.beacons.forEach((v,i)=>{BEACONS[i].lit=v; if(v)S.beaconsLit++;});
    d.taken.forEach((v,i)=>SHARDS[i].taken=v);
    if(S.quest===4) spawnBoss();
  }catch(e){}
}
/* --- synthesized sound, no audio files --- */
let AC=null;
function tone(f,dur,type,vol){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),g=AC.createGain(); o.type=type||'sine'; o.frequency.value=f;
  g.gain.setValueAtTime(vol||0.06,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+dur); }catch(e){} }
function chime(f){ tone(f,0.35,'sine',0.07); tone(f*1.5,0.4,'sine',0.04); }
function swing(){ tone(220,0.12,'triangle',0.03); }
function fanfare(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.5,'triangle',0.08),i*160)); }

/* --- simulation --- */
function blocked(x,y){
  for(const h of HOUSES) if(x>h.x-h.w/2&&x<h.x+h.w/2&&y>h.y-h.h/2+18&&y<h.y+h.h/2) return true;
  for(const t of TREES) if(Math.hypot(x-t.x,y-(t.y+8))<16) return true;
  for(const r of ROCKS) if(Math.hypot(x-r.x,y-r.y)<r.r*0.7) return true;
  return false;
}
function update(dt){
  S.t+=dt; S.dayT=(S.dayT+dt/210)%1;               // a full day in 3.5 minutes
  S.rain=Math.max(0,S.rain-dt*0.02);
  if(Math.random()<dt*0.004) S.rain=1;              // passing showers
  if(S.toastT>0)S.toastT-=dt;
  if(S.mode!=='play') return;
  let dx=(keys.d||keys.arrowright||keys.right?1:0)-(keys.a||keys.arrowleft||keys.left?1:0);
  let dy=(keys.s||keys.arrowdown||keys.down?1:0)-(keys.w||keys.arrowup||keys.up?1:0);
  const len=Math.hypot(dx,dy)||1; dx/=len; dy/=len;
  P.swim=Math.hypot(P.x-2380,P.y-640)<300;
  const sprint=(keys.shift)&&S.stam>1&&(dx||dy);
  if(sprint)S.stam=Math.max(0,S.stam-dt*26); else S.stam=Math.min(100,S.stam+dt*16);
  const speed=(P.mounted?430:235)*(sprint?1.55:1)*(P.swim&&!P.mounted?0.45:1);
  if(!S.dialog){
    const nx=clamp(P.x+dx*speed*dt,40,WORLD.w-40), ny=clamp(P.y+dy*speed*dt,60,WORLD.h-40);
    if(!blocked(nx,P.y))P.x=nx; if(!blocked(P.x,ny))P.y=ny;
    if(dx)P.face=Math.sign(dx);
    if(dx||dy){ P.walk+=dt*(P.mounted?13:10);
      if(Math.random()<dt*6)parts.push({x:P.x,y:P.y+18,vx:-dx*30,vy:-14,life:0.5,c:'rgba(220,205,170,.7)',r:3}); }
  }
  if(P.mounted){ HORSE.x=P.x; HORSE.y=P.y+16; HORSE.face=P.face; }
  else HORSE.graze+=dt;
  if(P.atkT>0)P.atkT-=dt; if(P.hurtT>0)P.hurtT-=dt;
  for(const n of NPCS){ n.x=n.home[0]+Math.sin(S.t*0.24+n.home[1])*46;
                        n.y=n.home[1]+Math.cos(S.t*0.19+n.home[0])*22; }
  for(const s of SHARDS) if(!s.taken&&dist(P,s)<46){ s.taken=true; S.shards++;
    burst(s.x,s.y,'#ffb703',26); chime(990); floater(s.x,s.y-40,'Ember shard '+S.shards,'#ffd166');
    if(S.quest===1)toast('Ember shards '+Math.min(5,S.shards)+' / 5'+(S.shards>=5?' — return to Mira':'')); }
  for(const e of enemies){
    if(e.dead)continue;
    const d=dist(P,e), aggro=e.boss?560:380;
    e.hurtT-=dt; e.biteT-=dt;
    if(d<aggro&&!S.dialog){ const a=Math.atan2(P.y-e.y,P.x-e.x);
      const sp=e.boss?118:152;
      e.x+=Math.cos(a)*sp*dt+e.vx*dt; e.y+=Math.sin(a)*sp*dt+e.vy*dt;
      e.face=Math.cos(a)>=0?1:-1;
      if(d<(e.boss?96:58)&&e.biteT<=0){ e.biteT=0.9; P.hp-=e.boss?16:9; P.hurtT=0.3;
        S.shake=6; floater(P.x,P.y-60,'-'+(e.boss?16:9),'#ff8fa3'); tone(140,0.2,'sawtooth',0.05);
        if(P.hp<=0){ P.hp=P.maxhp; P.x=620; P.y=1560; P.mounted=false;
          toast('You wake in Emberwick. The road forgives.'); } }
    } else { e.x+=Math.sin(S.t*0.5+e.phase)*22*dt; e.y+=Math.cos(S.t*0.4+e.phase)*16*dt; }
    e.vx*=0.86; e.vy*=0.86;
  }
  enemies=enemies.filter(e=>!e.dead);
  for(const d of drops){ d.t+=dt; if(dist(P,d)<44&&!d.got){ d.got=true;
    if(d.kind==='heart'){P.hp=Math.min(P.maxhp,P.hp+30);floater(P.x,P.y-54,'+30','#7bf1a8');}
    else{S.coins+=7;floater(P.x,P.y-54,'+7 coins','#ffd166');} chime(1200); } }
  drops=drops.filter(d=>!d.got&&d.t<40);
  for(const p of parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=190*dt; p.life-=dt; }
  parts=parts.filter(p=>p.life>0);
  for(const f of floaters){ f.y-=34*dt; f.t+=dt; }
  floaters=floaters.filter(f=>f.t<1.4);
  S.cam.x=lerp(S.cam.x,P.x,1-Math.pow(0.0015,dt));
  S.cam.y=lerp(S.cam.y,P.y,1-Math.pow(0.0015,dt));
  S.shake=Math.max(0,S.shake-dt*22);
}
/* --- painting --- */
function daylight(){ // 0 night .. 1 noon
  const t=S.dayT; return clamp(Math.sin((t-0.25)*Math.PI*2)*1.25+0.35,0.06,1);
}
function draw(){
  const W=cv.width,H=cv.height,dl=daylight();
  const shx=(Math.random()-0.5)*S.shake, shy=(Math.random()-0.5)*S.shake;
  const camX=clamp(S.cam.x,W/2,WORLD.w-W/2)+shx, camY=clamp(S.cam.y,H/2,WORLD.h-H/2)+shy;
  const X=x=>x-camX+W/2, Y=y=>y-camY+H/2;
  // ground: meadow bands by latitude, forest floor in the north
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#5d8a4e'); g.addColorStop(0.55,'#7aa95c'); g.addColorStop(1,'#a9b96a');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(46,90,54,.35)';
  ctx.beginPath(); ctx.ellipse(X(1500),Y(420),1500,430,0,0,7); ctx.fill();
  ctx.fillStyle='rgba(214,178,106,.5)';
  ctx.beginPath(); ctx.ellipse(X(2700),Y(2050),900,520,0,0,7); ctx.fill();
  // river from Frostmere to the chapel marsh
  ctx.strokeStyle='rgba(84,160,196,.85)'; ctx.lineWidth=64; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(X(2380),Y(640));
  ctx.bezierCurveTo(X(2150),Y(1100),X(2300),Y(1500),X(2050),Y(1900)); ctx.stroke();
  ctx.strokeStyle='rgba(190,230,245,.7)'; ctx.lineWidth=10;
  ctx.beginPath(); ctx.moveTo(X(2380),Y(640));
  ctx.bezierCurveTo(X(2150),Y(1100),X(2300),Y(1500),X(2050),Y(1900)); ctx.stroke();
  // lake
  ctx.fillStyle='#4f9dbd'; ctx.beginPath(); ctx.ellipse(X(2380),Y(640),330,215,0,0,7); ctx.fill();
  ctx.fillStyle='rgba(220,242,250,.55)';
  for(let i=0;i<7;i++){ ctx.beginPath();
    ctx.ellipse(X(2200+i*58),Y(580+((i*67)%130)+Math.sin(S.t*1.4+i)*4),34,5,0,0,7); ctx.fill(); }
  // roads
  for(const road of ROADS){
    ctx.strokeStyle='#c9a86a'; ctx.lineWidth=34; ctx.beginPath();
    road.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y))); ctx.stroke();
    ctx.strokeStyle='rgba(240,220,170,.8)'; ctx.lineWidth=5; ctx.setLineDash([16,20]);
    ctx.beginPath(); road.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  // golden route to the current objective
  const ob=objective();
  ctx.strokeStyle='rgba(255,183,3,.85)'; ctx.lineWidth=4; ctx.setLineDash([4,14]);
  ctx.lineDashOffset=-S.t*46; ctx.beginPath(); ctx.moveTo(X(P.x),Y(P.y));
  ctx.quadraticCurveTo(X((P.x+ob.x)/2),Y(Math.min(P.y,ob.y)-160),X(ob.x),Y(ob.y)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle='#ffb703'; ctx.beginPath();
  ctx.arc(X(ob.x),Y(ob.y)-54+Math.sin(S.t*3)*6,9,0,7); ctx.fill();
  ctx.fillStyle='#fff3d6'; ctx.font='bold 15px Georgia'; ctx.textAlign='center';
  ctx.fillText('◆ '+ob.label,X(ob.x),Y(ob.y)-76+Math.sin(S.t*3)*6);
  for(const f of FLOWERS){ if(Math.abs(X(f.x))>W+30)continue;
    ctx.fillStyle=f.c; ctx.beginPath(); ctx.arc(X(f.x),Y(f.y),3.4,0,7); ctx.fill(); }
  ctx.strokeStyle='rgba(52,96,52,.65)'; ctx.lineWidth=2;
  for(const gr of GRASS){ const gx=X(gr.x); if(gx<-20||gx>W+20)continue;
    ctx.beginPath(); ctx.moveTo(gx,Y(gr.y));
    ctx.lineTo(gx+Math.sin(gr.a+S.t*1.6)*5,Y(gr.y)-11); ctx.stroke(); }
  // bridge over the river
  ctx.fillStyle='#8a6844'; ctx.fillRect(X(2060),Y(1000),300,44);
  ctx.fillStyle='#a37c50'; for(let i=0;i<10;i++)ctx.fillRect(X(2070+i*29),Y(1004),20,36);
  const drawables=[];
  for(const t of TREES)drawables.push({y:t.y,f:()=>drawTree(X(t.x),Y(t.y),t)});
  for(const r of ROCKS)drawables.push({y:r.y,f:()=>drawRock(X(r.x),Y(r.y),r)});
  for(const h of HOUSES)drawables.push({y:h.y+h.h/2,f:()=>drawHouse(X(h.x),Y(h.y),h,dl)});
  for(const b of BEACONS)drawables.push({y:b.y,f:()=>drawBeacon(X(b.x),Y(b.y),b)});
  for(const n of NPCS)drawables.push({y:n.y,f:()=>drawPerson(X(n.x),Y(n.y),n.c,Math.sin(S.t*2+n.home[0])*2,n.name.split(',')[0])});
  if(!P.mounted)drawables.push({y:HORSE.y,f:()=>drawHorse(X(HORSE.x),Y(HORSE.y),HORSE.face,0)});
  for(const e of enemies)drawables.push({y:e.y,f:()=>drawWolf(X(e.x),Y(e.y),e)});
  drawables.push({y:P.y+4,f:()=>{ if(P.mounted)drawHorse(X(P.x),Y(P.y+16),P.face,P.walk);
                                  drawPlayer(X(P.x),Y(P.y-(P.mounted?34:0))); }});
  drawables.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
  for(const s of SHARDS) if(!s.taken){ const bob=Math.sin(S.t*2.6+s.id)*7;
    glow(X(s.x),Y(s.y)+bob,44,'rgba(255,183,3,.5)');
    ctx.fillStyle='#ffb703'; ctx.save(); ctx.translate(X(s.x),Y(s.y)+bob);
    ctx.rotate(S.t*1.8+s.id); ctx.fillRect(-8,-8,16,16); ctx.restore(); }
  for(const d of drops){ ctx.font='24px serif'; ctx.textAlign='center';
    ctx.fillText(d.kind==='heart'?'❤':'🪙',X(d.x),Y(d.y)+Math.sin(S.t*4)*4); }
  for(const p of parts){ ctx.globalAlpha=clamp(p.life,0,1); ctx.fillStyle=p.c;
    ctx.beginPath(); ctx.arc(X(p.x),Y(p.y),p.r,0,7); ctx.fill(); }
  ctx.globalAlpha=1;
  for(const f of floaters){ ctx.globalAlpha=1-f.t/1.4; ctx.fillStyle=f.c;
    ctx.font='bold 19px Georgia'; ctx.textAlign='center'; ctx.fillText(f.text,X(f.x),Y(f.y)); }
  ctx.globalAlpha=1;
  // shrine thorns
  ctx.strokeStyle='rgba(61,43,79,.75)'; ctx.lineWidth=5;
  for(let i=0;i<9;i++){ const a=i/9*6.28; ctx.beginPath();
    ctx.moveTo(X(2960+Math.cos(a)*118),Y(1080+Math.sin(a)*86));
    ctx.quadraticCurveTo(X(2960+Math.cos(a)*88),Y(1080+Math.sin(a)*62-44),
      X(2960+Math.cos(a)*58),Y(1080+Math.sin(a)*40-82)); ctx.stroke(); }
  drawLandmarkSigns(X,Y,W,H);
  // night veil + lantern light
  if(dl<0.92){ ctx.fillStyle='rgba(10,16,44,'+(0.62*(1-dl))+')'; ctx.fillRect(0,0,W,H);
    glow(X(P.x),Y(P.y)-30,190,'rgba(255,190,90,.34)');
    for(const b of BEACONS) if(b.lit)glow(X(b.x),Y(b.y)-80,240,'rgba(255,170,60,.4)');
    for(const h of HOUSES)glow(X(h.x),Y(h.y),70,'rgba(255,205,120,.28)');
    ctx.fillStyle='rgba(255,240,180,.9)';
    for(let i=0;i<26;i++){ const fx=(i*173+S.t*22)%W, fy=(i*97+Math.sin(S.t+i)*26+H)%H;
      ctx.beginPath(); ctx.arc(fx,fy,1.8,0,7); ctx.fill(); } }
  if(S.rain>0.03){ ctx.strokeStyle='rgba(190,220,245,'+(0.55*S.rain)+')'; ctx.lineWidth=2;
    ctx.beginPath(); for(let i=0;i<130;i++){ const rx=(i*97+S.t*640)%W, ry=(i*61+S.t*880)%H;
      ctx.moveTo(rx,ry); ctx.lineTo(rx-7,ry+20); } ctx.stroke(); }
  if(P.hurtT>0){ ctx.fillStyle='rgba(200,30,50,'+(P.hurtT*0.55)+')'; ctx.fillRect(0,0,W,H); }
  drawHUD(W,H,dl);
  if(S.map)drawMap(W,H);
  if(S.dialog)drawDialog(W,H);
  if(S.mode==='title')drawTitle(W,H);
  if(S.won&&S.quest===5)drawBanner(W,'☀ Dawn over Ember Vale — the Lantern Road is lit ☀');
}
function glow(x,y,r,c){ const g=ctx.createRadialGradient(x,y,4,x,y,r);
  g.addColorStop(0,c); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); }

function shadow(x,y,rx){ ctx.fillStyle='rgba(0,0,0,.24)'; ctx.beginPath();
  ctx.ellipse(x,y,rx,rx*0.32,0,0,7); ctx.fill(); }
function drawTree(x,y,t){ shadow(x,y+10,t.r);
  ctx.fillStyle='#6b4a2f'; ctx.fillRect(x-5,y-16,10,28);
  if(t.pine){ for(let i=0;i<3;i++){ ctx.fillStyle='hsl('+(132+t.hue)+' 42% '+(24+i*6)+'%)';
    ctx.beginPath(); const w=t.r*(1.15-i*0.26), top=y-t.r*2.1+i*t.r*0.62;
    ctx.moveTo(x,top); ctx.lineTo(x-w,top+t.r*1.15); ctx.lineTo(x+w,top+t.r*1.15);
    ctx.closePath(); ctx.fill(); } }
  else{ for(const [ox,oy,r] of [[0,-t.r*1.25,t.r],[ -t.r*0.62,-t.r*0.8,t.r*0.68],[t.r*0.62,-t.r*0.8,t.r*0.68]]){
    ctx.fillStyle='hsl('+(104+t.hue)+' 46% 34%)'; ctx.beginPath(); ctx.arc(x+ox,y+oy,r,0,7); ctx.fill();
    ctx.fillStyle='hsl('+(96+t.hue)+' 52% 44%)'; ctx.beginPath(); ctx.arc(x+ox-r*0.25,y+oy-r*0.3,r*0.55,0,7); ctx.fill(); } }
}
function drawRock(x,y,r){ shadow(x,y+r.r*0.5,r.r);
  ctx.fillStyle='#8d99ae'; ctx.beginPath();
  ctx.moveTo(x-r.r,y+r.r*0.5); ctx.lineTo(x-r.r*0.4,y-r.r*0.8); ctx.lineTo(x+r.r*0.5,y-r.r);
  ctx.lineTo(x+r.r,y+r.r*0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#b8c4d4'; ctx.beginPath(); ctx.moveTo(x-r.r*0.4,y-r.r*0.8);
  ctx.lineTo(x+r.r*0.5,y-r.r); ctx.lineTo(x+r.r*0.2,y); ctx.lineTo(x-r.r*0.5,y); ctx.closePath(); ctx.fill(); }
function drawHouse(x,y,h,dl){ shadow(x,y+h.h/2,h.w*0.62);
  ctx.fillStyle=h.chapel?'#cfc8b8':'#e8d8b0'; ctx.fillRect(x-h.w/2,y-h.h/2,h.w,h.h);
  ctx.fillStyle=h.roof; ctx.beginPath();
  ctx.moveTo(x-h.w/2-14,y-h.h/2); ctx.lineTo(x,y-h.h/2-h.h*0.72); ctx.lineTo(x+h.w/2+14,y-h.h/2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.18)'; ctx.beginPath();
  ctx.moveTo(x,y-h.h/2-h.h*0.72); ctx.lineTo(x+h.w/2+14,y-h.h/2); ctx.lineTo(x,y-h.h/2); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#5e4128'; ctx.fillRect(x-13,y+h.h/2-44,26,44);
  ctx.fillStyle=dl<0.55?'#ffd166':'#9fd8e8';
  ctx.fillRect(x-h.w/2+14,y-12,20,24); ctx.fillRect(x+h.w/2-34,y-12,20,24);
  if(h.tower){ ctx.fillStyle='#7a5a3a'; ctx.fillRect(x-30,y-h.h/2-86,60,44);
    ctx.fillStyle='#ffb703'; ctx.beginPath(); ctx.arc(x,y-h.h/2-64,9,0,7); ctx.fill(); }
  if(h.chapel){ ctx.strokeStyle='#5e4a7a'; ctx.lineWidth=5; ctx.beginPath();
    ctx.moveTo(x,y-h.h/2-h.h*0.72-34); ctx.lineTo(x,y-h.h/2-h.h*0.72+4);
    ctx.moveTo(x-13,y-h.h/2-h.h*0.72-20); ctx.lineTo(x+13,y-h.h/2-h.h*0.72-20); ctx.stroke(); }
}
function drawBeacon(x,y,b){ shadow(x,y+8,44);
  ctx.fillStyle='#6c757d'; ctx.beginPath();
  ctx.moveTo(x-30,y+8); ctx.lineTo(x-14,y-104); ctx.lineTo(x+14,y-104); ctx.lineTo(x+30,y+8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle='#495057'; ctx.fillRect(x-24,y-126,48,24);
  if(b.lit){ const fl=1+Math.sin(S.t*9+x)*0.16;
    ctx.fillStyle='#ff8500'; ctx.beginPath(); ctx.ellipse(x,y-146,17*fl,30*fl,0,0,7); ctx.fill();
    ctx.fillStyle='#ffd166'; ctx.beginPath(); ctx.ellipse(x,y-140,9*fl,19*fl,0,0,7); ctx.fill();
  }
  else{ ctx.fillStyle='#343a40'; ctx.beginPath(); ctx.arc(x,y-138,11,0,7); ctx.fill(); }
}
function drawPerson(x,y,c,bob,name){ shadow(x,y+24,20);
  ctx.fillStyle=c; ctx.beginPath(); ctx.ellipse(x,y+4+bob,15,21,0,0,7); ctx.fill();
  ctx.fillStyle='#f2c49b'; ctx.beginPath(); ctx.arc(x,y-24+bob,11,0,7); ctx.fill();
  ctx.fillStyle='#4a3220'; ctx.beginPath(); ctx.arc(x,y-29+bob,11,Math.PI,0); ctx.fill();
  ctx.fillStyle='rgba(255,248,225,.92)'; ctx.font='bold 13px Georgia'; ctx.textAlign='center';
  ctx.fillText(name,x,y-46+bob);
}
function drawHorse(x,y,face,walk){ shadow(x,y+26,52);
  const leg=Math.sin(walk)*10;
  ctx.strokeStyle='#7a4a2b'; ctx.lineWidth=8; ctx.lineCap='round';
  for(const [ox,ph] of [[-32,0],[32,Math.PI],[-22,Math.PI],[24,0]]){
    ctx.beginPath(); ctx.moveTo(x+ox*face,y+8);
    ctx.lineTo(x+ox*face+Math.sin(walk+ph)*12,y+34); ctx.stroke(); }
  ctx.fillStyle='#9c6644'; ctx.beginPath(); ctx.ellipse(x,y,52,24,0,0,7); ctx.fill();
  ctx.fillStyle='#b07d4f'; ctx.beginPath(); ctx.ellipse(x-6,y-8,42,16,0,0,7); ctx.fill();
  ctx.save(); ctx.translate(x+48*face,y-22); ctx.rotate(face*0.5);
  ctx.fillStyle='#9c6644'; ctx.beginPath(); ctx.ellipse(12*face,0,24,12,0,0,7); ctx.fill();
  ctx.fillStyle='#5e4128'; ctx.fillRect(-6,-20,10,26); ctx.restore();
  ctx.fillStyle='#2b2118'; ctx.beginPath(); ctx.arc(x+58*face,y-28,3.4,0,7); ctx.fill();
  ctx.strokeStyle='#5e4128'; ctx.lineWidth=7; ctx.beginPath();
  ctx.moveTo(x-50*face,y-10); ctx.quadraticCurveTo(x-70*face,y+12,x-62*face,y+34); ctx.stroke();
  ctx.fillStyle='#7f5539'; ctx.fillRect(x-20,y-30,40,14);
  ctx.fillStyle='#e76f51'; ctx.fillRect(x-16,y-26,32,7);
}
function drawWolf(x,y,e){ const s=e.boss?1.85:1; shadow(x,y+20*s,40*s);
  const run=Math.sin(S.t*11+e.phase)*7*s;
  ctx.strokeStyle=e.boss?'#3d2b4f':'#4a4e57'; ctx.lineWidth=7*s; ctx.lineCap='round';
  for(const [ox,ph] of [[-24,0],[24,3],[-14,3],[16,0]]){
    ctx.beginPath(); ctx.moveTo(x+ox*s*e.face,y+6*s);
    ctx.lineTo(x+ox*s*e.face+Math.sin(S.t*11+ph)*9*s,y+26*s); ctx.stroke(); }
  ctx.fillStyle=e.hurtT>0?'#e63946':(e.boss?'#4a3566':'#5c6370');
  ctx.beginPath(); ctx.ellipse(x,y,42*s,20*s,0,0,7); ctx.fill();
  ctx.fillStyle=e.boss?'#5e4580':'#6e7684';
  ctx.beginPath(); ctx.ellipse(x+40*s*e.face,y-12*s,20*s,14*s,0,0,7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x+30*s*e.face,y-24*s); ctx.lineTo(x+38*s*e.face,y-42*s);
  ctx.lineTo(x+46*s*e.face,y-24*s); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#ffd60a'; ctx.beginPath(); ctx.arc(x+46*s*e.face,y-15*s,3.6*s,0,7); ctx.fill();
  ctx.fillStyle='#fff'; for(let i=0;i<3;i++){ ctx.beginPath();
    const tx=x+(52+i*6)*s*e.face; ctx.moveTo(tx,y-6*s); ctx.lineTo(tx+3*s*e.face,y+3*s);
    ctx.lineTo(tx+6*s*e.face,y-6*s); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle=e.boss?'#2b1d3d':'#3a3f47'; ctx.lineWidth=6*s; ctx.beginPath();
  ctx.moveTo(x-40*s*e.face,y-8*s); ctx.quadraticCurveTo(x-62*s*e.face,y-26*s,x-70*s*e.face,y-6*s); ctx.stroke();
  if(e.boss){ ctx.strokeStyle='#7b5ea7'; ctx.lineWidth=5;
    for(let i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(x+(-28+i*15)*s,y-16*s);
      ctx.lineTo(x+(-34+i*15)*s,y-40*s); ctx.stroke(); } }
  // hp bar
  ctx.fillStyle='rgba(0,0,0,.5)'; ctx.fillRect(x-36*s,y-58*s,72*s,8);
  ctx.fillStyle=e.boss?'#c77dff':'#e63946';
  ctx.fillRect(x-36*s,y-58*s,72*s*clamp(e.hp/e.maxhp,0,1),8);
  if(e.boss){ ctx.fillStyle='#e9d5ff'; ctx.font='bold 16px Georgia'; ctx.textAlign='center';
    ctx.fillText('THE THORN WARDEN',x,y-68*s); }
}
function drawPlayer(x,y){ shadow(x,y+26,22);
  const bob=Math.abs(Math.sin(P.walk))*4, f=P.face;
  ctx.strokeStyle='#31556b'; ctx.lineWidth=9; ctx.lineCap='round';
  if(!P.mounted)for(const ph of [0,Math.PI]){ ctx.beginPath(); ctx.moveTo(x,y+12);
    ctx.lineTo(x+Math.sin(P.walk+ph)*13,y+30); ctx.stroke(); }
  ctx.fillStyle=P.hurtT>0?'#e63946':'#1d7874';
  ctx.beginPath(); ctx.ellipse(x,y-2-bob,16,23,0,0,7); ctx.fill();
  ctx.fillStyle='#e76f51'; ctx.beginPath(); ctx.moveTo(x-15,y-18-bob);
  ctx.quadraticCurveTo(x-34*f,y+8-bob,x-20*f,y+26-bob); ctx.lineTo(x-4,y+16-bob);
  ctx.closePath(); ctx.fill();                                   // scarf-cape
  ctx.fillStyle='#f2c49b'; ctx.beginPath(); ctx.arc(x,y-32-bob,12,0,7); ctx.fill();
  ctx.fillStyle='#264653'; ctx.beginPath(); ctx.arc(x,y-37-bob,12.5,Math.PI,0); ctx.fill();
  ctx.fillRect(x-16,y-38-bob,32,5);                              // traveller hat brim
  // lantern in the off hand
  const lx=x-24*f, ly=y+2-bob+Math.sin(S.t*3)*2;
  glow(lx,ly,54,'rgba(255,190,90,.45)');
  ctx.fillStyle='#8a6844'; ctx.fillRect(lx-7,ly-10,14,20);
  ctx.fillStyle='#ffd166'; ctx.fillRect(lx-4,ly-6,8,12);
  // sword swing
  ctx.save(); ctx.translate(x+14*f,y-8-bob);
  const ang=P.atkT>0?lerp(-1.9,0.9,1-P.atkT/0.34):0.55;
  ctx.rotate(f*ang); ctx.strokeStyle='#e9ecef'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(38*f,0); ctx.stroke();
  ctx.strokeStyle='#8a6844'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(-8*f,0); ctx.lineTo(2*f,0); ctx.stroke(); ctx.restore();
}
function drawLandmarkSigns(X,Y,W,H){
  ctx.font='italic bold 17px Georgia'; ctx.textAlign='center';
  for(const l of LANDMARKS){ const x=X(l.x),y=Y(l.y);
    if(x<-160||x>W+160||y<-80||y>H+80)continue;
    ctx.fillStyle='rgba(30,24,16,.55)';
    const w=ctx.measureText(l.name).width+22;
    ctx.beginPath(); ctx.roundRect(x-w/2,y-118,w,28,9); ctx.fill();
    ctx.fillStyle='#ffe9b0'; ctx.fillText(l.name,x,y-98); }
}
function panel(x,y,w,h){ ctx.fillStyle='rgba(18,24,32,.78)';
  ctx.beginPath(); ctx.roundRect(x,y,w,h,14); ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,.65)'; ctx.lineWidth=2; ctx.stroke(); }
function drawHUD(W,H,dl){
  panel(18,16,300,96);
  ctx.fillStyle='#ffe9b0'; ctx.font='bold 19px Georgia'; ctx.textAlign='left';
  ctx.fillText('EMBER VALE',36,44);
  ctx.fillStyle='rgba(0,0,0,.55)'; ctx.fillRect(36,56,240,15);
  ctx.fillStyle='#e63946'; ctx.fillRect(36,56,240*clamp(P.hp/P.maxhp,0,1),15);
  ctx.fillStyle='#fff'; ctx.font='bold 12px Georgia';
  ctx.fillText('HP '+Math.ceil(P.hp)+' / '+P.maxhp,42,68);
  ctx.fillStyle='rgba(0,0,0,.55)'; ctx.fillRect(36,78,240,10);
  ctx.fillStyle='#7bf1a8'; ctx.fillRect(36,78,240*S.stam/100,10);
  ctx.fillStyle='#ffe9b0'; ctx.font='16px Georgia';
  ctx.fillText('🪙 '+S.coins+'   🧪 '+S.potions+' (Q)   ◆ '+S.shards+' shards',36,106);
  // quest tracker
  const q=QUESTS[S.quest], ob=objective();
  const d=Math.round(Math.hypot(P.x-ob.x,P.y-ob.y)/10);
  panel(W-392,16,374,96);
  ctx.fillStyle='#ffd166'; ctx.font='bold 18px Georgia';
  ctx.fillText('✦ '+q.title,W-372,46);
  ctx.fillStyle='#fff8e6'; ctx.font='16px Georgia';
  ctx.fillText(q.text,W-372,72);
  ctx.fillStyle='#bde0fe'; ctx.fillText('→ '+ob.label+' · '+d+' m   (M = map)',W-372,96);
  // clock
  const hh=Math.floor(S.dayT*24), mm=Math.floor((S.dayT*24-hh)*60);
  ctx.fillStyle='#ffe9b0'; ctx.font='bold 17px Georgia'; ctx.textAlign='center';
  ctx.fillText((dl>0.55?'☀ ':'☾ ')+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0'),W/2,40);
  drawMinimap(W,H);
  ctx.fillStyle='rgba(255,248,230,.92)'; ctx.font='15px Georgia'; ctx.textAlign='center';
  ctx.fillText('WASD move · Shift sprint · Space sword · E talk / light · F horse · M map · C save',W/2,H-16);
  if(S.toastT>0){ ctx.globalAlpha=clamp(S.toastT,0,1);
    ctx.font='bold 22px Georgia'; const w=ctx.measureText(S.toast).width+44;
    panel(W/2-w/2,H-96,w,44); ctx.fillStyle='#ffe9b0';
    ctx.fillText(S.toast,W/2,H-67); ctx.globalAlpha=1; }
}
function drawMinimap(W,H){
  const mw=218,mh=162,x0=W-mw-18,y0=H-mh-44,sx=mw/WORLD.w,sy=mh/WORLD.h;
  panel(x0-6,y0-6,mw+12,mh+12);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x0,y0,mw,mh,9); ctx.clip();
  ctx.fillStyle='#6f9a55'; ctx.fillRect(x0,y0,mw,mh);
  ctx.fillStyle='#4f9dbd'; ctx.beginPath();
  ctx.ellipse(x0+2380*sx,y0+640*sy,330*sx,215*sy,0,0,7); ctx.fill();
  ctx.strokeStyle='#c9a86a'; ctx.lineWidth=3;
  for(const road of ROADS){ ctx.beginPath();
    road.forEach(([x,y],i)=>i?ctx.lineTo(x0+x*sx,y0+y*sy):ctx.moveTo(x0+x*sx,y0+y*sy)); ctx.stroke(); }
  for(const l of LANDMARKS){ ctx.fillStyle='#fff3d6'; ctx.beginPath();
    ctx.arc(x0+l.x*sx,y0+l.y*sy,3,0,7); ctx.fill(); }
  const ob=objective();
  ctx.strokeStyle='#ffb703'; ctx.lineWidth=2.5; ctx.setLineDash([4,5]);
  ctx.beginPath(); ctx.moveTo(x0+P.x*sx,y0+P.y*sy); ctx.lineTo(x0+ob.x*sx,y0+ob.y*sy);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle='#ffb703'; ctx.beginPath(); ctx.arc(x0+ob.x*sx,y0+ob.y*sy,5,0,7); ctx.fill();
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x0+P.x*sx,y0+P.y*sy,5.5,0,7); ctx.fill();
  ctx.strokeStyle='#e63946'; ctx.lineWidth=2.5; ctx.stroke();
  ctx.restore();
  ctx.fillStyle='#ffe9b0'; ctx.font='bold 13px Georgia'; ctx.textAlign='left';
  ctx.fillText('EMBER VALE',x0+4,y0+16);
}
function drawMap(W,H){
  ctx.fillStyle='rgba(12,16,24,.72)'; ctx.fillRect(0,0,W,H);
  const mh=Math.min(H-235,500), mw=mh*WORLD.w/WORLD.h;
  const x0=(W-mw)/2,y0=(H-mh)/2+16,sx=mw/WORLD.w,sy=mh/WORLD.h;
  ctx.fillStyle='#e9dcb8'; ctx.beginPath(); ctx.roundRect(x0-14,y0-14,mw+28,mh+28,18); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(x0,y0,mw,mh,12); ctx.clip();
  ctx.fillStyle='#8fb573'; ctx.fillRect(x0,y0,mw,mh);
  ctx.fillStyle='rgba(46,90,54,.5)'; ctx.beginPath();
  ctx.ellipse(x0+1500*sx,y0+420*sy,1500*sx,430*sy,0,0,7); ctx.fill();
  ctx.fillStyle='#5aa7c7'; ctx.beginPath();
  ctx.ellipse(x0+2380*sx,y0+640*sy,330*sx,215*sy,0,0,7); ctx.fill();
  ctx.strokeStyle='#5aa7c7'; ctx.lineWidth=13; ctx.beginPath();
  ctx.moveTo(x0+2380*sx,y0+640*sy);
  ctx.bezierCurveTo(x0+2150*sx,y0+1100*sy,x0+2300*sx,y0+1500*sy,x0+2050*sx,y0+1900*sy); ctx.stroke();
  ctx.strokeStyle='#b98d4f'; ctx.lineWidth=6;
  for(const road of ROADS){ ctx.beginPath();
    road.forEach(([x,y],i)=>i?ctx.lineTo(x0+x*sx,y0+y*sy):ctx.moveTo(x0+x*sx,y0+y*sy)); ctx.stroke(); }
  for(const t of TREES) if(t.x%3<1){ ctx.fillStyle='rgba(38,84,44,.8)';
    ctx.beginPath(); ctx.arc(x0+t.x*sx,y0+t.y*sy,3.4,0,7); ctx.fill(); }
  const ob=objective();
  ctx.strokeStyle='#e63946'; ctx.lineWidth=4; ctx.setLineDash([9,9]); ctx.lineDashOffset=-S.t*30;
  ctx.beginPath(); ctx.moveTo(x0+P.x*sx,y0+P.y*sy);
  ctx.quadraticCurveTo(x0+(P.x+ob.x)/2*sx,y0+Math.min(P.y,ob.y)*sy-40,x0+ob.x*sx,y0+ob.y*sy);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  ctx.textAlign='center';
  for(const l of LANDMARKS){ const x=x0+l.x*sx,y=y0+l.y*sy;
    ctx.fillStyle='#7a4a21'; ctx.beginPath(); ctx.arc(x,y,6,0,7); ctx.fill();
    ctx.fillStyle='#fff3d6'; ctx.beginPath(); ctx.arc(x,y,2.6,0,7); ctx.fill();
    ctx.fillStyle='#3a2c18'; ctx.font='bold 16px Georgia'; ctx.fillText(l.name,x,y-13); }
  ctx.fillStyle='#e63946'; ctx.beginPath(); ctx.arc(x0+ob.x*sx,y0+ob.y*sy,9,0,7); ctx.fill();
  ctx.fillStyle='#fff'; ctx.font='bold 13px Georgia'; ctx.fillText('◆',x0+ob.x*sx,y0+ob.y*sy+4);
  ctx.fillStyle='#1d7874'; ctx.beginPath(); ctx.arc(x0+P.x*sx,y0+P.y*sy,10,0,7); ctx.fill();
  ctx.fillStyle='#fff'; ctx.fillText('YOU',x0+P.x*sx,y0+P.y*sy+26);
  ctx.fillStyle='#3a2c18'; ctx.font='bold 30px Georgia';
  ctx.fillText('— Map of Ember Vale —',W/2,y0-30);
  ctx.font='17px Georgia';
  ctx.fillText('Red route: '+ob.label+'   ·   press M to close',W/2,y0+mh+44);
}
function drawDialog(W,H){
  panel(W/2-420,H-196,840,132);
  ctx.fillStyle='#ffd166'; ctx.font='bold 21px Georgia'; ctx.textAlign='left';
  ctx.fillText(S.dialog.name,W/2-388,H-156);
  ctx.fillStyle='#fff8e6'; ctx.font='20px Georgia';
  ctx.fillText(S.dialog.lines[S.dialog.i],W/2-388,H-118);
  ctx.fillStyle='#bde0fe'; ctx.font='15px Georgia';
  ctx.fillText('E ▸ continue',W/2+300,H-82);
}
function drawBanner(W,text){
  ctx.font='bold 24px Georgia'; const w=ctx.measureText(text).width+52;
  panel(W/2-w/2,58,w,50); ctx.fillStyle='#ffe9b0'; ctx.textAlign='center';
  ctx.fillText(text,W/2,91);
}
function drawTitle(W,H){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(16,24,48,.62)'); g.addColorStop(1,'rgba(16,24,48,.30)');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';
  ctx.fillStyle='#ffd166'; ctx.font='bold 76px Georgia';
  ctx.fillText('EMBER VALE',W/2,H*0.30);
  ctx.fillStyle='#fff3d6'; ctx.font='italic 30px Georgia';
  ctx.fillText('— The Lantern Road —',W/2,H*0.30+48);
  ctx.font='20px Georgia'; ctx.fillStyle='#e9f5db';
  ctx.fillText('Cross a living vale on foot or horseback. Gather ember shards,',W/2,H*0.30+104);
  ctx.fillText('light the three beacons, and face the Thorn Warden at dawn.',W/2,H*0.30+134);
  const pulse=0.72+Math.sin(S.t*3.4)*0.28;
  ctx.globalAlpha=pulse; ctx.fillStyle='#ffe9b0'; ctx.font='bold 26px Georgia';
  ctx.fillText('▶  Press ENTER or tap to begin the journey',W/2,H*0.30+204);
  ctx.globalAlpha=1; ctx.font='16px Georgia'; ctx.fillStyle='#cfe3ff';
  ctx.fillText('WASD move · Shift sprint · Space sword · E talk · F horse · M map · Q potion · C save',W/2,H-42);
}
/* screenshot / test hooks: ?shot=1..4 stages a scene, window.__game drives tests */
(function stage(){
  const q=new URLSearchParams(location.search), shot=q.get('shot');
  loadGame();
  if(!shot)return;
  S.mode='play';
  if(shot==='1'){ P.x=600;P.y=1570;HORSE.x=880;HORSE.y=1560;S.cam={x:700,y:1450};S.dayT=0.34;S.quest=1;S.shards=2;
    S.dialog=null; toast('Quest: gather ember shards 2 / 5'); }
  if(shot==='2'){ P.x=1420;P.y=1180;S.cam={x:1420,y:1180};S.dayT=0.38;S.quest=3;S.beaconsLit=1;
    BEACONS[0].lit=true; S.map=true; }
  if(shot==='3'){ P.x=1750;P.y=1010;S.cam={x:1750,y:940};S.dayT=0.86;S.quest=3;S.beaconsLit=1;
    BEACONS[0].lit=true; P.mounted=true; enemies=enemies.slice(0,2); enemies[0].x=1980;enemies[0].y=1080;enemies[1].x=1520;enemies[1].y=1120; toast('Beacon lit 1 / 3 — ride to the next flame'); }
  if(shot==='4'){ P.x=2820;P.y=1100;S.cam={x:2900,y:1080};S.dayT=0.80;S.quest=4;
    BEACONS.forEach(b=>b.lit=true); S.beaconsLit=3; spawnBoss();
    enemies=enemies.filter(e=>e.boss); enemies[0].x=2980;enemies[0].y=1070;
    P.face=1; P.atkT=0.18; toast('Face the Thorn Warden!'); }
})();
window.__game={S,P,HORSE,keys,update,draw,objective,interact,attack,toggleHorse,saveGame,
  get enemies(){return enemies;}};
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  update(dt); draw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
