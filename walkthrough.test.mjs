import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initWalkthrough,STEPS,GUIDE_KEY} from "./walkthrough.mjs";
const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
function harness(initial=[]){
 const seen=new Map(initial),targets=new Map(),win={location:{hash:""},setTimeout:f=>f(),addEventListener(){}};
 class E{constructor(){this.open=false;this.style={};this.events={};this.focusCount=0;this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
 addEventListener(e,f){this.events[e]=f}click(){this.events.click?.()}focus(){this.focusCount++}show(){this.open=true}close(){this.open=false;this.events.close?.()}setAttribute(){}scrollIntoView(){this.scrolled=true}contains(){return false}}
 const elements=new Map([...html.matchAll(/id="(walkthrough-[^"]+)"/g)].map(m=>[m[1],new E()]));
 const doc={getElementById:id=>elements.get(id),querySelector:s=>{if(!targets.has(s))targets.set(s,new E());return targets.get(s)}};
 return {el:s=>elements.get("walkthrough-"+s),doc,win,seen,targets,store:{getItem:k=>seen.get(k),setItem:(k,v)=>seen.set(k,v)}};
}
test("non-modal guide follows each real control and never clicks a workflow",()=>{
 const h=harness(),g=initWalkthrough(h.doc,h.store,h.win);
 assert.equal(h.el("dialog").open,true);assert.equal(h.win.location.hash,STEPS[0].route);assert.ok(h.targets.get(STEPS[0].selector).classes.has("guide-spotlight"));
 h.el("next").click();assert.equal(h.win.location.hash,STEPS[1].route);assert.equal(h.targets.get(STEPS[0].selector).classes.size,0);assert.equal(h.targets.get(STEPS[1].selector).scrolled,true);
 h.el("explore").click();assert.equal(h.targets.get(STEPS[1].selector).focusCount,1);assert.equal(h.el("dialog").open,true);
 h.el("back").click();assert.equal(h.win.location.hash,STEPS[0].route);h.el("skip").click();assert.equal(h.el("dialog").open,false);assert.deepEqual([...h.seen],[[GUIDE_KEY,"seen"]]);
 g.open();for(let i=0;i<STEPS.length;i++)h.el("next").click();assert.equal(h.el("dialog").open,false);g.open();h.el("dialog").events.keydown({key:"Escape",preventDefault(){}});assert.equal(h.el("dialog").open,false);
});
test("dismissal and blocked storage",()=>{const h=harness([[GUIDE_KEY,"seen"]]);initWalkthrough(h.doc,h.store,h.win);assert.equal(h.el("dialog").open,false);const p=harness();const g=initWalkthrough(p.doc,{getItem(){throw Error()},setItem(){throw Error()}},p.win);assert.equal(p.el("dialog").open,true);g.close();assert.equal(p.el("dialog").open,false)});
test("entry uses new cache version and actual actionable selectors",()=>{assert.match(html,/walkthrough\.mjs\?v=20261227-guide2/);assert.match(html,/guide\.css\?v=20261227-guide2/);for(const step of STEPS){assert.match(step.selector,/(select|input|button|#new-|#selected-|#study-date|#appointment-type|#filter|#export|a\[href)/);const id=step.selector.match(/^#([\w-]+)/);if(id)assert.ok(html.includes('id="'+id[1]+'"'),step.selector)}});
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
