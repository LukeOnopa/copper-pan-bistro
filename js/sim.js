// Simulation: pathfinding, agents, placement, staff, guests, kitchen, day cycle, tick.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- grid & pathing ----------
const walkable=(x,z)=>x>=0&&x<W&&z>=3&&z<D&&!occ[z*W+x];
function bfs(s,goal){const prev=new Int32Array(W*D).fill(-2),q=[s.z*W+s.x];prev[q[0]]=-1;let h=0;
  while(h<q.length){const k=q[h++],x=k%W,z=(k/W)|0;
    if(goal(x,z)){const path=[];let c=k;while(prev[c]!==-1){path.unshift({x:c%W,z:(c/W)|0});c=prev[c];}return path;}
    for(const[dx,dz]of DIRS){const nx=x+dx,nz=z+dz;if(!walkable(nx,nz))continue;const nk=nz*W+nx;if(prev[nk]!==-2)continue;prev[nk]=k;q.push(nk);}}
  return null;}
const adjTo=(t)=>(x,z)=>Math.abs(x-t.x)+Math.abs(z-t.z)===1;
function seatApproach(t,s){return {x:t.x+t.seats[s].side,z:t.z};}

// ---------- agents ----------
function setPath(a,pts,cb){a.path=pts;a.cb=cb||null;if(!pts.length&&cb){a.cb=null;cb();}}
function cellsToPts(cells){return cells.map(c=>cw(c.x,c.z));}
function moveAgent(a,dt,t){if(!a.path.length){a.p.inner.position.y=a.sitting?-0.04:0;return;}
  const p=a.p.g.position,tg=a.path[0],dx=tg.x-p.x,dz=tg.z-p.z,d=Math.hypot(dx,dz),st=a.speed*dt;
  if(d>1e-4)a.p.g.rotation.y=Math.atan2(dx,dz);
  if(d<=st){p.x=tg.x;p.z=tg.z;a.path.shift();if(!a.path.length&&a.cb){const cb=a.cb;a.cb=null;cb();}}
  else{p.x+=dx/d*st;p.z+=dz/d*st;}
  a.p.inner.position.y=Math.abs(Math.sin(t*11+a.phase))*0.05;}

// ---------- placement ----------
function tablesSeats(){return tables.reduce((n,t)=>n+2,0);}
function busyCells(){const s=new Set();const add=c=>s.add(c.z*W+c.x);
  customers.forEach(c=>{add(cellOf(c.p.g.position));c.path.forEach(p=>add(cellOf(p)));if(c.seat)add(seatApproach(c.table,c.seatIdx));});
  waiters.forEach(w=>{add(cellOf(w.p.g.position));w.path.forEach(p=>add(cellOf(p)));});return s;}
function canPlace(x,z,kind){
  if(x<0||x>=W||z<4||z>=D) return "Build in the dining room";
  if(x===DOOR.x&&z===DOOR.z) return "Keep the doorway clear";
  if(occ[z*W+x]) return "That tile is taken";
  if(busyCells().has(z*W+x)) return "Someone is using that spot";
  occ[z*W+x]={kind,probe:true,x,z,seats:[{side:-1},{side:1}]};
  let err=null;
  if(!bfs(DOOR,(a,b)=>a===PICKUP.x&&b===PICKUP.z)) err="That would block the path to the kitchen";
  else for(const t of tables.concat(kind==="table"?[occ[z*W+x]]:[])){if(!bfs(PICKUP,adjTo(t))){err="A table would be unreachable";break;}}
  if(!err&&kind==="table"){const t=occ[z*W+x];if(!t.seats.some((s,i)=>{const a=seatApproach(t,i);return walkable(a.x,a.z)&&bfs(DOOR,(p,q)=>p===a.x&&q===a.z);}))err="Guests need space beside the table";}
  occ[z*W+x]=null;return err;}
function place(kind,x,z,free){
  if(!free){const e=canPlace(x,z,kind);if(e)return toast(e,"bad");if(G.cash<COST[kind])return toast("Not enough cash","bad");G.cash-=COST[kind];}
  let o;if(kind==="table"){o={kind,x,z,seats:[{side:-1,c:null},{side:1,c:null}]};o.g=makeTable(x,z);tables.push(o);}
  else{o={kind,x,z,g:kind==="plant"?makePlant(x,z):makeLantern(x,z)};decor.push(o);}
  occ[z*W+x]=o;updateUI(true);}
function sell(x,z){const o=x>=0&&x<W&&z>=0&&z<D?occ[z*W+x]:null;if(!o)return;
  if(o.kind==="table"&&o.seats.some(s=>s.c))return toast("Guests are still at that table","bad");
  scene.remove(o.g);occ[z*W+x]=null;const arr=o.kind==="table"?tables:decor;arr.splice(arr.indexOf(o),1);
  if(o.kind==="lantern"){}G.cash+=COST[o.kind]/2;toast(`Sold for $${COST[o.kind]/2}`);updateUI(true);}

// ---------- staff ----------
let uid=0;
function hireWaiter(){if(waiters.length>=5)return toast("The floor can fit five waiters","bad");
  const p=makePerson({shirt:0xf4f4f0,pants:0x1e1e22,skin:pick(SKIN),hair:pick(HAIR),apron:0x1e1e22});
  const h=HOME[waiters.length];p.g.position.copy(cw(h.x,h.z));p.g.rotation.y=0;
  waiters.push({id:++uid,name:"Waiter "+(waiters.length+1),p,path:[],cb:null,speed:2.7,phase:Math.random()*6,state:"idle",home:h,carry:null});updateUI(true);}
const TIER_COLOR={line:0xffffff,sous:0xf4f0e0,cuisine:0x2a2a2a,master:0x1e2f4a};
function hireChef(cand,free){const t=TIERBY[cand.tier];
  if(chefs.length>=4)return toast("All four stoves are taken. Let a chef go first","bad");
  if(!free){if(rating()<t.minRating)return toast(`${cand.name} only joins kitchens rated ${t.minRating}★ or higher`,"bad");
    if(G.cash<t.fee)return toast("Not enough cash for the signing fee","bad");
    const fresh=cand.recipes.filter(r=>!DISHES.some(d=>d.name===r.name));
    if(DISHES.length+fresh.length>MAX_DISHES)return toast(`Make room on the menu for ${fresh.length} new dish${fresh.length>1?"es":""} first`,"bad");
    G.cash-=t.fee;}
  const taken=new Set(chefs.map(c=>c.stove)),stove=[0,1,2,3].find(i=>!taken.has(i));
  const p=makePerson({shirt:0xffffff,pants:0x3a3a3a,skin:pick(SKIN),hair:pick(HAIR),hat:true,apron:t.key==="line"?null:TIER_COLOR[t.key]});
  p.g.position.copy(cw(STOVES[stove],1));p.g.rotation.y=Math.PI;
  const ch={id:++uid,name:cand.name,tier:t.key,wage:cand.wage,speed:t.speed,p,ticket:null,t:0,stove,phase:Math.random()*6};chefs.push(ch);
  cand.recipes.forEach(r=>{if(!DISHES.some(d=>d.name===r.name))DISHES.push(makeDish(r.name,r.ings,t.bonus,ch.id));});
  candidates=candidates.filter(c=>c!==cand);
  if(!free){toast(`${cand.name} joined as ${t.title}`+(cand.recipes.length?` and added ${cand.recipes.map(r=>r.name).join(" and ")} to the menu`:""),"good");}
  buildDishes();renderHire();updateUI(true);}
function fireChef(id){const ch=chefs.find(c=>c.id===id);if(!ch)return;
  if(chefs.length===1)return toast("You need at least one chef","bad");
  if(ch.ticket)return toast(ch.name+" is mid-dish. Try again in a moment","bad");
  const sig=DISHES.filter(d=>d.chef===id);
  if(sig.length&&sig.length===DISHES.length)return toast("Add another dish first, or the menu would be empty","bad");
  sig.forEach(d=>DISHES.splice(DISHES.indexOf(d),1));
  scene.remove(ch.p.g);chefs.splice(chefs.indexOf(ch),1);stoveMats[ch.stove].emissiveIntensity=0;
  toast(ch.name+" has left"+(sig.length?`, taking ${sig.map(d=>d.name).join(" and ")} with them`:""));buildDishes();updateUI(true);}
function fire(arr){const i=arr.length-1;if(i<0)return;const s=arr[i];
  if(arr.length===1)return toast("You need at least one","bad");
  if((s.state&&s.state!=="idle")||s.ticket)return toast(s.name+" is busy right now","bad");
  scene.remove(s.p.g);arr.pop();if(arr===chefs)stoveMats[i].emissiveIntensity=0;updateUI(true);}

// ---------- customers ----------
function findSeat(from){for(const t of tables)for(let i=0;i<2;i++){if(t.seats[i].c)continue;const a=seatApproach(t,i);if(!walkable(a.x,a.z))continue;const path=bfs(from,(x,z)=>x===a.x&&z===a.z);if(path)return {t,i,path};}return null;}
function spawn(type){const side=Math.random()<.5?-1:1;type=type||pickType();
  const p=makePerson({shirt:type.shirt,pants:pick([0x2c3e5a,0x3a3a3a,0x5a4a3a,0x6a6a5a]),skin:pick(SKIN),hair:pick(HAIR)});
  p.g.position.set(side*12,0,7.4);
  const c={id:++uid,p,path:[],cb:null,speed:1.8,phase:Math.random()*6,state:"arrive",wo:0,wf:0,qT:0,dish:null,type};
  customers.push(c);
  const doorOut=new THREE.Vector3(0.5,0,7.0);
  const s=findSeat(DOOR);
  if(s)seatCustomer(c,s,[doorOut]);
  else if(queue.length<4){c.state="queue";queue.push(c);setPath(c,[doorOut,queueSpot(queue.length-1)]);}
  else{G.stats.turned++;walkAway(c,[doorOut]);}}
function queueSpot(i){return new THREE.Vector3(0.5-0.75*(i+1),0,6.4);}
function seatCustomer(c,s,pre){c.state="toSeat";c.table=s.t;c.seatIdx=s.i;c.seat=s.t.seats[s.i];c.seat.c=c;
  const pts=(pre||[]).concat([cw(DOOR.x,DOOR.z)],cellsToPts(s.path));
  setPath(c,pts,()=>{const t=c.table,sd=c.seat.side,tp=cw(t.x,t.z);c.p.g.position.set(tp.x+sd*0.44,0,tp.z);c.p.g.rotation.y=sd<0?Math.PI/2:-Math.PI/2;
    c.sitting=true;c.p.legs.visible=false;c.state="waitOrder";tasks.push({type:"order",c});
    const a=ambiencePts();if(c.type.critic)think(c,"Taking notes...","",false);else if(Math.random()<0.35){if(a>=1.2)think(c,c.type.amb>1?"What a lovely room":"Nice place","good");else if(a<0.5)think(c,"Bit bare in here","bad");}});}
function freeSeat(c){if(c.seat){c.seat.c=null;}c.seat=null;c.sitting=false;c.p.legs.visible=true;}
function leave(c,reason){const t=c.table,a=seatApproach(t,c.seatIdx);freeSeat(c);c.p.bub.visible=false;
  c.p.g.position.copy(cw(a.x,a.z));const path=bfs(a,(x,z)=>x===DOOR.x&&z===DOOR.z)||[DOOR];
  walkAway(c,cellsToPts(path).concat([new THREE.Vector3(0.5,0,7.0)]));c.state=reason;}
function walkAway(c,pre){if(c.state==="queue"){queue.splice(queue.indexOf(c),1);relayQueue();}
  c.gone=true;if(c.state!=="paid")c.state="leaving";const side=Math.random()<.5?-1:1;
  setPath(c,pre.concat([new THREE.Vector3(side*13,0,7.6)]),()=>{clearThought(c);scene.remove(c.p.g);customers.splice(customers.indexOf(c),1);});}
function relayQueue(){queue.forEach((c,i)=>setPath(c,[queueSpot(i)]));}
function walkout(c){c.gone=true;G.stats.walkouts++;rate(5);think(c,"I'm leaving!","bad");
  if(c.type.critic&&G.event){G.rep=Math.max(0,G.rep-10);G.event.result="The critic walked out: reputation −10";}
  const k=kitchen.findIndex(t=>t.c===c&&!t.chef);if(k>=0)kitchen.splice(k,1);
  toast(c.state==="waitOrder"?"A guest left: nobody took their order":"A guest left: their food took too long","bad");leave(c,"leaving");}
function rate(s){G.ratings.push(s);if(G.ratings.length>15)G.ratings.shift();}
function rating(){return G.ratings.reduce((a,b)=>a+b,0)/G.ratings.length/20;}
function ambiencePts(){const pts=decor.reduce((n,d)=>n+DECOR[d.kind],0);return pts/Math.max(1,tables.length);}
function pay(c){const d=c.dish,ratio=d.price/d.base,wait=c.wo+c.wf,t=c.type;
  let s=62+Math.min(18,ambiencePts()*8)*t.amb-Math.max(0,wait-8)*1.1-Math.max(0,ratio-1)*50*t.price+Math.max(0,1-ratio)*15*t.price+((c.q||d.quality)-60)*0.45*t.quality-(c.disappointed?10:0);
  s=Math.max(5,Math.min(100,s));rate(s);G.stats.sat+=s;G.stats.nsat++;payThought(c,s,ratio,wait);if(t.critic&&G.event)criticReview(s);
  const tip=Math.round(d.price*(s>80?0.15:s>60?0.08:0)*t.tip);
  G.cash+=d.price+tip;G.stats.revenue+=d.price;G.stats.tips+=tip;G.stats.covers++;
  if(c.plate){scene.remove(c.plate);c.plate=null;}
  leave(c,"paid");c.state="paid";c.gone=true;}

function takeOrder(c){const st=G.stats,t=c.type;st.orders++;const pool=t.veg?DISHES.filter(isVeg):DISHES,avail=pool.filter(dishAvailable);
  if(!pool.length){st.walkouts++;rate(20);think(c,"Nothing vegetarian on the menu?","bad");toast("A vegetarian guest left: no meat-free dishes on the menu","bad");c.gone=true;leave(c,"leaving");return;}
  if(!avail.length){st.soldOut++;st.walkouts++;rate(15);think(c,"Everything I'd eat is sold out","bad");toast("A guest left: everything they'd order is 86'd. Restock in the order guide","bad");c.gone=true;leave(c,"leaving");return;}
  let d=chooseDish(pool,t);if(!dishAvailable(d)){st.soldOut++;c.disappointed=true;think(c,`They're out of ${d.name}!`,"bad");d=chooseDish(avail,t);}
  else if(t.gourmet&&d.quality<70&&!t.critic)think(c,"Hmm, nothing exciting here","");
  const g=d.ings.reduce((n,i)=>n+stock[i].grade,0)/d.ings.length;
  d.ings.forEach(i=>{stock[i].qty--;st.used[i]=(st.used[i]||0)+1;});
  c.q=Math.max(5,Math.min(110,d.quality+(g-70)*0.4));c.dish=d;c.state="waitFood";kitchen.push({id:++uid,c,dish:d,prog:0,chef:null});}
function chooseDish(list,t){const w=list.map(d=>dishWeight(d,t));let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<w.length;i++){if((r-=w[i])<=0)return list[i];}return list[0];}
function demand(){const q=DISHES.reduce((n,d)=>n+d.quality,0)/Math.max(1,DISHES.length);
  return (0.1+G.rep*0.024)*Math.pow(Math.max(0.5,rating())/3,1.2)*(1+0.05*Math.min(4,ambiencePts()))*Math.max(0.6,Math.min(1.3,0.7+(q-60)/100))*G.dayLuck*eventDemand()*appeal();}
function appeal(){return DISHES.reduce((n,d)=>n+Math.min(1.4,Math.exp(-3*(d.price/d.base-1))),0)/DISHES.length;}

// ---------- waiter logic ----------
function serveGo(w,c,cb){const from=cellOf(w.p.g.position);const path=bfs(from,adjTo(c.table));
  setPath(w,cellsToPts(path||[]),()=>{const tp=cw(c.table.x,c.table.z),p=w.p.g.position;w.p.g.rotation.y=Math.atan2(tp.x-p.x,tp.z-p.z);cb();});}
function nextTask(){for(let i=tasks.length-1;i>=0;i--)if(tasks[i].c.gone&&tasks[i].type==="order")tasks.splice(i,1);
  let i=tasks.findIndex(t=>t.type==="deliver");if(i<0)i=tasks.findIndex(t=>t.type==="order");return i<0?null:tasks.splice(i,1)[0];}
function idle(w){w.state="idle";w.task=null;}
function startTask(w,t){w.task=t;const c=t.c;
  if(t.type==="order"){w.state="toTable";serveGo(w,c,()=>{if(c.gone)return idle(w);w.state="taking";w.t=1.6;});}
  else{w.state="toPass";setPath(w,cellsToPts(bfs(cellOf(w.p.g.position),(x,z)=>x===PICKUP.x&&z===PICKUP.z)||[]),()=>{
      const tk=t.ticket;ready.splice(ready.indexOf(tk),1);layoutPass();w.carry=tk.plate;w.p.inner.add(tk.plate);tk.plate.position.set(0,0.78,0.26);
      if(c.gone){scene.remove(w.carry);w.carry=null;return idle(w);}
      w.state="carrying";serveGo(w,c,()=>{const pl=w.carry;w.carry=null;w.p.inner.remove(pl);scene.add(pl);
        if(c.gone){scene.remove(pl);return idle(w);}
        const tp=cw(c.table.x,c.table.z);pl.position.set(tp.x+c.seat.side*0.2,0.775,tp.z);c.plate=pl;c.state="eating";c.eat=10+Math.random()*6;c.p.bub.visible=false;idle(w);});});}}
function waiterStatus(w){return {idle:"Idle",toTable:"Heading to a table",taking:"Taking an order",toPass:"Collecting at the pass",carrying:w.task&&w.task.ticket?"Carrying "+w.task.ticket.dish.name:"Carrying a plate"}[w.state]||"Idle";}

// ---------- kitchen ----------
const ready=[];
function layoutPass(){ready.forEach((tk,i)=>{tk.plate.position.set(0.15+((i%4)*0.26),1.0,-3+(i>=4?0.2:0));});}

// ---------- day cycle ----------
function hhmm(m){const h=Math.floor(m/60)%24,mm=Math.floor(m%60);return String(h).padStart(2,"0")+":"+String(mm).padStart(2,"0");}
function curve(m){const h=m/60;return h<12?0.7:h<14?1.5:h<17?0.55:h<20?1.6:h<22?0.8:0;}
function endDay(){G.open=false;G.phase="ledger";const sp=spoil();G.history.push({orders:G.stats.orders,used:G.stats.used});const s=G.stats,wages=waiters.length*WAGE.waiter+chefs.reduce((n,c)=>n+c.wage,0);
  G.cash-=wages+RENT;const avg=s.nsat?s.sat/s.nsat:65;G.rep=Math.max(0,Math.min(100,G.rep+(avg-55)*0.6-s.walkouts*1.5-s.turned*0.1));const net=s.revenue+s.tips-s.food-wages-RENT;
  const ln=(a,b,neg)=>`<div class="ln"><span>${a}</span><span class="${neg?"neg":""}">${b}</span></div>`;
  document.getElementById("ledgerTitle").textContent=`Day ${G.day} ledger`;
  document.getElementById("ledgerSub").textContent=`${s.covers} covers · ${s.walkouts} walkouts · ${s.turned} turned away · ${s.soldOut} orders hit an 86'd dish`;
  document.getElementById("ledgerLines").innerHTML=ln("Food sales",money(s.revenue))+ln("Tips",money(s.tips))+ln("Ingredients","−"+money(s.food),1)+ln(`Wages (${waiters.length} floor, ${chefs.length} kitchen)`,"−"+money(wages),1)+ln("Rent","−"+money(RENT),1)+"<hr>"+
    `<div class="ln tot"><span>Net for the day</span><span class="${net<0?"neg":""}">${net<0?"−":""}${money(Math.abs(net))}</span></div>`+ln("Cash on hand",money(G.cash),G.cash<0)+ln("Rating","★ "+rating().toFixed(1))+ln("Reputation",Math.round(G.rep)+"/100")+(sp.units?ln(`Spoiled overnight (${sp.units} units)`,money(sp.value)+" lost",1):"")+
    (G.event?`<hr><div class="ln"><span>${esc(G.event.title)}</span><span>${esc(G.event.result||"")}</span></div>`:"")+ledgerComments(s.comments);
  checkUnlocks();
  document.getElementById("nextDay").textContent=`Open day ${G.day+1}`;
  document.getElementById("modal").hidden=false;updateUI(true);saveGame();}
function ledgerComments(cm){if(!cm.length)return"";const good=cm.filter(x=>x.kind==="good"),bad=cm.filter(x=>x.kind==="bad"),pick3=[good[good.length-1],bad[bad.length-1],cm[(Math.random()*cm.length)|0]].filter((x,i,a)=>x&&a.indexOf(x)===i).slice(0,3);
  return `<div class="cards">${pick3.map(x=>`<div class="card ${x.kind}">“${esc(x.text)}”<small>${esc(x.who)}</small></div>`).join("")}</div>`;}
function startNextDay(){rollCandidates();G.day++;G.clock=OPEN;G.open=false;G.phase="prep";G.stats=freshStats();rollMarkets();rollEvent();document.getElementById("modal").hidden=true;deliverPending();
  if(G.event)toast(`Today: ${G.event.title}. ${G.event.text}`,G.event.demand<1||G.event.inspect||G.event.strike||G.event.spike?"bad":"good");updateUI(true);openMarket();saveGame();}
document.getElementById("nextDay").onclick=startNextDay;
function openDoors(){if(G.phase!=="prep")return;saveGame();G.phase="open";G.open=true;G.clock=OPEN;G.dayLuck=0.9+Math.random()*0.2;const out=DISHES.filter(d=>!dishAvailable(d)).length;
  toast(`Day ${G.day}: doors open`+(out?` with ${out} dish${out>1?"es":""} 86'd`:""),out?"bad":"good");updateUI(true);}

// ---------- tick ----------
function tick(dt,t){
  if(G.open){G.clock+=dt*MIN_PER_SEC;
    tickEvent();
    if(G.clock<CLOSE){const lam=0.065*curve(G.clock)*demand();if(Math.random()<1-Math.exp(-lam*dt))spawn();}
    else if(customers.length===0&&G.clock>=CLOSE) endDay();}
  const night=Math.min(1,Math.max(0,(G.clock-1080)/180));
  scene.background.copy(DAYSKY).lerp(DUSK,night);scene.fog.color.copy(scene.background);
  sun.intensity=1.1-0.7*night;hemi.intensity=0.75-0.25*night;lanternMats.forEach(m=>m.emissiveIntensity=0.5+2*night);
  tickThoughts(dt);
  for(const c of customers.slice()){moveAgent(c,dt,t);
    if(c.state==="queue"){c.qT+=dt;if(queue[0]===c&&!c.path.length){const s=findSeat(DOOR);if(s){queue.shift();relayQueue();seatCustomer(c,s,[new THREE.Vector3(0.5,0,7.0)]);continue;}}
      if(c.qT>18){G.stats.turned++;walkAway(c,[]);}}
    else if(c.state==="waitOrder"||c.state==="waitFood"){
      const k=c.state==="waitOrder"?"wo":"wf",lim=(c.state==="waitOrder"?PAT_ORDER:PAT_FOOD)*c.type.pat;c[k]+=dt;
      if(c[k]/lim>0.6&&!c["warn"+k]){c["warn"+k]=true;think(c,k==="wo"?"Can I order, please?":"Where's my food?","bad",false);}
      const f=c[k]/lim;c.p.bub.visible=true;c.p.bub.material.color.setHex(f<.5?0x7fcb8a:f<.8?0xe8c05a:0xe5735f);
      c.p.bub.position.y=1.42+Math.sin(t*4+c.phase)*0.03;if(f>=1)walkout(c);}
    else if(c.state==="eating"){c.eat-=dt;if(c.eat<=0)pay(c);}}
  for(const w of waiters){moveAgent(w,dt,t);
    if(w.state==="taking"){w.t-=dt;if(w.t<=0){const c=w.task.c;idle(w);if(!c.gone)takeOrder(c);}}
    if(w.state==="idle"){const tk=nextTask();if(tk){startTask(w,tk);}else if(!w.path.length){const p=w.p.g.position,h=cw(w.home.x,w.home.z);if(Math.hypot(p.x-h.x,p.z-h.z)>0.05)setPath(w,cellsToPts(bfs(cellOf(p),(x,z)=>x===w.home.x&&z===w.home.z)||[]));}}}
  chefs.forEach(ch=>{const i=ch.stove;
    if(!ch.ticket){const tk=kitchen.find(k=>!k.chef);if(tk){tk.chef=ch;ch.ticket=tk;ch.t=0;}}
    const m=stoveMats[i];
    if(ch.ticket){const tk=ch.ticket;ch.t+=dt*ch.speed;tk.prog=Math.min(1,ch.t/tk.dish.cook);m.emissiveIntensity=0.6+Math.sin(t*9)*0.25;
      ch.p.inner.position.y=Math.abs(Math.sin(t*6+ch.phase))*0.03;ch.p.g.rotation.y=Math.PI+Math.sin(t*3+ch.phase)*0.3;
      if(tk.prog>=1){kitchen.splice(kitchen.indexOf(tk),1);ch.ticket=null;
        if(!tk.c.gone){tk.plate=makePlate(tk.dish);ready.push(tk);layoutPass();tasks.push({type:"deliver",c:tk.c,ticket:tk});}}}
    else{m.emissiveIntensity=0;ch.p.inner.position.y=0;}});
}
