// Save & continue: the game autosaves during morning prep and at each nightly ledger (localStorage).
// Mid-service state isn't saved, so reloading during service resumes that morning's prep.
// Classic script: top-level declarations are shared across js/*.js in load order.
"use strict";
const SAVE_KEY="copper-pan-bistro:save:v1";
let saveOff=false;
function saveGame(){if(saveOff||(G.phase!=="prep"&&G.phase!=="ledger"))return;
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({v:1,
    G:{cash:G.cash,day:G.day,ratings:G.ratings,rep:G.rep,po:G.po,history:G.history.slice(-5),seenTypes:G.seenTypes,phase:G.phase,event:G.event},
    stock,pending,par,order,offers,candidates,dishUid,uid,dishes:DISHES,
    tables:tables.map(t=>[t.x,t.z]),decor:decor.map(d=>[d.kind,d.x,d.z]),waiters:waiters.length,
    chefs:chefs.map(c=>({id:c.id,name:c.name,tier:c.tier,wage:c.wage}))}));}catch(e){}}
// Returns the saved phase ("prep" or "ledger") when a save was restored, otherwise false.
function loadGame(){let d=null;try{d=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");}catch(e){}
  if(!d||d.v!==1)return false;
  try{Object.assign(G,d.G);Object.keys(stock).forEach(k=>{if(d.stock[k])stock[k]=d.stock[k];});Object.assign(par,d.par);
    pending=d.pending;order=d.order||{};offers=d.offers;candidates=d.candidates;dishUid=d.dishUid;
    DISHES.length=0;d.dishes.forEach(x=>DISHES.push(x));buildDishes();
    d.tables.forEach(([x,z])=>place("table",x,z,true));d.decor.forEach(([k,x,z])=>place(k,x,z,true));
    for(let i=0;i<d.waiters;i++)hireWaiter();
    d.chefs.forEach(c=>{hireChef({tier:c.tier,name:c.name,wage:c.wage,recipes:[]},true);chefs[chefs.length-1].id=c.id;});
    candidates=d.candidates;uid=Math.max(uid,d.uid);buildDishes();return d.G.phase;}
  catch(e){console.warn("Could not restore the save",e);return false;}}
function clearSave(){saveOff=true;try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
