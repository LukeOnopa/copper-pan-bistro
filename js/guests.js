// Guest types, thought bubbles and daily random events.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- guest types ----------
// price/quality/amb scale how much each factor moves satisfaction; pat scales patience; tip scales tips.
const GUEST_TYPES=[
 {id:"budget",name:"Budget diners",rep:0,w:3,shirt:0x6a6a8a,price:1.6,quality:0.6,amb:0.7,pat:1,tip:0.7,note:"Watch prices closely and tip little."},
 {id:"couple",name:"Date-night couples",rep:0,w:2,shirt:0xc24a4a,price:1,quality:1,amb:1.7,pat:1.1,tip:1.1,note:"Care most about ambience."},
 {id:"veg",name:"Vegetarians",rep:45,w:1.5,shirt:0x5a9a5a,price:1,quality:1,amb:1,pat:1,tip:1,veg:true,note:"Only order dishes without meat or fish."},
 {id:"family",name:"Families",rep:55,w:2,shirt:0xd9b24a,price:1.2,quality:0.8,amb:0.8,pat:0.75,tip:0.9,sweet:true,note:"Love desserts and get restless quickly."},
 {id:"business",name:"Business lunchers",rep:65,w:1.5,shirt:0x2c3e5a,price:0.4,quality:1,amb:0.8,pat:0.7,tip:1.5,lunch:true,note:"Pay well, hate waiting, and come mostly at lunch."},
 {id:"gourmet",name:"Gourmets",rep:75,w:1,shirt:0x8a5ab5,price:0.5,quality:1.8,amb:1.2,pat:1.2,tip:2,gourmet:true,note:"Want dishes of quality 70+ and tip generously."}];
const CRITIC={id:"critic",name:"Food critic",shirt:0x161616,price:0.8,quality:1.6,amb:1.3,pat:0.9,tip:0,critic:true,gourmet:true};
const MEAT=new Set(["chicken","beef","salmon"]);
const isVeg=d=>!d.ings.some(i=>MEAT.has(i)),isSweet=d=>d.ings.some(i=>INGBY[i].cat==="Sweet");
function unlockedTypes(){return GUEST_TYPES.filter(t=>G.seenTypes.includes(t.id));}
function pickType(){const h=G.clock/60,ts=unlockedTypes(),w=ts.map(t=>t.w*(t.lunch?(h>=12&&h<15?2.5:0.4):1));
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<ts.length;i++)if((r-=w[i])<=0)return ts[i];return ts[0];}
function checkUnlocks(quiet){GUEST_TYPES.forEach(t=>{if(G.rep>=t.rep&&!G.seenTypes.includes(t.id)){G.seenTypes.push(t.id);if(!quiet)toast(`New guests: ${t.name} have started visiting. They ${t.note.charAt(0).toLowerCase()+t.note.slice(1)}`,"good");}});}
function dishWeight(d,t){let w=Math.exp(-3*(t?t.price:1)*(d.price/d.base-1));if(t&&t.gourmet)w*=Math.exp((d.quality-70)/12);if(t&&t.sweet&&isSweet(d))w*=2;return w;}

// ---------- thought bubbles ----------
function bubbleTexture(text,kind){const cv=document.createElement("canvas");cv.width=512;cv.height=104;const g=cv.getContext("2d"),font="700 30px 'DM Sans', system-ui, sans-serif";
  g.font=font;const w=Math.min(496,g.measureText(text).width+40),x=(512-w)/2;
  g.fillStyle=kind==="bad"?"#fbe1da":kind==="good"?"#e2f3df":"#fbf8f1";g.strokeStyle="rgba(42,32,24,.55)";g.lineWidth=3;
  g.beginPath();g.moveTo(x+18,6);g.arcTo(x+w,6,x+w,76,18);g.arcTo(x+w,76,x,76,18);g.lineTo(276,76);g.lineTo(256,98);g.lineTo(240,76);g.arcTo(x,76,x,6,18);g.arcTo(x,6,x+w,6,18);g.closePath();g.fill();g.stroke();
  g.fillStyle="#2a2018";g.textAlign="center";g.textBaseline="middle";g.fillText(text,256,42,w-24);
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;return t;}
function clearThought(c){if(!c.th)return;c.p.inner.remove(c.th.s);c.th.s.material.map.dispose();c.th.s.material.dispose();c.th=null;}
// Show a short reaction above a guest and log it as a comment for the Kitchen tab and the ledger.
function think(c,text,kind,log){clearThought(c);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:bubbleTexture(text,kind),depthTest:false,transparent:true}));s.renderOrder=10;s.scale.set(3.3,0.67,1);s.position.y=2.0;c.p.inner.add(s);c.th={s,t:3.2};
  if(log!==false){const cm=G.stats.comments;cm.push({text,kind,who:c.type.name});if(cm.length>40)cm.shift();}}
function tickThoughts(dt){for(const c of customers)if(c.th&&(c.th.t-=dt)<=0)clearThought(c);}
function payThought(c,s,ratio,wait){if(c.type.critic)return think(c,s>=75?"Exceptional.":s>=55?"Competent.":"Disappointing.",s>=75?"good":s>=55?"":"bad");
  if(s>=82)return think(c,c.type.gourmet?"Superb cooking!":"Loved it!","good");
  if(ratio>1.25&&c.type.price>=1)return think(c,"Overpriced for what it is","bad");
  if(wait>22)return think(c,"Good food, but so slow","bad");
  if(c.q<45)return think(c,"Meh. Bland food","bad");
  if(s>=62)return think(c,"Pretty good!","good");
  if(s>=42)return think(c,"It was okay","");
  think(c,"Never coming back","bad");}

// ---------- daily events ----------
const EVENTS=[
 {id:"festival",title:"Street festival",text:"A food festival fills the street. Expect about 50% more guests today.",demand:1.5},
 {id:"rain",title:"Rainy day",text:"Heavy rain all day. Expect about 30% fewer guests.",demand:0.7},
 {id:"critic",title:"Critic in town",text:"A food critic will dine here today, dressed in black. Their review moves reputation by up to 10 points either way.",critic:true},
 {id:"inspection",title:"Health inspection",text:"An inspector visits during service. Any pantry stock below grade 50 fails it: a $150 fine and reputation −5. Passing earns reputation +3.",inspect:true},
 {id:"strike",title:"Supplier strike",strike:true},
 {id:"spike",title:"Price spike",spike:true},
 {id:"party",title:"Party booking",text:"A party of six has booked for 19:00. Keep seats free and the pantry stocked.",party:true},
 {id:"celebrity",title:"Celebrity shout-out",text:"A local celebrity praised you online. Reputation +4 and about 20% more guests today.",demand:1.2,rep:4}];
// Called each morning after the markets roll (some events change today's offers).
function rollEvent(){G.event=null;if(G.day<2||Math.random()>0.45)return;const e=Object.assign({},pick(EVENTS));
  if(e.strike){const m=pick(MARKETS.filter(x=>x.zone==="regional"));e.text=`${m.name} drivers are on strike. Nothing from them today.`;Object.values(offers[m.id]).forEach(o=>o.qty=0);}
  if(e.spike){const used=ING.filter(i=>DISHES.some(d=>d.ings.includes(i.id)));const i=pick(used.length?used:ING);
    e.text=`A poor harvest pushes ${i.name} prices up 80% at every supplier today.`;MARKETS.forEach(m=>{const o=offers[m.id][i.id];if(o)o.price=Math.round(o.price*1.8*20)/20;});}
  if(e.rep)G.rep=Math.min(100,G.rep+e.rep);
  if(e.critic)e.at=720+Math.random()*420;if(e.inspect)e.at=720+Math.random()*480;if(e.party)e.at=1140;
  G.event=e;}
function eventDemand(){return G.event&&G.event.demand||1;}
function tickEvent(){const e=G.event;if(!e||!e.at||e.done||G.clock<e.at)return;e.done=true;
  if(e.critic){spawn(CRITIC);toast("The food critic just walked in. Look after them","good");}
  if(e.party){for(let i=0;i<6;i++)spawn(pickType());toast("The party of six has arrived","good");e.result="Arrived at 19:00";}
  if(e.inspect){const bad=ING.filter(i=>stock[i.id].qty>0&&stock[i.id].grade<50);
    if(bad.length){G.cash-=150;G.rep=Math.max(0,G.rep-5);e.result=`Failed (${bad.map(i=>i.name).join(", ")}): $150 fine, reputation −5`;toast("Inspection failed: "+bad.map(i=>i.name).join(", ")+" below grade 50. $150 fine","bad");}
    else{G.rep=Math.min(100,G.rep+3);e.result="Passed: reputation +3";toast("Health inspection passed. Reputation +3","good");}}}
function criticReview(s){const d=Math.max(-10,Math.min(10,Math.round((s-62)*0.3))),stars=Math.max(1,Math.min(5,Math.round(s/20)));G.rep=Math.max(0,Math.min(100,G.rep+d));
  G.event.result=`${"★".repeat(stars)}${"☆".repeat(5-stars)} review: reputation ${d>=0?"+":"−"}${Math.abs(d)}`;toast(`The critic's verdict: ${stars} stars. Reputation ${d>=0?"+":"−"}${Math.abs(d)}`,d>=0?"good":"bad");}
