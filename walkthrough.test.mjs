import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initWalkthrough,STEPS,GUIDE_KEY} from "./walkthrough.mjs";
test("quick guide first visit, navigation, skip, reopen, feature and privacy",()=>{
 class E{constructor(){this.open=false;this.style={};this.events={};this.focusCount=0;}addEventListener(e,f){this.events[e]=f;}click(){this.events.click?.();}focus(){this.focusCount++;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}}
 const source=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 const ids=[...source.matchAll(/id="(walkthrough-[^"]+)"/g)].map(match=>match[1]);
 const map=new Map(ids.map(id=>[id,new E()])), el=s=>map.get("walkthrough-"+s);
 const destinations=[];
 const values=new Map();
 const doc={getElementById:id=>map.get(id),querySelector:selector=>({click(){destinations.push(selector);},focus(){}})};
 const store={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 assert.ok(STEPS.length>=5);
 initWalkthrough(doc,store);
 assert.equal(el("dialog").open,true);assert.equal(el("title").textContent,STEPS[0].title);assert.equal(el("back").disabled,true);
 el("next").click();assert.equal(el("title").textContent,STEPS[1].title);
 el("back").click();assert.equal(el("title").textContent,STEPS[0].title);
 el("skip").click();assert.equal(el("dialog").open,false);assert.deepEqual([...values],[[GUIDE_KEY,"seen"]]);
 initWalkthrough(doc,store);assert.equal(el("dialog").open,false);
 el("open").click();assert.equal(el("dialog").open,true);el("explore").click();
 assert.equal(destinations.at(-1),STEPS[0].selector);assert.equal(el("dialog").open,false);
 el("open").click();for(let i=0;i<STEPS.length;i++)el("next").click();assert.equal(el("dialog").open,false);
 el("open").click();el("dialog").events.cancel({preventDefault(){}});assert.equal(el("dialog").open,false);
});
test("guide still works when browser storage is blocked",()=>{
 const source=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 const elements=new Map([...source.matchAll(/id="(walkthrough-[^"]+)"/g)].map(m=>[m[1],{style:{},open:false,addEventListener(){},focus(){},showModal(){this.open=true},close(){this.open=false}}]));
 const denied={getItem(){throw new Error("blocked")},setItem(){throw new Error("blocked")}};
 const guide=initWalkthrough({getElementById:id=>elements.get(id)},denied);
 assert.equal(elements.get("walkthrough-dialog").open,true);guide.close();assert.equal(elements.get("walkthrough-dialog").open,false);
});

test("HTML entry loads walkthrough and every feature target exists", async()=>{
 const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 assert.match(html,/type="module" src="\.\/walkthrough\.mjs\?v=20261227-r2"/);
 for(const step of STEPS){
  const match=step.selector.match(/\[(.+)\]/);
  assert.ok(match && html.includes(match[1]),step.selector);
 }
 const elements=new Map([...html.matchAll(/id="(walkthrough-[^"]+)"/g)].map(m=>[m[1],{style:{},open:false,addEventListener(){},focus(){},showModal(){this.open=true},close(){this.open=false}}]));
 const doc=Object.getOwnPropertyDescriptor(globalThis,"document"),storage=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
 try{
  Object.defineProperty(globalThis,"document",{value:{getElementById:id=>elements.get(id)},configurable:true});
  Object.defineProperty(globalThis,"localStorage",{value:{getItem:()=>null,setItem(){}},configurable:true});
  await import("./walkthrough.mjs?entry");
  assert.equal(elements.get("walkthrough-dialog").open,true);
  assert.equal(elements.get("walkthrough-title").textContent,STEPS[0].title);
 }finally{
  if(doc)Object.defineProperty(globalThis,"document",doc);else delete globalThis.document;
  if(storage)Object.defineProperty(globalThis,"localStorage",storage);else delete globalThis.localStorage;
 }
});

test("original local illustration and responsive chart layout are wired to the entry",()=>{
 const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 const app=readFileSync(new URL("./app.js",import.meta.url),"utf8");
 const css=readFileSync(new URL("./styles.css",import.meta.url),"utf8");
 const svg=readFileSync(new URL("./dashboard-art.svg",import.meta.url),"utf8");
 assert.match(svg,/<svg[^>]+viewBox=/);
 assert.doesNotMatch(svg,/<image|<script|href=["']https?:/);
 assert.match(html+app,/dashboard-art\.svg/);
 assert.match(html,/https:\/\/github\.com\/Vikram-Pagadala\/[^"\/]+\/discussions/);
 assert.match(css,/\.insights\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:\d+px\)\{[^\n]*\.insights\{grid-template-columns:1fr\}/);
});
