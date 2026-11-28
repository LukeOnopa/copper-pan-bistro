// DOM panels and modals: stats, menu, recipe card, chef applicants, market.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
// ---------- UI ----------
const $=id=>document.getElementById(id);
const money=n=>"$"+Math.round(n).toLocaleString("en-US");
function toast(msg,kind){const el=document.createElement("div");el.className="toast glass "+(kind||"");el.textContent=msg;const box=$("toasts");box.prepend(el);while(box.children.length>3)box.lastChild.remove();setTimeout(()=>el.remove(),3200);}
function stars(r){const f=Math.round(r);return "★".repeat(f)+"☆".repeat(5-f)+" "+r.toFixed(1);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const qLabel=q=>q>=85?"Signature":q>=70?"Excellent":q>=55?"Good":q>=40?"Plain":"Odd";
function buildDishes(){$("dishes").innerHTML=DISHES.map((d,i)=>`<div class="dish"><div style="min-width:0"><div class="nm">${esc(d.name)} <span class="e86" id="av${i}" title="86'd: an ingredient is out of stock" hidden>86'd</span></div>${d.chef?`<div class="sig">Signature of ${esc((chefs.find(c=>c.id===d.chef)||{}).name||"")}</div>`:""}<div class="sub">${d.ings.map(x=>INGBY[x].name).join(", ")}</div><div class="sub">Quality ${d.quality} (${qLabel(d.quality)}) · fair $${d.base} · costs $${d.cost.toFixed(2)} · ${d.cook*2} min</div></div>
  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px"><div class="stepper"><button data-dish="${i}" data-d="-1" aria-label="Lower price">−</button><b class="num" id="pr${i}">$${d.price}</b><button data-dish="${i}" data-d="1" aria-label="Raise price">+</button></div>
  <button class="rm" data-rm="${i}" aria-label="Remove ${esc(d.name)} from the menu">Remove</button></div>
  <div class="bar" title="Demand"><i id="dm${i}"></i></div></div>`).join("");
  $("newDish").disabled=DISHES.length>=MAX_DISHES;$("newDish").textContent=DISHES.length>=MAX_DISHES?"Menu is full (6 dishes)":"Create a dish";}
$("dishes").addEventListener("click",e=>{const r=e.target.closest("button[data-rm]");if(r){if(DISHES.length<=1)return toast("Keep at least one dish on the menu","bad");const d=DISHES.splice(+r.dataset.rm,1)[0];toast(d.name+" is off the menu");buildDishes();updateUI(true);return;}
  const b=e.target.closest("button[data-dish]");if(!b)return;const d=DISHES[+b.dataset.dish];d.price=Math.max(Math.ceil(d.base*0.5),Math.min(d.base*2,d.price+ +b.dataset.d));updateUI(true);});
// ---- market ----
const mk={sel:"depot",view:"world",tab:"guide",all:false,prevSpeed:1};
const LAND=[
[[-168,66],[-140,70],[-95,72],[-80,63],[-60,55],[-53,47],[-70,43],[-76,35],[-81,25],[-90,29],[-97,26],[-97,19],[-87,15],[-83,9],[-79,8],[-92,15],[-105,20],[-112,30],[-118,34],[-124,40],[-124,48],[-135,57],[-150,60],[-165,55]],
[[-50,60],[-42,60],[-20,70],[-20,80],[-60,82],[-70,76],[-55,68]],
[[-79,8],[-62,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-65,-42],[-68,-55],[-74,-50],[-72,-35],[-71,-18],[-81,-5]],
[[-10,36],[-9,43],[-2,44],[-4.5,48.5],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[40,67],[45,55],[40,47],[30,45],[27,41],[23,37],[18,40],[16,38],[12,44],[8,44],[3,42],[-1,37]],
[[40,67],[60,70],[80,73],[105,78],[140,72],[170,70],[180,66],[160,60],[142,52],[135,43],[127,35],[121,31],[118,24],[108,21],[106,10],[100,13],[103,1],[98,8],[92,21],[80,15],[77,8],[72,20],[66,25],[57,25],[50,30],[35,36],[27,41],[30,45],[40,47],[45,55]],
[[35,30],[43,13],[52,16],[57,23],[50,30]],
[[-17,15],[-17,21],[-10,30],[-6,36],[10,37],[20,32],[32,31],[34,28],[43,12],[51,12],[40,-2],[40,-15],[35,-25],[20,-35],[17,-29],[12,-17],[13,-5],[9,4],[-8,4],[-15,10]],
[[-5.5,50],[1.5,51],[0,53.5],[-3,56],[-6,58.5],[-5,55],[-3,54]],
[[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[140,-38],[131,-31],[115,-34]],
[[130,31],[135,34],[140,36],[142,40],[141,45],[139,40],[133,34]],
[[95,5],[105,-6],[115,-8],[120,-9],[110,-3],[100,0]],[[109,1],[118,7],[119,0],[115,-4],[110,-3]]];
const VIEWS={world:[0,12,360,138],europe:[168,37,30,15]};
const prj=([lon,lat])=>[lon+180,90-lat];
function renderMap(){const [vx,vy,vw,vh]=VIEWS[mk.view],k=vw/360;
  let h=LAND.map(poly=>`<polygon class="land" points="${poly.map(p=>prj(p).join(",")).join(" ")}"/>`).join("");
  for(let lon=-150;lon<=180;lon+=30)h+=`<line class="grat" x1="${lon+180}" y1="0" x2="${lon+180}" y2="180" stroke-width="${0.3*k}"/>`;
  for(let lat=-60;lat<=60;lat+=30)h+=`<line class="grat" x1="0" y1="${90-lat}" x2="360" y2="${90-lat}" stroke-width="${0.3*k}"/>`;
  const [hx,hy]=prj(HOME_LL),sm=MKBY[mk.sel],[sx,sy]=prj(sm.ll);
  h+=`<path class="route" d="M${hx},${hy} Q${(hx+sx)/2},${Math.min(hy,sy)-Math.hypot(sx-hx,sy-hy)*0.25} ${sx},${sy}" stroke-width="${1.1*k}" stroke-dasharray="${3*k} ${2*k}"/>`;
  let lbl="";MARKETS.forEach(m=>{const [x,y]=prj(m.ll),on=m.id===mk.sel;
    const right=x>=hx;
    h+=`<g class="pin z-${m.zone}${on?" on":""}" data-mk="${m.id}" tabindex="0" role="button" aria-label="${esc(m.name)}"><title>${esc(m.name)}</title><circle cx="${x}" cy="${y}" r="${(on?4.2:3)*k}" stroke-width="${0.9*k}"/></g>`;
    if(on)lbl=`<text class="lbl" x="${x+(right?6:-6)*k}" y="${y+(y>hy?6:-4)*k}" text-anchor="${right?"start":"end"}" font-size="${5*k}">${esc(m.name)}</text>`;});
  h+=`<g class="home"><rect x="${hx-2.6*k}" y="${hy-2.6*k}" width="${5.2*k}" height="${5.2*k}" transform="rotate(45 ${hx} ${hy})" stroke-width="${0.8*k}"/><text x="${hx+(sx<hx?5:-5)*k}" y="${hy+(sx<hx?7:-4.5)*k}" text-anchor="${sx<hx?"start":"end"}" font-size="${4.6*k}">Your bistro</text></g>`+lbl;
  $("map").setAttribute("viewBox",`${vx} ${vy} ${vw} ${vh}`);$("map").innerHTML=h;
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("on",b.dataset.view===mk.view));}
// Order guide: one row per ingredient (grouped like a real order guide) with every supplier's offer inline.
const GROUPS=[["Protein","Proteins"],["Produce","Produce"],["Flavor","Dairy & seasonings"],["Base","Dry goods & bakery"],["Sweet","Pastry & sweets"]];
const hex=c=>"#"+c.toString(16).padStart(6,"0");
const whenTxt=d=>d===G.day?"Today":d===G.day+1?"Tomorrow":WEEK[wd(d)];
const usd=n=>"$"+n.toFixed(2);
function onOrder(id){return pending.filter(x=>x.ing===id).reduce((n,x)=>n+x.qty,0);}
function parOf(id,fc){return par[id]!=null?par[id]:Math.ceil(fc.need[id]*1.15);}
function sugOf(id,fc){return Math.max(0,parOf(id,fc)-stock[id].qty-onOrder(id));}
function offersFor(id){return MARKETS.filter(m=>offers[m.id][id]).map(m=>({m,o:offers[m.id][id],day:arrivalDay(m)})).sort((a,b)=>a.day-b.day||a.o.price-b.o.price);}
function termsText(m){return (m.days.length===7?(m.lead?"Ships daily, arrives next morning":"Delivers every day"):"Delivers "+m.days.map(d=>WEEK[d]).join(", "))+" · "+(m.min?`$${m.min} minimum, or a $${m.fee} small-order fee`:"no minimum order");}
function poGroups(){const g={};Object.entries(order).forEach(([i,l])=>{if(!l||!l.q)return;const m=MKBY[l.m],o=offers[l.m][i];
    (g[l.m]=g[l.m]||{m,lines:[],sub:0,day:arrivalDay(m)}).lines.push({i,q:l.q,o});g[l.m].sub+=l.q*o.price;});
  return Object.values(g).map(x=>Object.assign(x,{fee:x.sub<x.m.min?x.m.fee:0}));}
function guideRow(i,fc,menu,used){const st=stock[i.id],p=parOf(i.id,fc),oo=onOrder(i.id),sg=sugOf(i.id,fc),l=order[i.id],need=Math.ceil(fc.need[i.id]);
  const offs=offersFor(i.id).map(({m,o,day})=>{const sel=l&&l.m===m.id,out=!o.qty;
    return `<button class="offer${sel?" on":""}" data-pick="${i.id}" data-m="${m.id}" ${out?"disabled":""} aria-pressed="${!!sel}" title="${esc(m.name)}: ${esc(termsText(m))}"><span class="t"><span class="dot z-${m.zone}"></span>${esc(m.short)}<b class="gr g${gradeL(o.grade)}">${gradeL(o.grade)}</b></span><span class="d">${out?"Sold out today":`${usd(o.price)} · ${whenTxt(day)} · ${o.qty} left`}</span></button>`;}).join("");
  const qty=l?`<span class="qs"><button data-oq="${i.id}" data-d="-1" aria-label="One less ${i.name}">−</button><input class="num" type="number" min="0" value="${l.q}" data-oqi="${i.id}" aria-label="${i.name} order quantity"><button data-oq="${i.id}" data-d="1" aria-label="One more ${i.name}">+</button></span><span class="lc">${usd(l.q*offers[l.m][i.id].price)}</span>`
    :`<span class="sub">${sg?"Choose a supplier":"–"}</span>`;
  return `<div class="og-row${menu?"":" off"}${sg&&!l?" need":""}">
    <div class="c-name"><span class="ci"><i style="background:${hex(i.color)}"></i><b>${i.name}</b>${PERISH.has(i.id)?` <span class="per" title="Perishable: about a third of leftovers spoil overnight">perishable</span>`:""}</span><small>${menu?`Forecast ~${need} today${used?` · used ${used[i.id]||0} yesterday`:""}`:"Not on your menu"}</small></div>
    <div data-l="On hand"><b class="num">${st.qty}</b> ${st.qty?gradeChip(st.grade):""}</div>
    <div data-l="Par"><span class="qs sm"><button data-par="${i.id}" data-d="-1" aria-label="Lower par for ${i.name}">−</button><b class="num">${p}</b><button data-par="${i.id}" data-d="1" aria-label="Raise par for ${i.name}">+</button></span>${par[i.id]!=null?`<button class="link" data-parreset="${i.id}">auto</button>`:`<span class="auto">auto</span>`}</div>
    <div data-l="On order" class="num">${oo||"–"}</div>
    <div data-l="Suggested" class="num ${sg?"short":"okk"}">${sg||"✓"}</div>
    <div class="c-offers"><div class="offers">${offs}</div></div>
    <div class="c-qty" data-l="Order">${qty}</div></div>`;}
function renderGuide(){const fc=forecast(),onMenu=new Set(DISHES.flatMap(d=>d.ings)),used=G.history.length?G.history[G.history.length-1].used:null;
  let h=`<div class="og-head"><span>Item</span><span>On hand</span><span>Par</span><span>On order</span><span>Suggested</span><span>Supplier offers · tap one to order from it</span><span>Order</span></div>`;
  GROUPS.forEach(([cat,label])=>{const items=ING.filter(i=>i.cat===cat&&(mk.all||onMenu.has(i.id)));if(items.length)h+=`<div class="og-group">${label}</div>`+items.map(i=>guideRow(i,fc,onMenu.has(i.id),used)).join("");});
  const hid=ING.filter(i=>!onMenu.has(i.id)).length;
  if(hid)h+=`<button class="og-more" id="ogAll">${mk.all?"Hide items not on your menu":`Show ${hid} more items not on your menu`}</button>`;
  $("guide").innerHTML=h;
  $("fcNote").textContent=`Expecting about ${Math.round(fc.covers)} orders today. Par is how much you want on hand after today's deliveries (auto follows the forecast, +15% safety). Suggested = par − on hand − on order.`;
  renderSummary();}
function renderSummary(){const gs=poGroups(),sub=gs.reduce((n,g)=>n+g.sub,0),fees=gs.reduce((n,g)=>n+g.fee,0);
  const today=id=>{const l=order[id];return l&&arrivalDay(MKBY[l.m])===G.day?l.q:0;},ready=DISHES.filter(d=>d.ings.every(i=>stock[i].qty+today(i)>=1)).length;
  $("cartSum").innerHTML=gs.length?`<b>${gs.length} purchase order${gs.length>1?"s":""}</b> · ${money(sub)}${fees?` + ${money(fees)} small-order fees`:""} = <b>${money(sub+fees)}</b> · cash ${money(G.cash)}`:`No orders yet · cash ${money(G.cash)}`;
  $("poWarn").innerHTML=gs.filter(g=>g.fee).map(g=>`${esc(g.m.short)} is ${money(g.m.min-g.sub)} under its $${g.m.min} minimum, so a $${g.m.fee} fee applies`).join("<br>");
  $("menuReady").textContent=`${ready} of ${DISHES.length} dishes stocked for today`;$("menuReady").className=ready<DISHES.length?"short":"okk";
  $("placeOrder").disabled=!gs.length;$("placeOrder").textContent=gs.length>1?`Send ${gs.length} orders`:"Send order";
  $("openDoors").hidden=G.phase!=="prep";$("closeMkt").textContent=G.phase==="prep"?"Close":"Back to service";}
$("guide").addEventListener("click",e=>{const fc=forecast(),t=e.target;let b;
  if(b=t.closest("[data-pick]")){const id=b.dataset.pick,m=b.dataset.m,o=offers[m][id],cur=order[id];
    if(cur&&cur.m===m)delete order[id];else order[id]={m,q:Math.max(1,Math.min(o.qty,cur?cur.q:(sugOf(id,fc)||5)))};}
  else if(b=t.closest("[data-oq]")){const id=b.dataset.oq,l=order[id];if(l)l.q=Math.max(0,Math.min(offers[l.m][id].qty,l.q+ +b.dataset.d));if(l&&!l.q)delete order[id];}
  else if(b=t.closest("[data-par]")){const id=b.dataset.par;par[id]=Math.max(0,parOf(id,fc)+ +b.dataset.d);}
  else if(b=t.closest("[data-parreset]"))par[b.dataset.parreset]=null;
  else if(t.closest("#ogAll"))mk.all=!mk.all;
  else return;
  renderGuide();});
$("guide").addEventListener("change",e=>{const t=e.target.closest("[data-oqi]");if(!t)return;const id=t.dataset.oqi,l=order[id];if(!l)return;l.q=Math.max(0,Math.min(offers[l.m][id].qty,Math.round(+t.value)||0));if(!l.q)delete order[id];renderGuide();});
// Supplier directory: map plus each supplier's terms and today's price list (read-only; ordering happens in the guide).
function renderDirectory(){
  $("supList").innerHTML=["local","regional","overseas"].map(z=>`<div class="zone"><div class="zh"><b>${ZONES[z].label}</b></div>${MARKETS.filter(m=>m.zone===z).map(m=>
    `<button class="sup${m.id===mk.sel?" on":""}" data-mk="${m.id}"><span class="dot z-${z}"></span><span class="sn">${esc(m.name)}<small>${esc(termsText(m))}</small></span></button>`).join("")}</div>`).join("");
  const m=MKBY[mk.sel],day=arrivalDay(m);
  $("catalog").innerHTML=`<div class="cat-h"><span class="dot z-${m.zone}"></span><div><h3 class="cn">${esc(m.name)}</h3><div class="sub">${ZONES[m.zone].label} supplier</div><p class="blurb">${esc(m.blurb)}</p></div></div>
    <dl class="terms2"><dt>Delivery</dt><dd>${m.days.length===7?(m.lead?"Ships every day, arrives the next morning":"Every day"):m.days.map(d=>WEEK[d]).join(", ")}</dd>
    <dt>Next delivery</dt><dd>${whenTxt(day)}${day>G.day?` (day ${day})`:""}</dd><dt>Minimum order</dt><dd>${m.min?`$${m.min}, or a $${m.fee} small-order fee`:"None"}</dd></dl>
    <div class="plist"><div class="pl chd"><span>Today's price list</span><span>Grade</span><span>Stock</span><span>Price</span></div>
    ${m.items.map(id=>{const o=offers[m.id][id],i=INGBY[id];return `<div class="pl"><span class="ci"><i style="background:${hex(i.color)}"></i>${i.name}</span>${gradeChip(o.grade)}<span class="num">${o.qty}</span><span class="num">${usd(o.price)}</span></div>`;}).join("")}</div>
    <p class="sub">To buy from ${esc(m.short)}, tap its offer on an item in the Order guide.</p>`;}
function renderMarket(){$("mktTitle").textContent=G.phase==="prep"?`Day ${G.day} · ${WEEK[wd(G.day)]} · morning ordering`:"Ordering";
  $("mktSub").textContent=G.phase==="prep"?"Check your pars, pick a supplier for each item, then send your orders and open the doors.":"Suppliers that deliver today can still drop off during service.";
  const ev=G.event;$("evBanner").hidden=!ev||G.phase!=="prep";if(ev)$("evBanner").innerHTML=`<b>Today: ${esc(ev.title)}</b> ${esc(ev.text)}`;
  ["guide","dir"].forEach(t=>{$("mt-"+t).hidden=mk.tab!==t;});document.querySelectorAll("[data-mt]").forEach(b=>b.classList.toggle("on",b.dataset.mt===mk.tab));
  renderGuide();if(mk.tab==="dir"){renderMap();renderDirectory();}}
function openMarket(){if(!$("market").hidden)return;if(G.phase!=="prep"){mk.prevSpeed=G.speed;setSpeed(0);}renderMarket();$("market").hidden=false;}
function closeMarket(){$("market").hidden=true;if(G.phase==="prep")toast("Open the doors from the order guide when you're ready");else setSpeed(mk.prevSpeed||1);updateUI(true);}
function selMk(id){mk.sel=id;renderMap();renderDirectory();}
$("supList").addEventListener("click",e=>{const b=e.target.closest("[data-mk]");if(b)selMk(b.dataset.mk);});
$("map").addEventListener("click",e=>{const b=e.target.closest("[data-mk]");if(b)selMk(b.dataset.mk);});
$("map").addEventListener("keydown",e=>{const b=e.target.closest("[data-mk]");if(b&&(e.key==="Enter"||e.key===" ")){e.preventDefault();selMk(b.dataset.mk);}});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{mk.view=b.dataset.view;renderMap();});
document.querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>{mk.tab=b.dataset.mt;renderMarket();});
$("suggest").onclick=()=>{const fc=forecast(),onMenu=new Set(DISHES.flatMap(d=>d.ings));let n=0;
  ING.forEach(i=>{if(!onMenu.has(i.id)||order[i.id])return;const sg=sugOf(i.id,fc);if(!sg)return;const best=offersFor(i.id).find(x=>x.o.qty>0);if(!best)return;
    order[i.id]={m:best.m.id,q:Math.min(sg,best.o.qty)};n++;});
  toast(n?`Filled ${n} item${n>1?"s":""} from the cheapest supplier delivering soonest. Tap another offer to trade up on grade`:"Nothing to fill: every item is at par or already ordered",n?"good":"");renderGuide();};
function slip(g,no){return `<div class="slip"><div class="slip-h"><div><div class="ingl">Purchase order</div><b>No. ${no}</b></div><div style="text-align:right"><div class="ingl">Deliver</div><b>${g.day===G.day?"Today":`${WEEK[wd(g.day)]}, day ${g.day}`}</b></div></div>
  <div class="ingl" style="margin-top:6px">To</div><div class="slip-to">${esc(g.m.name)}</div><hr>
  ${g.lines.map(l=>`<div class="ln"><span>${l.q} × ${INGBY[l.i].name}<small> grade ${gradeL(l.o.grade)} @ ${usd(l.o.price)}</small></span><span>${usd(l.q*l.o.price)}</span></div>`).join("")}<hr>
  <div class="ln"><span>Subtotal</span><span>${usd(g.sub)}</span></div>${g.fee?`<div class="ln"><span>Small-order fee</span><span>${usd(g.fee)}</span></div>`:""}<div class="ln tot"><span>Total</span><span>${usd(g.sub+g.fee)}</span></div>
  <div class="stamp">${g.day===G.day?"Delivered to the pantry":g.day===G.day+1?"Arriving tomorrow":"Arriving "+WEEK[wd(g.day)]}</div></div>`;}
$("placeOrder").onclick=()=>{const gs=poGroups();if(!gs.length)return;const total=gs.reduce((n,g)=>n+g.sub+g.fee,0);if(G.cash<total)return toast("Not enough cash for these orders","bad");
  G.cash-=total;G.stats.food+=total;
  const slips=gs.map(g=>{g.lines.forEach(l=>{l.o.qty-=l.q;if(g.day<=G.day)addStock(l.i,l.q,l.o.grade);else pending.push({ing:l.i,qty:l.q,grade:l.o.grade,day:g.day});});return slip(g,G.po++);});
  order={};saveGame();$("poSlips").innerHTML=slips.join("");$("po").hidden=false;$("poDone").focus();renderMarket();updateUI(true);buildDishes();};
let ngArmed=false;
$("newGame").onclick=()=>{if(!ngArmed){ngArmed=true;$("newGame").textContent="Tap again to erase your save and restart";setTimeout(()=>{ngArmed=false;$("newGame").textContent="Start a new game";},4000);return;}
  clearSave();location.reload();};
$("poDone").onclick=()=>{$("po").hidden=true;};$("po").addEventListener("keydown",e=>{if(e.key==="Escape")$("po").hidden=true;});
$("openDoors").onclick=()=>{$("market").hidden=true;openDoors();};
$("closeMkt").onclick=closeMarket;$("mktBtn").onclick=()=>{G.phase==="ledger"||openMarket();};
$("market").addEventListener("keydown",e=>{if(e.key==="Escape")closeMarket();});
const hr={prevSpeed:1};
function openHire(){hr.prevSpeed=G.speed;setSpeed(0);renderHire();$("hire").hidden=false;$("closeHire").focus();}
function closeHire(){if($("hire").hidden)return;$("hire").hidden=true;setSpeed(hr.prevSpeed);}
function renderHire(){if(!$("hire"))return;const r=rating();
  $("hireSub").textContent=`New applicants arrive each morning. Cash ${money(G.cash)} · rating ${r.toFixed(1)}★ · ${4-chefs.length} free stove${4-chefs.length===1?"":"s"}`;
  $("cands").innerHTML=candidates.length?candidates.map((c,i)=>{const t=TIERBY[c.tier];
    const fresh=c.recipes.filter(x=>!DISHES.some(d=>d.name===x.name)).length;
    const why=chefs.length>=4?"No free stove":r<t.minRating?`Needs a ${t.minRating}★ rating`:G.cash<t.fee?"Not enough cash":DISHES.length+fresh>MAX_DISHES?"Menu is full":"";
    return `<div class="cand"><div class="row"><div><span class="tier t-${t.key}">${t.title}</span><div class="cname">${esc(c.name)}</div></div><div class="spd" title="Cooking speed">${t.speed}×<small>speed</small></div></div>
      <div class="terms"><span>$${c.wage}/day</span><span>${t.fee?"$"+t.fee+" signing fee":"No signing fee"}</span></div>
      <div class="recs">${c.recipes.length?c.recipes.map(x=>`<div><span>${esc(x.name)}</span><b title="Quality">${x.q}</b></div><div class="ingl">${x.ings.map(i=>INGBY[i].name).join(", ")}</div>`).join(""):`<div class="ingl">No new recipes left to teach you</div>`}</div>
      <button data-hire="${i}" ${why?"disabled":""}>${why||"Hire "+esc(c.name.split(" ")[0])}</button></div>`;}).join(""):`<p class="ingl">Everyone today has been hired. New applicants arrive tomorrow morning.</p>`;}
$("cands").addEventListener("click",e=>{const b=e.target.closest("[data-hire]");if(b)hireChef(candidates[+b.dataset.hire]);});
$("closeHire").onclick=closeHire;$("hire").addEventListener("keydown",e=>{if(e.key==="Escape")closeHire();});
const rc={sel:[],prevSpeed:1};
function openRecipe(){if(DISHES.length>=MAX_DISHES)return;rc.sel=[];rc.prevSpeed=G.speed;setSpeed(0);$("dishName").value="";renderRecipe();$("recipe").hidden=false;$("dishName").focus();}
function closeRecipe(){$("recipe").hidden=true;setSpeed(rc.prevSpeed);}
function renderRecipe(){const cats=["Protein","Base","Produce","Flavor","Sweet"];
  $("pantry").innerHTML=cats.map(c=>`<div class="pgroup"><div class="pcat">${c}</div><div class="chips">${ING.filter(i=>i.cat===c).map(i=>{const on=rc.sel.includes(i.id);
    return `<button class="chip${on?" on":""}" data-ing="${i.id}" aria-pressed="${on}" ${!on&&rc.sel.length>=MAX_ING?"disabled":""}><i style="background:#${i.color.toString(16).padStart(6,"0")}"></i>${i.name}<span>$${i.cost.toFixed(2)}</span></button>`;}).join("")}</div></div>`).join("");
  const a=analyze(rc.sel);
  $("rcCount").textContent=`${rc.sel.length} of ${MAX_ING} ingredients`;
  $("rcStats").innerHTML=rc.sel.length?[["Quality",`${a.quality} · ${qLabel(a.quality)}`],["Ingredient cost","$"+a.cost.toFixed(2)],["Fair price","$"+a.fair],["Cook time",a.cook*2+" min"]].map(([k,v])=>`<div class="ln"><span>${k}</span><b>${v}</b></div>`).join(""):"";
  $("rcQ").style.width=a.quality+"%";
  $("rcNotes").innerHTML=a.notes.map(([k,t])=>`<li class="${k}">${esc(t)}</li>`).join("");
  $("addDish").disabled=!rc.sel.length;}
$("pantry").addEventListener("click",e=>{const b=e.target.closest("[data-ing]");if(!b)return;const id=b.dataset.ing,i=rc.sel.indexOf(id);if(i>=0)rc.sel.splice(i,1);else if(rc.sel.length<MAX_ING)rc.sel.push(id);renderRecipe();});
$("newDish").onclick=openRecipe;$("cancelDish").onclick=closeRecipe;
$("recipe").addEventListener("keydown",e=>{if(e.key==="Escape")closeRecipe();});
$("recipeForm").addEventListener("submit",e=>{e.preventDefault();if(!rc.sel.length)return;
  const nm=$("dishName").value.trim().slice(0,32)||rc.sel.map(x=>INGBY[x].name).slice(0,2).join(" & ");
  if(DISHES.some(d=>d.name.toLowerCase()===nm.toLowerCase()))return toast("You already have a dish with that name","bad");
  DISHES.push(makeDish(nm,rc.sel));buildDishes();closeRecipe();toast(nm+" is on the menu","good");updateUI(true);});
let lastUI=0;
function updateUI(force){const now=performance.now();if(!force&&now-lastUI<250)return;lastUI=now;
  $("sCash").textContent=money(G.cash);$("sCash").style.color=G.cash<0?"var(--bad)":"";
  $("sDay").textContent=G.day+" · "+WEEK[wd(G.day)];$("sClock").textContent=G.phase==="prep"?"Prep":G.open?(G.clock>=CLOSE?"Closing":hhmm(G.clock)):"Closed";
  $("mktBtn").textContent=G.phase==="prep"?"Order & open doors":"Ordering";$("mktBtn").classList.toggle("on",G.phase==="prep");
  DISHES.forEach((d,i)=>{const e=$("av"+i);if(e)e.hidden=dishAvailable(d);});
  $("sRating").textContent=stars(rating());$("sCovers").textContent=G.stats.covers;
  $("waiterList").innerHTML=waiters.map(w=>`<div><span>${w.name}</span><span class="sub">${waiterStatus(w)}</span></div>`).join("");
  const ch=chefs.map(c=>`<div class="chefrow"><div style="min-width:0"><b>${esc(c.name)}</b> <span class="tier t-${c.tier}">${TIERBY[c.tier].title}</span><div class="sub">${c.ticket?"Cooking "+esc(c.ticket.dish.name):"Waiting for tickets"} · ${c.speed}× speed · $${c.wage}/day</div></div><button class="rm" data-fire="${c.id}">Let go</button></div>`).join("");
  if($("chefList").innerHTML!==ch)$("chefList").innerHTML=ch;$("chefCount").textContent=chefs.length+" of 4 stoves";
  DISHES.forEach((d,i)=>{$("pr"+i).textContent="$"+d.price;$("dm"+i).style.width=Math.min(100,Math.exp(-3*(d.price/d.base-1))*70)+"%";});
  const a=ambiencePts();$("ambience").textContent=(a<0.5?"Bare":a<1?"Pleasant":a<1.8?"Cozy":"Charming");
  const tix=kitchen.concat(ready);
  $("rail").innerHTML=tix.length?tix.map(k=>`<div class="ticket"><b>#${String(k.id).padStart(3,"0")}</b><span>${k.dish.name}</span><span>${k.plate?"READY":k.chef?"FIRE":"WAIT"}</span><div class="bar"><i style="width:${(k.plate?1:k.prog)*100}%"></i></div></div>`).join(""):`<div class="empty">No tickets yet.</div>`;
  const gt=GUEST_TYPES.map(t=>{const on=G.seenTypes.includes(t.id);return `<div class="${on?"":"locked"}"><span><i class="sw" style="background:${hex(t.shirt)}"></i>${t.name}<small>${on?t.note:`Unlocks at reputation ${t.rep}`}</small></span></div>`;}).join("");
  if($("guestTypes").innerHTML!==gt)$("guestTypes").innerHTML=gt;$("repNow").textContent=`Reputation ${Math.round(G.rep)}/100`;
  const cm=G.stats.comments.slice(-6).reverse().map(x=>`<div class="cm ${x.kind}">“${esc(x.text)}”<small>${esc(x.who)}</small></div>`).join("")||`<div class="empty">Comments appear here as guests react.</div>`;
  if($("comments").innerHTML!==cm)$("comments").innerHTML=cm;
  const s=G.stats;$("today").innerHTML=[["Covers served",s.covers],["Food sales",money(s.revenue)],["Tips",money(s.tips)],["Ingredients bought",money(s.food)],["Orders taken",s.orders],["86'd requests",s.soldOut],["Walkouts",s.walkouts],["Turned away",s.turned],["Seats",tablesSeats()]].map(([a,b])=>`<div><span>${a}</span><b class="num">${b}</b></div>`).join("");}

document.querySelectorAll("[data-speed]").forEach(b=>b.onclick=()=>setSpeed(+b.dataset.speed));
function setSpeed(s){G.speed=s;document.querySelectorAll("[data-speed]").forEach(b=>b.classList.toggle("on",+b.dataset.speed===s));}
const HINTS={look:"Drag to turn the camera, scroll or pinch to zoom.",table:"Click a dining-room tile to place a table for two ($150). Guests sit on the left and right.",plant:"Ferns raise ambience, which makes guests happier ($60).",lantern:"Lanterns add ambience and glow after dark ($90).",remove:"Click a table or decor piece to sell it back for half."};
document.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>{G.tool=b.dataset.tool;document.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("on",x===b));$("hint").textContent=HINTS[G.tool];canvas.classList.toggle("placing",G.tool!=="look");ghost.visible=false;});
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("on",x===b));["staff","menu","kitchen"].forEach(t=>$("tab-"+t).hidden=t!==b.dataset.tab);});
$("hireW").onclick=()=>{hireWaiter();toast("Hired a waiter","good");};$("hireC").onclick=openHire;
$("fireW").onclick=()=>fire(waiters);
$("chefList").addEventListener("click",e=>{const b=e.target.closest("[data-fire]");if(b)fireChef(+b.dataset.fire);});
const mq=matchMedia("(max-width:760px)");function syncPanel(){$("panel").hidden=mq.matches;}syncPanel();mq.addEventListener&&mq.addEventListener("change",syncPanel);
$("manageToggle").onclick=()=>{$("panel").hidden=!$("panel").hidden;};
addEventListener("keydown",e=>{if(e.target.tagName==="INPUT"||!$("recipe").hidden||!$("hire").hidden||!$("market").hidden||!$("po").hidden)return;if(e.code==="Space"){e.preventDefault();setSpeed(G.speed?0:1);}else if(e.key==="1")setSpeed(1);else if(e.key==="2")setSpeed(2);else if(e.key==="3")setSpeed(4);});
