// Three.js scene, lighting, room geometry and 3D model builders.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- three setup ----------
const canvas=document.getElementById("scene");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const DAYSKY=new THREE.Color(0x9fc4c9), DUSK=new THREE.Color(0x2b2f4a);
scene.background=DAYSKY.clone();
scene.fog=new THREE.Fog(scene.background,30,60);
const camera=new THREE.PerspectiveCamera(38,1,0.1,200);
const cam={theta:0.55,phi:0.9,r:23,target:new THREE.Vector3(0.6,0,0.2)};
function placeCam(){const s=Math.sin(cam.phi);camera.position.set(cam.target.x+cam.r*s*Math.sin(cam.theta),cam.target.y+cam.r*Math.cos(cam.phi),cam.target.z+cam.r*s*Math.cos(cam.theta));camera.lookAt(cam.target);}
const hemi=new THREE.HemisphereLight(0xfff4e0,0x3a4a40,0.75); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe2b8,1.1); sun.position.set(-8,14,9); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:40}); sun.shadow.bias=-0.0005;
scene.add(sun);

const matCache={};
function mat(c,o){const k=c+JSON.stringify(o||{});return matCache[k]||(matCache[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75,metalness:0},o||{})));}
function mesh(geo,m,x,y,z){const me=new THREE.Mesh(geo,m);me.position.set(x||0,y||0,z||0);me.castShadow=true;me.receiveShadow=true;return me;}
function cw(x,z){return new THREE.Vector3(x-W/2+0.5,0,z-D/2+0.5);}
function cellOf(p){return {x:Math.round(p.x+W/2-0.5),z:Math.round(p.z+D/2-0.5)};}

function tileTex(a,b,n){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");const s=128/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i+j)%2?a:b;g.fillRect(i*s,j*s,s,s);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
// ground & floors
const street=mesh(new THREE.PlaneGeometry(80,80),mat(0x6f8a6a));street.rotation.x=-Math.PI/2;street.position.y=-0.02;street.castShadow=false;scene.add(street);
const walk=mesh(new THREE.PlaneGeometry(30,3.6),mat(0xb9b2a5));walk.rotation.x=-Math.PI/2;walk.position.set(0,-0.01,7.3);walk.castShadow=false;scene.add(walk);
const t1=tileTex("#c9a27a","#a97f57",2);t1.repeat.set(6,4);
const dine=mesh(new THREE.PlaneGeometry(12,8),mat(0xffffff,{map:t1,roughness:.6}));dine.rotation.x=-Math.PI/2;dine.position.set(0,0,1.5);dine.castShadow=false;scene.add(dine);
const t2=tileTex("#d7dcd8","#b9c0bc",2);t2.repeat.set(12,3);
const kfloor=mesh(new THREE.PlaneGeometry(12,3),mat(0xffffff,{map:t2,roughness:.5}));kfloor.rotation.x=-Math.PI/2;kfloor.position.set(0,0.001,-4);kfloor.castShadow=false;scene.add(kfloor);
// walls
const wallM=mat(0x2f5d57), trimM=mat(0x4a3324,{roughness:.6});
function wall(w,h,d,x,z){const m=mesh(new THREE.BoxGeometry(w,h,d),wallM,x,h/2,z);scene.add(m);return m;}
wall(12.3,2.6,0.15,0,-5.55); wall(0.15,2.6,11.1,-6.08,0);
wall(0.15,0.55,11.1,6.08,0);
wall(6.1,0.55,0.15,-3.0,5.55); wall(5.1,0.55,0.15,3.55,5.55);
[0,1].forEach(x=>scene.add(mesh(new THREE.BoxGeometry(0.14,2.3,0.2),trimM,x,1.15,5.55)));
scene.add(mesh(new THREE.BoxGeometry(1.3,0.18,0.24),trimM,0.5,2.35,5.55));
const awning=mesh(new THREE.BoxGeometry(1.8,0.06,0.9),mat(0xD98B4A),0.5,2.45,5.95);awning.rotation.x=0.25;scene.add(awning);
// kitchen counter + pass
scene.add(mesh(new THREE.BoxGeometry(12,0.95,0.7),mat(0x8e9a95,{metalness:.5,roughness:.35}),0,0.475,-3));
scene.add(mesh(new THREE.BoxGeometry(12,0.05,0.75),mat(0x3b2a20),0,0.97,-3));
const lamp=mesh(new THREE.BoxGeometry(1.2,0.08,0.3),mat(0xff9a4a,{emissive:0xff6a1a,emissiveIntensity:.8}),0.5,1.8,-3);scene.add(lamp);
const stoveMats=[];
STOVES.forEach(x=>{const p=cw(x,0);scene.add(mesh(new THREE.BoxGeometry(1.3,0.9,0.8),mat(0x545b5e,{metalness:.6,roughness:.4}),p.x,0.45,p.z-0.05));
  const m=new THREE.MeshStandardMaterial({color:0x222222,emissive:0xff4a10,emissiveIntensity:0});stoveMats.push(m);
  [-0.3,0.3].forEach(o=>scene.add(mesh(new THREE.CylinderGeometry(0.16,0.16,0.03,16),m,p.x+o,0.92,p.z-0.05)));
  scene.add(mesh(new THREE.BoxGeometry(1.3,0.5,0.4),mat(0x7a8285,{metalness:.6}),p.x,2.1,p.z-0.25));});

// ghost
const ghost=new THREE.Mesh(new THREE.BoxGeometry(0.96,0.04,0.96),new THREE.MeshBasicMaterial({color:0x7fcb8a,transparent:true,opacity:.55}));ghost.visible=false;scene.add(ghost);

// ---------- builders ----------
function makeTable(x,z){const g=new THREE.Group();const p=cw(x,z);g.position.copy(p);
  g.add(mesh(new THREE.CylinderGeometry(0.4,0.4,0.05,24),mat(0xf3efe6),0,0.74,0));
  g.add(mesh(new THREE.CylinderGeometry(0.06,0.09,0.72,10),mat(0x3b2a20),0,0.36,0));
  g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,0.12,8),mat(0xD98B4A,{metalness:.7,roughness:.3}),0,0.82,0));
  [-1,1].forEach(s=>{const c=new THREE.Group();c.position.set(s*0.46,0,0);
    c.add(mesh(new THREE.BoxGeometry(0.34,0.06,0.34),mat(0x8a4e2a),0,0.42,0));
    c.add(mesh(new THREE.BoxGeometry(0.05,0.42,0.34),mat(0x8a4e2a),s*0.17,0.63,0));
    [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]].forEach(([a,b])=>c.add(mesh(new THREE.BoxGeometry(0.04,0.42,0.04),mat(0x5a321b),a,0.21,b)));
    g.add(c);});
  scene.add(g);return g;}
function makePlant(x,z){const g=new THREE.Group();g.position.copy(cw(x,z));
  g.add(mesh(new THREE.CylinderGeometry(0.22,0.17,0.4,14),mat(0xb5652b),0,0.2,0));
  [[0,0.75,0,.32],[.15,0.62,.1,.22],[-.14,0.6,-.08,.24],[0.02,1.0,0.02,.2]].forEach(([a,b,c,r])=>g.add(mesh(new THREE.IcosahedronGeometry(r,1),mat(0x3f7d3c,{flatShading:true}),a,b,c)));
  scene.add(g);return g;}
const lanternMats=[];
function makeLantern(x,z){const g=new THREE.Group();g.position.copy(cw(x,z));
  g.add(mesh(new THREE.CylinderGeometry(0.2,0.24,0.06,16),mat(0x2a2a2a),0,0.03,0));
  g.add(mesh(new THREE.CylinderGeometry(0.03,0.03,1.4,8),mat(0x2a2a2a,{metalness:.6}),0,0.73,0));
  const m=new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffa040,emissiveIntensity:.5});lanternMats.push(m);
  const b=mesh(new THREE.SphereGeometry(0.17,16,12),m,0,1.5,0);b.castShadow=false;g.add(b);
  g.add(mesh(new THREE.ConeGeometry(0.2,0.12,12),mat(0x2a2a2a),0,1.68,0));
  scene.add(g);return g;}

const SKIN=[0xf1c9a5,0xd9a27a,0xb07a52,0x8a5a3a,0x6a4128], HAIR=[0x2b1d14,0x5a3a20,0xc99a4a,0x1a1a1a,0x8a3a1a,0x9a9a9a];
const SHIRT=[0x4b7bb5,0xc24a4a,0x5a9a5a,0xd9b24a,0x8a5ab5,0x4ab5a5,0xe07a3a,0x6a6a8a];
const pick=a=>a[(Math.random()*a.length)|0];
function makePerson(o){const g=new THREE.Group(), inner=new THREE.Group();g.add(inner);
  const legs=mesh(new THREE.BoxGeometry(0.26,0.42,0.16),mat(o.pants),0,0.21,0);inner.add(legs);
  inner.add(mesh(new THREE.CylinderGeometry(0.15,0.18,0.5,12),mat(o.shirt),0,0.67,0));
  inner.add(mesh(new THREE.SphereGeometry(0.14,16,12),mat(o.skin),0,1.06,0));
  inner.add(mesh(new THREE.SphereGeometry(0.147,16,8,0,Math.PI*2,0,Math.PI/2),mat(o.hair),0,1.08,-0.01));
  if(o.apron) inner.add(mesh(new THREE.BoxGeometry(0.28,0.36,0.03),mat(o.apron),0,0.55,0.17));
  if(o.hat){inner.add(mesh(new THREE.CylinderGeometry(0.12,0.11,0.2,14),mat(0xffffff),0,1.27,0));inner.add(mesh(new THREE.SphereGeometry(0.15,14,10),mat(0xffffff),0,1.4,0));}
  const bub=new THREE.Mesh(new THREE.SphereGeometry(0.07,12,8),new THREE.MeshBasicMaterial({color:0x7fcb8a}));bub.position.y=1.42;bub.visible=false;inner.add(bub);
  scene.add(g);return {g,inner,legs,bub};}
function makePlate(dish){const g=new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.13,0.1,0.025,18),mat(0xffffff,{roughness:.3})));
  const f=mesh(new THREE.SphereGeometry(0.075,12,8,0,Math.PI*2,0,Math.PI/2),mat(dish.color,{roughness:.5}),0,0.012,0);f.scale.y=0.7;g.add(f);
  scene.add(g);return g;}
