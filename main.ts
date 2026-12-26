// Lantern Vale Courier main source (extracted from index.html)

"use strict";
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W,H;function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight}addEventListener('resize',resize);resize();
// ---------- world ----------
const WORLD={w:4200,h:3000};
function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
const landmarks=[
 {name:"Emberwick Village",x:520,y:2350,kind:"village",icon:"🏠"},
 {name:"The Clockmaker's Tower",x:1500,y:1900,kind:"tower",icon:"🕰️"},
 {name:"Aurora Post Office",x:2450,y:2250,kind:"post",icon:"✉️"},
 {name:"Snowbound Bookshop",x:3350,y:1700,kind:"shop",icon:"📚"},
 {name:"Lantern Ice Rink",x:3650,y:620,kind:"rink",icon:"⛸️"},
 {name:"Village Bakery",x:950,y:1050,kind:"bakery",icon:"🥐"},
 {name:"Aurora Observatory",x:2100,y:520,kind:"observatory",icon:"🔭"},
 {name:"Old Ferry Pier",x:420,y:420,kind:"pier",icon:"⛵"}];
const roads=[[520,2350,1500,1900],[1500,1900,2450,2250],[2450,2250,3350,1700],[3350,1700,3650,620],[1500,1900,950,1050],[950,1050,2100,520],[2100,520,3650,620],[950,1050,420,420],[2450,2250,2100,520]];
const trees=[],houses=[],rocks=[],flowers=[];
for(let i=0;i<900;i++){const x=hash(i,1)*WORLD.w,y=hash(i,2)*WORLD.h;if(landmarks.some(l=>Math.hypot(l.x-x,l.y-y)<170))continue;trees.push({x,y,s:.7+hash(i,3)*.8,hue:hash(i,4)})}
for(let i=0;i<260;i++)rocks.push({x:hash(i,5)*WORLD.w,y:hash(i,6)*WORLD.h,s:6+hash(i,7)*16});
for(let i=0;i<700;i++)flowers.push({x:hash(i,8)*WORLD.w,y:hash(i,9)*WORLD.h,c:['#ffd98c','#ff9fb2','#b7c8ff','#ffffff'][i%4]});
landmarks.forEach((l,li)=>{const n=l.kind==='village'?9:4;for(let i=0;i<n;i++){const a=hash(li,i)*6.28,d=70+hash(i,li)*120;houses.push({x:l.x+Math.cos(a)*d,y:l.y+Math.sin(a)*d*.7,w:44+hash(i,li+9)*30,h:34+hash(i,li+3)*22,roof:['#8a4b3a','#5d6fa8','#7a5a8c','#a86a3a'][i%4]})}});
const npcs=landmarks.map((l,i)=>({x:l.x+46,y:l.y+30,home:l,phase:i*1.7,name:['Mabel','Old Tomas','Priya','Fen','Wren','Baker June','Dr. Aurora','Captain Lee'][i],line:['Mind the river road after dark, courier.','My tower clock runs on lantern-light, you know.','Every letter in the Vale passes through my hands.','A book for every traveller who stops.','The rink glows when the aurora does.','Fresh rolls at dawn — come back hungry!','The stars are early tonight. Wonderful.','Ferry leaves when the mist says so.'][i]}));
const quests=[
 {from:0,to:5,item:"a basket of ember-rolls",reward:12},
 {from:5,to:1,item:"a brass clock key",reward:18},
 {from:1,to:6,item:"a star-chart, rolled tight",reward:24},
 {from:6,to:3,item:"a book of winter constellations",reward:30},
 {from:3,to:4,item:"the Festival Lantern itself",reward:60}];
// ---------- state ----------
let P,qi,stage,coins,delivered,marker,showMap,dayT,started,won,toastT;
function reset(){P={x:520,y:2420,vx:0,vy:0,face:1,cart:false,walk:0};qi=0;stage='pickup';coins=0;delivered=0;marker=null;showMap=false;dayT=.32;started=performance.now();won=false;updateQuest()}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.opacity=1;toastT=performance.now()}
function updateQuest(){const q=quests[qi];const qt=document.getElementById('qtext'),qs=document.getElementById('qsub');
 if(won){qt.innerHTML="✨ The Festival Lantern is lit!";qs.textContent="The whole Vale glows. Press R to ride again.";return}
 if(stage==='pickup'){qt.innerHTML=`📦 Collect <b>${q.item}</b>`;qs.textContent=`From ${npcs[q.from].name} at ${landmarks[q.from].name}. Follow the golden route.`}
 else{qt.innerHTML=`🏮 Deliver <b>${q.item}</b>`;qs.textContent=`To ${npcs[q.to].name} at ${landmarks[q.to].name} — reward ${q.reward} coins.`}}
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
 if(e.key.toLowerCase()==='m')showMap=!showMap;
 if(e.key.toLowerCase()==='r')reset();
 if(e.key.toLowerCase()==='c'&&!won){P.cart=!P.cart;toast(P.cart?"🛒 Cart hitched — fast on roads, slow in the wilds.":"🚶 On foot again.")}
 if(e.key.toLowerCase()==='e')interact();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('click',e=>{const cam=camera();marker={x:e.clientX+cam.x,y:e.clientY+cam.y};toast("📍 Route marker set.")});
function camera(){return{x:Math.max(0,Math.min(WORLD.w-W,P.x-W/2)),y:Math.max(0,Math.min(WORLD.h-H,P.y-H/2))}}
function distToRoad(x,y){let best=1e9;for(const[x1,y1,x2,y2]of roads){const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));best=Math.min(best,Math.hypot(x-(x1+dx*t),y-(y1+dy*t)))}return best}
function riverX(y){return 1750+Math.sin(y/420)*260}
function target(){const q=quests[qi];return landmarks[stage==='pickup'?q.from:q.to]}
function interact(){if(won)return;const q=quests[qi];
 for(const n of npcs)if(Math.hypot(n.x-P.x,n.y-P.y)<70){
   if(stage==='pickup'&&n===npcs[q.from]){stage='deliver';toast(`📦 ${n.name} hands you ${q.item}.`);updateQuest();return}
   if(stage==='deliver'&&n===npcs[q.to]){coins+=q.reward;delivered++;qi++;stage='pickup';
     if(qi>=quests.length){won=true;toast("🎆 The Festival Lantern flares to life over the Vale!")}else toast(`✅ Delivered! +${q.reward} coins. ${npcs[q.to].name} beams.`);
     updateQuest();return}
   toast(`💬 ${n.name}: “${n.line}”`);return}
 toast("No one close enough to talk to — walk up to a villager and press E.")}
// ---------- update ----------
let last=performance.now();
function step(now){const dt=Math.min(.05,(now-last)/1000);last=now;dayT=(dayT+dt/240)%1;
 let dx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0);
 let dy=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0);
 const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;
 const onRoad=distToRoad(P.x,P.y)<46, inRiver=Math.abs(P.x-riverX(P.y))<55;
 let speed=P.cart?(onRoad?430:150):(keys['shift']?300:185);if(inRiver&&!P.cart)speed*=.45;if(inRiver&&P.cart)speed*=.25;
 P.x=Math.max(30,Math.min(WORLD.w-30,P.x+dx*speed*dt));P.y=Math.max(30,Math.min(WORLD.h-30,P.y+dy*speed*dt));
 if(dx)P.face=dx>0?1:-1;if(dx||dy)P.walk+=dt*(P.cart?4:10);
 npcs.forEach(n=>{n.x=n.home.x+46+Math.sin(now/2400+n.phase)*26;n.y=n.home.y+30+Math.cos(now/3100+n.phase)*14});
 if(performance.now()-toastT>4200)document.getElementById('toast').style.opacity=0;
 const t=target(),d=Math.round(Math.hypot(t.x-P.x,t.y-P.y)/10);
 document.getElementById('stats').innerHTML=`🪙 <b>${coins}</b> coins<br>📦 Deliveries <b>${delivered}/${quests.length}</b><br>${P.cart?'🛒 Cart':'🚶 On foot'}${onRoad?' · on road':''}<br>🎯 ${won?'—':d+' m to '+t.name}`;
 draw(now);requestAnimationFrame(step)}
// ---------- draw ----------
function draw(now){const cam=camera();const night=Math.max(0,Math.sin((dayT-.25)*Math.PI*2))*.55+.12;
 // terrain
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#7fae5a');g.addColorStop(1,'#4d7c46');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let gx=Math.floor(cam.x/140)*140;gx<cam.x+W+140;gx+=140)for(let gy=Math.floor(cam.y/140)*140;gy<cam.y+H+140;gy+=140){
   ctx.fillStyle=`rgba(${40+hash(gx,gy)*50|0},${90+hash(gy,gx)*60|0},50,.35)`;ctx.fillRect(gx-cam.x,gy-cam.y,140,140)}
 // snow north
 ctx.fillStyle='rgba(240,246,255,.85)';ctx.fillRect(0,-cam.y,W,Math.max(0,430-cam.y));
 // river
 ctx.strokeStyle='#4f9fd8';ctx.lineWidth=104;ctx.lineCap='round';ctx.beginPath();
 for(let y=-60;y<=WORLD.h+60;y+=60){const x=riverX(y)-cam.x,yy=y-cam.y;y===-60?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=8;ctx.setLineDash([26,34]);ctx.lineDashOffset=-now/28;ctx.stroke();ctx.setLineDash([]);
 // roads
 ctx.strokeStyle='#c9a86a';ctx.lineWidth=42;roads.forEach(([x1,y1,x2,y2])=>{ctx.beginPath();ctx.moveTo(x1-cam.x,y1-cam.y);ctx.quadraticCurveTo((x1+x2)/2-cam.x+60,(y1+y2)/2-cam.y-40,x2-cam.x,y2-cam.y);ctx.stroke()});
 ctx.strokeStyle='rgba(120,90,50,.5)';ctx.lineWidth=3;ctx.setLineDash([14,20]);roads.forEach(([x1,y1,x2,y2])=>{ctx.beginPath();ctx.moveTo(x1-cam.x,y1-cam.y);ctx.quadraticCurveTo((x1+x2)/2-cam.x+60,(y1+y2)/2-cam.y-40,x2-cam.x,y2-cam.y);ctx.stroke()});ctx.setLineDash([]);
 // route to target
 if(!won){const t=target();ctx.strokeStyle='rgba(255,205,90,.9)';ctx.lineWidth=4;ctx.setLineDash([4,14]);ctx.lineDashOffset=-now/22;
  ctx.beginPath();ctx.moveTo(P.x-cam.x,P.y-cam.y);ctx.lineTo(t.x-cam.x,t.y-cam.y);ctx.stroke();ctx.setLineDash([]);
  const bob=Math.sin(now/300)*7;ctx.font='34px serif';ctx.textAlign='center';ctx.fillText(stage==='pickup'?'📦':'🏮',t.x-cam.x,t.y-cam.y-86+bob)}
 if(marker){ctx.font='30px serif';ctx.textAlign='center';ctx.fillText('📍',marker.x-cam.x,marker.y-cam.y)}
 flowers.forEach(f=>{if(f.x<cam.x-20||f.x>cam.x+W+20||f.y<cam.y-20||f.y>cam.y+H+20)return;ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(f.x-cam.x,f.y-cam.y,3,0,7);ctx.fill()});
 rocks.forEach(r=>{if(r.x<cam.x-40||r.x>cam.x+W+40||r.y<cam.y-40||r.y>cam.y+H+40)return;ctx.fillStyle='#8d929e';ctx.beginPath();ctx.ellipse(r.x-cam.x,r.y-cam.y,r.s,r.s*.65,0,0,7);ctx.fill()});
 // houses + landmarks
 houses.forEach(h=>{const x=h.x-cam.x,y=h.y-cam.y;if(x<-90||x>W+90||y<-90||y>H+90)return;
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x-h.w/2+4,y+4,h.w,h.h);
  ctx.fillStyle='#f3e2c2';ctx.fillRect(x-h.w/2,y-h.h/2,h.w,h.h);
  ctx.fillStyle=h.roof;ctx.beginPath();ctx.moveTo(x-h.w/2-6,y-h.h/2);ctx.lineTo(x,y-h.h/2-24);ctx.lineTo(x+h.w/2+6,y-h.h/2);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffca6a';ctx.fillRect(x-5,y-2,10,14)});
 landmarks.forEach(l=>{const x=l.x-cam.x,y=l.y-cam.y;if(x<-160||x>W+160||y<-160||y>H+160)return;
  ctx.font='44px serif';ctx.textAlign='center';ctx.fillText(l.icon,x,y-34);
  ctx.font='bold 16px Georgia';ctx.fillStyle='rgba(10,14,36,.72)';const w=ctx.measureText(l.name).width+18;
  ctx.beginPath();ctx.roundRect(x-w/2,y+8,w,24,12);ctx.fill();ctx.fillStyle='#ffe9bb';ctx.fillText(l.name,x,y+25)});
 trees.forEach(t=>{const x=t.x-cam.x,y=t.y-cam.y;if(x<-60||x>W+60||y<-80||y>H+60)return;
  ctx.fillStyle='#6b4a2f';ctx.fillRect(x-3,y,6,16*t.s);
  ctx.fillStyle=t.hue>.82?'#d98a4a':t.hue>.6?'#3e7d4e':'#2f6b45';
  [[0,-26,24],[-15,-12,17],[15,-12,17]].forEach(([ox,oy,r])=>{ctx.beginPath();ctx.arc(x+ox*t.s,y+oy*t.s,r*t.s,0,7);ctx.fill()});
  if(t.y<430){ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(x,y-38*t.s,12*t.s,0,7);ctx.fill()}});
 // npcs
 npcs.forEach(n=>{const x=n.x-cam.x,y=n.y-cam.y;if(x<-60||x>W+60||y<-60||y>H+60)return;
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x,y+16,13,5,0,0,7);ctx.fill();
  ctx.fillStyle='#7a5aa0';ctx.beginPath();ctx.roundRect(x-10,y-8,20,26,8);ctx.fill();
  ctx.fillStyle='#f2c79b';ctx.beginPath();ctx.arc(x,y-16,9,0,7);ctx.fill();
  ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(n.name,x,y-32)});
 // player
 const px=P.x-cam.x,py=P.y-cam.y,bob=Math.abs(Math.sin(P.walk))*4;
 const glow=ctx.createRadialGradient(px,py,6,px,py,120);glow.addColorStop(0,'rgba(255,205,100,.55)');glow.addColorStop(1,'rgba(255,205,100,0)');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(px,py,120,0,7);ctx.fill();
 if(P.cart){ctx.fillStyle='#8a5a33';ctx.beginPath();ctx.roundRect(px-30*P.face-16,py-6,34,20,5);ctx.fill();
  ctx.fillStyle='#3a2c1c';[px-30*P.face-8,px-30*P.face+10].forEach(wx=>{ctx.beginPath();ctx.arc(wx,py+16,8,0,7);ctx.fill()});
  ctx.font='18px serif';ctx.textAlign='center';ctx.fillText('🏮',px-30*P.face+1,py-10)}
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(px,py+18,14,5,0,0,7);ctx.fill();
 ctx.fillStyle='#c94f4f';ctx.beginPath();ctx.roundRect(px-11,py-10-bob,22,28,9);ctx.fill();
 ctx.fillStyle='#f2c79b';ctx.beginPath();ctx.arc(px,py-19-bob,10,0,7);ctx.fill();
 ctx.fillStyle='#274156';ctx.beginPath();ctx.arc(px,py-24-bob,11,Math.PI,0);ctx.fill();ctx.fillRect(px-13,py-25-bob,26,4);
 ctx.font='20px serif';ctx.textAlign='center';ctx.fillText('🏮',px+18*P.face,py-2-bob);
 // night + aurora
 ctx.fillStyle=`rgba(8,12,40,${night})`;ctx.fillRect(0,0,W,H);
 if(night>.32){for(let i=0;i<3;i++){ctx.strokeStyle=`rgba(${90+i*40},255,${190-i*30},${.16-i*.04})`;ctx.lineWidth=26-i*6;ctx.beginPath();
   for(let x=0;x<=W;x+=40){const y=70+i*36+Math.sin(x/260+now/1600+i)*34;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}}
 // fireflies
 ctx.fillStyle='rgba(255,230,150,.9)';for(let i=0;i<40;i++){const fx=(hash(i,21)*W+Math.sin(now/900+i)*30+W)%W,fy=(hash(i,22)*H+Math.cos(now/1100+i)*24+H)%H;
  if(Math.sin(now/400+i*2)>0){ctx.beginPath();ctx.arc(fx,fy,2,0,7);ctx.fill()}}
 if(won){ctx.fillStyle='rgba(10,14,40,.55)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';
  ctx.font='64px Georgia';ctx.fillStyle='#ffd98c';ctx.fillText('🎆 Festival of Lanterns 🎆',W/2,H/2-30);
  ctx.font='24px Georgia';ctx.fillStyle='#fff8e7';
  ctx.fillText(`5 deliveries · ${coins} coins · ${Math.round((performance.now()-started)/1000)} seconds`,W/2,H/2+22);
  ctx.fillText('Press R to ride the Vale again',W/2,H/2+62)}
 drawMinimap(now)}
function drawMinimap(now){const mw=showMap?Math.min(W*.72,760):210,mh=mw*WORLD.h/WORLD.w;
 const x0=W-mw-16,y0=H-mh-16,sx=mw/WORLD.w,sy=mh/WORLD.h;
 ctx.fillStyle='rgba(14,20,44,.86)';ctx.beginPath();ctx.roundRect(x0-8,y0-8,mw+16,mh+16,14);ctx.fill();
 ctx.strokeStyle='rgba(255,214,140,.6)';ctx.stroke();
 ctx.fillStyle='#33543a';ctx.fillRect(x0,y0,mw,mh);
 ctx.strokeStyle='#4f9fd8';ctx.lineWidth=5;ctx.beginPath();
 for(let y=0;y<=WORLD.h;y+=120){const x=x0+riverX(y)*sx,yy=y0+y*sy;y===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy)}ctx.stroke();
 ctx.strokeStyle='#c9a86a';ctx.lineWidth=2;roads.forEach(([a,b,c,d])=>{ctx.beginPath();ctx.moveTo(x0+a*sx,y0+b*sy);ctx.lineTo(x0+c*sx,y0+d*sy);ctx.stroke()});
 landmarks.forEach(l=>{ctx.font=(showMap?20:12)+'px serif';ctx.textAlign='center';ctx.fillText(l.icon,x0+l.x*sx,y0+l.y*sy+4);
  if(showMap){ctx.font='13px Georgia';ctx.fillStyle='#ffe9bb';ctx.fillText(l.name,x0+l.x*sx,y0+l.y*sy+22)}});
 if(!won){const t=target();ctx.fillStyle='#ffd23e';ctx.beginPath();ctx.arc(x0+t.x*sx,y0+t.y*sy,5+Math.sin(now/220)*2,0,7);ctx.fill()}
 ctx.fillStyle='#ff5a5a';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x0+P.x*sx,y0+P.y*sy,5,0,7);ctx.fill();ctx.stroke();
 ctx.font='bold 12px Georgia';ctx.fillStyle='#ffd98c';ctx.textAlign='left';ctx.fillText(showMap?'🗺️ Lantern Vale — M to close':'🗺️ M',x0+4,y0+15)}
reset();toast("🏮 Welcome to Lantern Vale. Collect your first parcel in Emberwick — press E to talk.");
requestAnimationFrame(step);
