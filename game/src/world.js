'use strict';
/* Ember Vale world data: one hand-authored valley, seeded scatter. */
const WORLD = { w: 3400, h: 2500 };
let _seed = 20261224;
function rnd(){ _seed = (_seed * 1103515245 + 12345) & 0x7fffffff; return _seed / 0x7fffffff; }
function rr(a,b){ return a + rnd()*(b-a); }

/* Landmarks: name, position, kind — shown on the map and as signposts. */
const LANDMARKS = [
  {name:'Emberwick Village', x:620,  y:1500, kind:'village'},
  {name:'Old Mill Bridge',   x:1420, y:1180, kind:'bridge'},
  {name:'Pinewatch Tower',   x:980,  y:520,  kind:'tower'},
  {name:'Sunken Chapel',     x:2050, y:1760, kind:'chapel'},
  {name:'Frostmere Lake',    x:2380, y:640,  kind:'lake'},
  {name:'Thorn Shrine',      x:2960, y:1080, kind:'shrine'},
  {name:'Gullwing Port',     x:560,  y:360,  kind:'port'},
  {name:'The Three Beacons', x:1750, y:900,  kind:'beacon'},
];
/* Roads are polylines the traveller can follow across the whole vale. */
const ROADS = [
  [[620,1500],[980,1330],[1420,1180],[1750,900],[2050,1010],[2500,1040],[2960,1080]],
  [[620,1500],[700,1050],[760,700],[560,360]],
  [[980,1330],[980,900],[980,520]],
  [[1750,900],[2050,640],[2380,640]],
  [[1420,1180],[1700,1500],[2050,1760]],
  [[2050,1760],[2500,1600],[2960,1080]],
];
const HOUSES = [];
(function village(){
  const spots=[[500,1400],[720,1390],[470,1580],[760,1600],[600,1660],[820,1480],[430,1480]];
  for(const [x,y] of spots) HOUSES.push({x,y,w:rr(96,128),h:rr(78,96),roof:['#8a4b32','#6e4a5e','#31556b','#7a5a2e'][Math.floor(rnd()*4)]});
  HOUSES.push({x:2050,y:1760,w:150,h:118,roof:'#4a4a63',chapel:true});
  HOUSES.push({x:560,y:360,w:140,h:100,roof:'#31556b',port:true});
  HOUSES.push({x:980,y:520,w:86,h:150,roof:'#5e3a2e',tower:true});
})();
const TREES=[], ROCKS=[], FLOWERS=[], GRASS=[];
(function scatter(){
  for(let i=0;i<520;i++){
    const x=rr(60,WORLD.w-60), y=rr(60,WORLD.h-60);
    if(Math.hypot(x-620,y-1500)<300) continue;              // keep the village clear
    if(Math.hypot(x-2380,y-640)<330) continue;              // lake
    TREES.push({x,y,r:rr(20,38),pine:rnd()<0.55,hue:rr(-14,18)});
  }
  for(let i=0;i<150;i++) ROCKS.push({x:rr(60,WORLD.w-60),y:rr(60,WORLD.h-60),r:rr(12,30)});
  for(let i=0;i<700;i++) FLOWERS.push({x:rr(30,WORLD.w-30),y:rr(30,WORLD.h-30),c:['#ffd166','#ef476f','#f8f4e3','#c77dff'][Math.floor(rnd()*4)]});
  for(let i=0;i<900;i++) GRASS.push({x:rr(20,WORLD.w-20),y:rr(20,WORLD.h-20),a:rr(0,6.28)});
})();
const SHARDS = [[900,1180],[1240,760],[1620,1320],[2180,820],[2620,1420],[700,620],[2860,700]]
  .map(([x,y],i)=>({x,y,id:i,taken:false}));
const BEACONS = [[1750,900],[2380,430],[2960,820]].map(([x,y],i)=>({x,y,id:i,lit:false}));
const NPCS = [
  {name:'Mira the Lantern-Keeper', x:660,y:1460, c:'#e76f51', home:[660,1460],
   lines:['The vale went dark when the Thorn Warden woke.','Bring me five ember shards and I will mend your lantern.','Follow the road east — the map (M) shows your route.']},
  {name:'Old Tam, Ferryman', x:560,y:430, c:'#2a9d8f', home:[560,430],
   lines:['Gullwing Port, best fish this side of Frostmere.','Wolves den by the Sunken Chapel. Mind your heels.','A horse waits by the stable. Press F to ride.']},
  {name:'Pip the Map-Maker', x:1010,y:580, c:'#e9c46a', home:[1010,580],
   lines:['I charted every landmark from Pinewatch Tower.','Three beacons, three flames. Light them all.','The shrine east is where the thorns grow thickest.']},
  {name:'Sister Wren', x:2000,y:1680, c:'#9d8cff', home:[2000,1680],
   lines:['The chapel bell still rings under the water.','Potions mend you — press Q when the wolves bite.','Courage, traveller. The road remembers you.']},
];
const QUESTS = [
  {title:'The Darkening Vale', text:'Speak with Mira in Emberwick Village'},
  {title:'Ember Shards',       text:'Gather ember shards for Mira'},
  {title:'Thorn Wolves',       text:'Drive off the thorn wolves'},
  {title:'Three Beacons',      text:'Light the three beacons'},
  {title:'The Thorn Warden',   text:'Face the Thorn Warden at the shrine'},
  {title:'Dawn Over Ember Vale', text:'The vale is lit again — roam free'},
];
