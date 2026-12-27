/* Local-only sample appointment planner. */
(function(root){
"use strict";
const TYPES=["Study support","Mentoring","Course planning"], TIMES=["09:00","11:00","14:00","16:00"], KEY="coursenest-appointments-v1";
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
function validDate(date){if(typeof date!=="string"||!datePattern.test(date))return false;const parsed=new Date(date+"T00:00:00Z");return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;}
function validRecord(r){return r&&TYPES.includes(r.type)&&TIMES.includes(r.time)&&validDate(r.date);}
function add(records,entry,today){if(!validRecord(entry)||entry.date<today)throw new Error("Choose a valid date today or later and an available session.");if(records.some(r=>r.date===entry.date&&r.time===entry.time))throw new Error("This time is already scheduled.");return [...records,{type:entry.type,date:entry.date,time:entry.time}].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));}
function remove(records,date,time){return records.filter(r=>r.date!==date||r.time!==time);}
if(typeof module!=="undefined")module.exports={add,remove,validDate};
if(!root.document)return;
const doc=root.document,el=id=>doc.getElementById(id),list=el("appointment-list"),form=el("appointment-form"),message=el("appointment-message");
function day(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
let records=[];try{const data=JSON.parse(root.localStorage.getItem(KEY)||"[]");if(Array.isArray(data))records=data.filter(validRecord);}catch{}
function persist(){try{root.localStorage.setItem(KEY,JSON.stringify(records));}catch{}}
function render(){list.replaceChildren();if(!records.length){const li=doc.createElement("li");li.textContent="No sessions scheduled yet.";list.append(li);}for(const r of records){const li=doc.createElement("li"),title=doc.createElement("strong"),detail=doc.createElement("span"),button=doc.createElement("button");title.textContent=r.type;detail.textContent=r.date+" · "+r.time;button.type="button";button.className="secondary";button.textContent="Cancel session";button.addEventListener("click",()=>{records=remove(records,r.date,r.time);persist();render();message.textContent="Session cancelled.";});li.append(title,detail,button);list.append(li);}}
el("appointment-date").min=day();el("appointment-date").value=day();
form.addEventListener("submit",e=>{e.preventDefault();try{records=add(records,{type:el("appointment-type").value,date:el("appointment-date").value,time:el("appointment-time").value},day());persist();render();message.textContent="Session scheduled locally.";}catch(err){message.textContent=err.message;}});
root.addEventListener("workspace:reset",()=>{records=[];persist();render();message.textContent="";});
render();
})(typeof window!=="undefined"?window:globalThis);
