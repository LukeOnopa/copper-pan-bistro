// Camera and pointer input, then game start-up and the frame loop.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- pointer / camera ----------
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
function cellAt(e){const r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);if(!ray.ray.intersectPlane(ground,hit))return null;return cellOf(hit);}
const ptrs=new Map();let drag=null,pinch=0;
canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,moved:false};else{drag=null;const [a,b]=[...ptrs.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);}});
canvas.addEventListener("pointermove",e=>{const prev=ptrs.get(e.pointerId);
  if(prev){if(ptrs.size===2){prev.x=e.clientX;prev.y=e.clientY;const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch){cam.r=Math.max(8,Math.min(30,cam.r*pinch/d));placeCam();}pinch=d;return;}
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y;if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;
    if(drag&&drag.moved){cam.theta-=dx*0.008;cam.phi=Math.max(0.35,Math.min(1.3,cam.phi-dy*0.006));placeCam();}prev.x=e.clientX;prev.y=e.clientY;}
  if(G.tool!=="look"&&e.pointerType==="mouse"){const c=cellAt(e);if(c&&c.x>=0&&c.x<W&&c.z>=0&&c.z<D){ghost.visible=true;ghost.position.copy(cw(c.x,c.z));ghost.position.y=0.03;
      const ok=G.tool==="remove"?!!occ[c.z*W+c.x]:!canPlace(c.x,c.z,G.tool);ghost.material.color.setHex(ok?0x7fcb8a:0xe5735f);}else ghost.visible=false;}});
function endPtr(e){const wasClick=drag&&!drag.moved&&ptrs.size===1;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;
  if(wasClick&&G.tool!=="look"){const c=cellAt(e);if(c){if(G.tool==="remove")sell(c.x,c.z);else place(G.tool,c.x,c.z);}}if(!ptrs.size)drag=null;}
canvas.addEventListener("pointerup",endPtr);canvas.addEventListener("pointercancel",e=>{ptrs.delete(e.pointerId);drag=null;});
canvas.addEventListener("wheel",e=>{e.preventDefault();cam.r=Math.max(8,Math.min(30,cam.r*(1+Math.sign(e.deltaY)*0.08)));placeCam();},{passive:false});
canvas.addEventListener("pointerleave",()=>ghost.visible=false);

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;if(w<700){cam.r=Math.max(cam.r,24);}camera.updateProjectionMatrix();placeCam();}
addEventListener("resize",resize);

// ---------- start ----------
buildDishes();
const resumed=loadGame();
if(!resumed){place("table",3,6,true);place("table",9,6,true);place("table",6,8,true);
  place("plant",0,4,true);place("lantern",11,4,true);
  hireWaiter();hireChef({tier:"line",name:"Rosa Okafor",wage:80,recipes:[]},true);rollCandidates();rollMarkets();}
checkUnlocks(true);resize();
if(resumed==="ledger")startNextDay();else{updateUI(true);openMarket();}
if(resumed)toast(`Welcome back. Day ${G.day} is ready for ordering`,"good");
setInterval(saveGame,5000);
let last=performance.now(),simT=0;
function frame(now){const real=Math.min(0.05,(now-last)/1000);last=now;
  const dt=real*G.speed;if(dt>0){const steps=Math.ceil(dt/0.05);for(let i=0;i<steps;i++){simT+=dt/steps;tick(dt/steps,simT);}}
  updateUI();renderer.render(scene,camera);requestAnimationFrame(frame);}
requestAnimationFrame(frame);
// Test hook used by tests/*.js: read state and fast-forward the simulation without rendering.
window.__G={G,customers,waiters,chefs,tables,decor,DISHES,stock,setSpeed,spawn,CRITIC,saveGame,get order(){return order;},get pending(){return pending;},
  advance(sec){const n=Math.ceil(sec/0.05);for(let i=0;i<n;i++){simT+=0.05;tick(0.05,simT);}updateUI(true);}};
