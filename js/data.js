// Game data: ingredients, recipes, chef tiers, suppliers, and core state.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- constants ----------
const W=12, D=11;                 // grid: x 0..11, z 0..10 (rows 0-2 kitchen)
const DOOR={x:6,z:10}, PICKUP={x:6,z:3};
const HOME=[{x:5,z:3},{x:7,z:3},{x:4,z:3},{x:8,z:3},{x:3,z:3}];
const STOVES=[2,5,8,10];
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const COST={table:150,plant:60,lantern:90};
const DECOR={plant:1,lantern:1.5};
const WAGE={waiter:60,chef:120}, RENT=120;
const OPEN=660, CLOSE=1320, MIN_PER_SEC=2;
const PAT_ORDER=30, PAT_FOOD=45;
const ING=[
 {id:"chicken",name:"Chicken",cat:"Protein",cost:3,t:4,color:0xd9a35a},
 {id:"beef",name:"Beef",cat:"Protein",cost:4.5,t:5,color:0x8a3a2a},
 {id:"salmon",name:"Salmon",cat:"Protein",cost:4,t:4,color:0xf08a5a},
 {id:"tofu",name:"Tofu",cat:"Protein",cost:1.5,t:3,color:0xf0e6c8},
 {id:"pasta",name:"Pasta",cat:"Base",cost:1,t:2,color:0xf2d48a},
 {id:"rice",name:"Rice",cat:"Base",cost:0.8,t:2,color:0xf8f4ea},
 {id:"potato",name:"Potato",cat:"Base",cost:0.6,t:2.5,color:0xe0b860},
 {id:"bread",name:"Crusty Bread",cat:"Base",cost:0.7,t:1,color:0xc0844a},
 {id:"tomato",name:"Tomato",cat:"Produce",cost:0.6,t:1,color:0xd9472b},
 {id:"mushroom",name:"Mushroom",cat:"Produce",cost:1.2,t:1,color:0x8a6a4a},
 {id:"greens",name:"Greens",cat:"Produce",cost:0.8,t:0.5,color:0x6aaa3a},
 {id:"pepper",name:"Red Pepper",cat:"Produce",cost:0.7,t:1,color:0xc8402a},
 {id:"cheese",name:"Cheese",cat:"Flavor",cost:1.5,t:0.5,color:0xf2c84a},
 {id:"cream",name:"Cream",cat:"Flavor",cost:1,t:0.5,color:0xfaf4e4},
 {id:"lemon",name:"Lemon",cat:"Flavor",cost:0.5,t:0.3,color:0xf2e04a},
 {id:"herbs",name:"Garlic & Herbs",cat:"Flavor",cost:0.4,t:0.3,color:0x5a8a3a},
 {id:"chili",name:"Chili",cat:"Flavor",cost:0.4,t:0.3,color:0xb02a1a},
 {id:"choc",name:"Dark Chocolate",cat:"Sweet",cost:1.5,t:1,color:0x4a2a1a},
 {id:"berries",name:"Berries",cat:"Sweet",cost:1.8,t:0.5,color:0x9a2a5a},
 {id:"pastry",name:"Pastry",cat:"Sweet",cost:0.9,t:2,color:0xe8c080}];
const INGBY=Object.fromEntries(ING.map(i=>[i.id,i]));
const PAIRS=[["chicken","lemon"],["chicken","herbs"],["beef","mushroom"],["beef","potato"],["salmon","lemon"],["salmon","rice"],["tofu","chili"],["rice","chili"],["pasta","tomato"],["pasta","cream"],["pasta","cheese"],["tomato","cheese"],["tomato","bread"],["mushroom","cream"],["mushroom","herbs"],["potato","cream"],["greens","lemon"],["pepper","chili"],["pepper","bread"],["choc","berries"],["berries","cream"],["pastry","lemon"],["pastry","berries"],["choc","pastry"],["cheese","bread"]];
const MAX_ING=4, MAX_DISHES=8;
function analyze(ids){const ings=ids.map(i=>INGBY[i]),cats=new Set(ings.map(i=>i.cat)),notes=[];
  if(!ings.length)return {cost:0,quality:0,fair:0,cook:0,notes:[["tip","Pick up to four ingredients"]],color:0xffffff};
  const sweet=cats.has("Sweet"),savory=ings.some(i=>i.cat==="Protein"||["herbs","chili","mushroom","tomato","pepper","greens"].includes(i.id));
  let q=35;
  if(sweet&&savory){q-=30;notes.push(["bad","Sweet and savory ingredients clash"]);}
  if(sweet)q+=20;else{
    if(cats.has("Protein"))q+=15;else notes.push(["tip","A protein would make this a main course"]);
    if(cats.has("Base"))q+=10;if(cats.has("Produce"))q+=8;
    if(cats.has("Flavor"))q+=8;else notes.push(["tip","A flavor ingredient would lift it"]);}
  PAIRS.forEach(([a,b])=>{if(ids.includes(a)&&ids.includes(b)){q+=9;notes.push(["good",INGBY[a].name+" and "+INGBY[b].name+" go well together"]);}});
  if(ings.length===1){q-=15;notes.push(["tip","One ingredient is a side, not a dish"]);}
  q=Math.max(10,Math.min(100,Math.round(q)));
  const cost=ings.reduce((n,i)=>n+i.cost,0),cook=Math.round((1.5+ings.reduce((n,i)=>n+i.t,0))*2)/2;
  const lead=ings.slice().sort((a,b)=>b.cost-a.cost)[0];
  return {cost,quality:q,fair:Math.max(4,Math.round(cost*2.4+q*0.11)),cook,notes,color:lead.color};}
let dishUid=0;
function makeDish(name,ids,bonus,chef){const a=analyze(ids),q=Math.min(100,a.quality+(bonus||0)),fair=Math.max(4,Math.round(a.cost*2.4+q*0.11));
  return {id:++dishUid,name,ings:ids.slice(),cost:a.cost,quality:q,cook:a.cook,color:a.color,base:fair,price:fair,chef:chef||null};}
// ---- chef tiers & signature recipes ----
const TIERS=[
 {key:"line",title:"Line Cook",wage:70,fee:0,speed:1.0,bonus:0,n:1,minRating:0,
  recipes:[["Chili Fried Rice",["rice","chili","pepper"]],["Buttered Potatoes",["potato","cream","herbs"]],["Mushroom Toast",["bread","mushroom","herbs"]],["Berry Cream Cup",["berries","cream"]],["Tomato Bruschetta",["bread","tomato","herbs"]]]},
 {key:"sous",title:"Sous Chef",wage:130,fee:150,speed:1.3,bonus:5,n:1,minRating:0,
  recipes:[["Lemon Chicken Rice",["chicken","lemon","rice"]],["Spicy Tofu Bowl",["tofu","chili","rice"]],["Penne Pomodoro",["pasta","tomato","cheese"]],["Chocolate Berry Tart",["choc","berries","pastry"]],["Pepper Steak Frites",["beef","potato","pepper"]]]},
 {key:"cuisine",title:"Chef de Cuisine",wage:200,fee:400,speed:1.6,bonus:10,n:2,minRating:3,
  recipes:[["Steak & Mushroom Gratin",["beef","mushroom","potato","cream"]],["Salmon Lemon Risotto",["salmon","rice","lemon","cream"]],["Wild Mushroom Tagliatelle",["pasta","mushroom","cream","herbs"]],["Lemon Berry Mille-feuille",["pastry","lemon","berries","cream"]],["Chicken Cacciatore Bake",["chicken","tomato","pepper","herbs"]]]},
 {key:"master",title:"Master Chef",wage:320,fee:900,speed:2.0,bonus:15,n:2,minRating:3.8,
  recipes:[["Herb-Crusted Chicken Supreme",["chicken","herbs","lemon","potato"]],["Braised Beef & Wild Mushrooms",["beef","mushroom","herbs","potato"]],["Seared Salmon, Citrus Greens",["salmon","lemon","greens","rice"]],["Dark Chocolate Berry Soufflé",["choc","berries","pastry","cream"]],["Truffle-Style Cream Pasta",["pasta","mushroom","cream","cheese"]]]}];
const TIERBY=Object.fromEntries(TIERS.map(t=>[t.key,t]));
const FIRST=["Rosa","Teo","Mina","Idris","Hana","Luc","Priya","Bram","Sol","Ines","Kofi","Yara","Otto","Nell","Ravi","Juno","Mateo","Wren"];
const LAST=["Okafor","Varga","Lindqvist","Moreau","Tanaka","Reyes","Castell","Achebe","Novak","Ferri","Halloran","Sato","Brandt","Quill","Oduya","Marsh"];
let candidates=[];
function rollCandidates(){const onMenu=new Set(DISHES.map(d=>d.name)),used=new Set(chefs.map(c=>c.name));
  candidates=TIERS.map(t=>{let name;do{name=pick(FIRST)+" "+pick(LAST);}while(used.has(name));used.add(name);
    const pool=t.recipes.filter(r=>!onMenu.has(r[0])).sort(()=>Math.random()-.5).slice(0,t.n);
    return {tier:t.key,name,wage:t.wage+Math.round((Math.random()*0.2-0.1)*t.wage/5)*5,recipes:pool.map(r=>({name:r[0],ings:r[1],q:Math.min(100,analyze(r[1]).quality+t.bonus)}))};});}
// ---- pantry, suppliers & forecasting ----
const ZONES={local:{label:"Local"},regional:{label:"Regional"},overseas:{label:"Overseas"}};
// Day 1 is a Monday. Suppliers deliver on their own weekdays; lead=1 means next-morning at the earliest.
const WEEK=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],ALLDAYS=[0,1,2,3,4,5,6];
const wd=d=>(d-1)%7;
const HOME_LL=[4.8,45.76];
const MARKETS=[
 {id:"depot",short:"Wholesale Depot",days:ALLDAYS,lead:0,min:0,fee:0,name:"City Wholesale Depot",ll:[6.9,44.9],zone:"local",mult:0.8,grade:[46,62],qty:[30,60],items:ING.map(i=>i.id),blurb:"Everything in bulk and nothing special. Cheap and always stocked."},
 {id:"farmers",short:"Farmers' Market",days:[0,2,4,5],lead:0,min:25,fee:10,name:"Riverside Farmers' Market",ll:[2.6,47.0],zone:"local",mult:1.15,grade:[72,88],qty:[6,18],items:["tomato","greens","pepper","mushroom","potato","herbs","bread","berries","cheese"],blurb:"Small growers selling what came out of the ground this morning."},
 {id:"breton",short:"Breton Co-op",days:[1,4],lead:0,min:40,fee:15,name:"Breton Fishermen's Co-op",ll:[-3.5,48],zone:"regional",mult:1.2,grade:[82,95],qty:[8,18],items:["salmon","lemon","cream"],blurb:"Day-boat catch, iced and trucked inland before dawn."},
 {id:"alpine",short:"Alpine Dairy",days:[0,3],lead:0,min:40,fee:15,name:"Alpine Dairy Cooperative",ll:[8.2,46.6],zone:"regional",mult:1.3,grade:[80,94],qty:[10,24],items:["cheese","cream","beef","potato","chicken"],blurb:"Mountain-pasture dairy, beef and free-range poultry."},
 {id:"ligurian",short:"Ligurian Growers",days:[2,5],lead:0,min:40,fee:15,name:"Ligurian Coast Growers",ll:[8.9,44.2],zone:"regional",mult:1.25,grade:[80,93],qty:[10,24],items:["tomato","pepper","lemon","herbs","pasta","greens"],blurb:"Sun-ripened produce and fresh-rolled pasta."},
 {id:"pampas",short:"Pampas Cattle",days:ALLDAYS,lead:1,min:80,fee:45,name:"Pampas Cattle Company",ll:[-60,-34],zone:"overseas",mult:0.9,grade:[86,97],qty:[15,35],items:["beef"],blurb:"Grass-fed beef, shipped chilled overnight."},
 {id:"cascadia",short:"Cascadia",days:ALLDAYS,lead:1,min:80,fee:45,name:"Cascadia Berry & Fish",ll:[-123,46],zone:"overseas",mult:0.95,grade:[85,96],qty:[12,30],items:["berries","salmon"],blurb:"Wild salmon and cane berries from the Pacific coast."},
 {id:"andes",short:"Andes Cacao",days:ALLDAYS,lead:1,min:80,fee:45,name:"Andes Cacao Collective",ll:[-76,-9],zone:"overseas",mult:1.05,grade:[88,98],qty:[10,25],items:["choc"],blurb:"Single-origin dark chocolate from highland growers."},
 {id:"mekong",short:"Mekong Rice",days:ALLDAYS,lead:1,min:80,fee:45,name:"Mekong Rice & Spice",ll:[105.5,11],zone:"overseas",mult:0.7,grade:[78,92],qty:[20,45],items:["rice","chili","tofu"],blurb:"Fragrant rice, fresh chilies and hand-pressed tofu."}];
const MKBY=Object.fromEntries(MARKETS.map(m=>[m.id,m]));
const PERISH=new Set(["chicken","beef","salmon","tofu","tomato","mushroom","greens","pepper","cream","berries","bread"]);
const stock=Object.fromEntries(ING.map(i=>[i.id,{qty:0,grade:0}]));
let offers={},pending=[],order={};
const par=Object.fromEntries(ING.map(i=>[i.id,null])); // null = follow the forecast
function arrivalDay(m){let d=G.day+m.lead;while(!m.days.includes(wd(d)))d++;return d;}
const rnd=(a,b)=>a+Math.random()*(b-a);
function rollMarkets(){offers={};MARKETS.forEach(m=>{offers[m.id]={};m.items.forEach(id=>{offers[m.id][id]={grade:Math.round(rnd(m.grade[0],m.grade[1])),qty:Math.round(rnd(m.qty[0],m.qty[1])),price:Math.round(INGBY[id].cost*m.mult*rnd(0.85,1.15)*20)/20};});});order={};}
function addStock(id,qty,grade){const st=stock[id];st.grade=st.qty+qty?(st.grade*st.qty+grade*qty)/(st.qty+qty):0;st.qty+=qty;}
function deliverPending(){const due=pending.filter(x=>x.day<=G.day);if(!due.length)return;const n=due.reduce((a,x)=>a+x.qty,0);due.forEach(x=>addStock(x.ing,x.qty,x.grade));pending=pending.filter(x=>x.day>G.day);toast(`Deliveries arrived: ${n} units checked into the pantry`,"good");}
function dishAvailable(d){return d.ings.every(i=>stock[i].qty>=1);}
function spoil(){let units=0,value=0;ING.forEach(i=>{const st=stock[i.id];if(!st.qty)return;
  if(PERISH.has(i.id)){const lost=Math.ceil(st.qty*0.35);st.qty-=lost;units+=lost;value+=lost*i.cost;st.grade=Math.max(20,st.grade-8);}else st.grade=Math.max(20,st.grade-2);});return {units,value};}
function forecast(){const h=G.history.slice(-3),covers=Math.max(h.length?h.reduce((n,x)=>n+x.orders,0)/h.length:24,h.length?26*demand()/G.dayLuck*1.15:0);
  const w=DISHES.map(d=>Math.exp(-3*(d.price/d.base-1))),tw=w.reduce((a,b)=>a+b,0)||1,need={};
  ING.forEach(i=>need[i.id]=0);DISHES.forEach((d,k)=>d.ings.forEach(i=>need[i]+=covers*w[k]/tw));return {covers,need};}
const gradeL=g=>g>=85?"A":g>=70?"B":g>=55?"C":"D";
const gradeChip=g=>g?`<span class="gr g${gradeL(g)}">${gradeL(g)}<small>${Math.round(g)}</small></span>`:`<span class="gr g0">–</span>`;
const DISHES=[makeDish("Market Greens",["greens","tomato","lemon"]),makeDish("Roast Pepper Soup",["pepper","chili","bread"]),
  makeDish("Herb Roast Chicken",["chicken","herbs","potato"]),makeDish("Lemon Curd Tart",["pastry","lemon","cream"])];

// ---------- state ----------
const G={cash:1500, day:1, clock:OPEN, open:false, phase:"prep", history:[], speed:1, tool:"look",
  ratings:[60,60,60,60], rep:40, po:1001, seenTypes:["budget","couple"], event:null, dayLuck:1, stats:null};
function freshStats(){return {revenue:0,tips:0,food:0,covers:0,sat:0,nsat:0,walkouts:0,turned:0,orders:0,soldOut:0,used:{},comments:[]};}
G.stats=freshStats();
const occ=new Array(W*D).fill(null);
const tables=[], decor=[], customers=[], waiters=[], chefs=[], tasks=[], kitchen=[], queue=[];
