export const GUIDE_KEY="coursenest-guide-seen-v1";
export const STEPS=[
{title:"Start an enrollment",body:"Click the outlined Create enrollment button to reach the enrollment form. Next guides you through the fields without changing your records.",route:"#overview-heading",selector:".hero a[href='#enrollment']"},
{title:"Choose a learner",body:"Click the outlined Learner selector and choose a sample learner from the directory.",route:"#enrollment",selector:"#new-learner"},
{title:"Choose a course",body:"Open the outlined Course selector. Choose the course this learner should study.",route:"#enrollment",selector:"#new-course"},
{title:"Submit an enrollment",body:"Click the outlined Enroll learner button when you are ready to create a sample enrollment. The guide never submits records for you.",route:"#enrollment",selector:"#enroll-form button[type=submit]"},
{title:"Select an enrollment",body:"Open the outlined Active enrollment selector to choose whose course progress to inspect.",route:"#progress-heading",selector:"#selected-enrollment"},
{title:"Mark lesson progress",body:"Click the outlined lesson checkbox if you want to mark it complete. The dashboard reflects the current sample progress. If no enrollment exists, return to Enroll learner first.",route:"#progress-heading",selector:"#lesson-detail input[type=checkbox]",fallback:"#selected-enrollment"},
{title:"Answer a knowledge check",body:"Choose an answer using the outlined first radio control. Answer all questions and click Score knowledge check when ready; submissions are never automatic.",route:"#quiz",selector:"#quiz-form input[type=radio]",fallback:"#selected-enrollment"},
{title:"Plan a study date",body:"Click the outlined First study date field and choose a date. Then set a recurring interval and save the sample plan when you wish.",route:"#study",selector:"#study-date"},
{title:"Schedule support",body:"Open the outlined Appointment type selector, select a date and time, then submit the local appointment only if desired.",route:"#appointment",selector:"#appointment-type"},
{title:"Find enrollment records",body:"Click the outlined Search enrollments field and enter a sample learner or course name. The matching records appear below.",route:"#registry-heading",selector:"#filter"},
{title:"Reports & exports",body:"Choose the outlined Report type, then Status and From/To dates when available. Enrollment records have no dates. Use Export filtered CSV or Print / Save as PDF for matching rows. Reset filters clears the choices.",route:"#reports",selector:".report-kit select"}
];
/** Action-aware navigation only; user remains in control of every workflow. */
export function initWalkthrough(doc=document,store=globalThis.localStorage,win=globalThis){
 const byId=id=>doc.getElementById(id),dialog=byId("walkthrough-dialog"),opener=byId("walkthrough-open");
 if(!dialog||!opener||typeof dialog.show!=="function")return null;
 let index=0,target=null,returnFocus=opener,active=false;
 const pointer=doc.createElement?.("span");if(pointer){pointer.className="guide-pointer";pointer.hidden=true;pointer.textContent="➜";pointer.setAttribute("aria-hidden","true");doc.body?.append(pointer)}
 const markSeen=()=>{try{store?.setItem(GUIDE_KEY,"seen")}catch{}};
 const clear=()=>{target?.classList?.remove("guide-spotlight");target=null;if(pointer)pointer.hidden=true};
 function place(){if(!target||!pointer||!target.getBoundingClientRect)return;const r=target.getBoundingClientRect();pointer.hidden=r.bottom<60||r.top>win.innerHeight-35;const above=r.left<36;pointer.style.left=Math.max(4,above?r.left+12:r.left-32)+"px";pointer.style.top=Math.max(4,above?r.top-32:r.top+Math.min(r.height/2,24)-16)+"px";pointer.style.transform=above?"rotate(90deg)":"none"}
 function locate(focus=false){clear();if(!active)return;const step=STEPS[index];target=doc.querySelector(step.selector)|| (step.fallback?doc.querySelector(step.fallback):null);if(target){target.classList?.add("guide-spotlight");target.scrollIntoView?.({block:"start",behavior:"auto"});place();if(focus)target.focus?.({preventScroll:true});}}
 function render(){const step=STEPS[index];byId("walkthrough-step").textContent="Quick guide · Step "+(index+1)+" of "+STEPS.length;byId("walkthrough-title").textContent=step.title;byId("walkthrough-body").textContent=step.body;byId("walkthrough-progress").style.width=((index+1)/STEPS.length*100)+"%";byId("walkthrough-back").disabled=index===0;byId("walkthrough-next").textContent=index===STEPS.length-1?"Finish":"Next";if(win.location&&win.location.hash!==step.route)win.location.hash=step.route;(win.setTimeout||setTimeout)(()=>{if(active&&STEPS[index]===step)locate()},30)}
 function open(){if(active)return;index=0;returnFocus=doc.activeElement||opener;active=true;if(!dialog.open)dialog.show();doc.body?.classList.add("guided-tour-active");opener.setAttribute?.("aria-expanded","true");render();byId("walkthrough-next").focus()}
 function close(){if(!active)return;const hadFocus=dialog.contains?.(doc.activeElement);active=false;markSeen();clear();doc.body?.classList.remove("guided-tour-active");opener.setAttribute?.("aria-expanded","false");if(dialog.open)dialog.close();if(hadFocus)returnFocus.focus?.()}
 opener.setAttribute?.("aria-controls","walkthrough-dialog");opener.setAttribute?.("aria-expanded","false");
 opener.addEventListener("click",open);byId("walkthrough-close").addEventListener("click",close);byId("walkthrough-skip").addEventListener("click",close);byId("walkthrough-back").addEventListener("click",()=>{if(index>0){index--;render()}});byId("walkthrough-next").addEventListener("click",()=>{if(index===STEPS.length-1)close();else{index++;render()}});byId("walkthrough-explore").textContent="Locate control";byId("walkthrough-explore").addEventListener("click",()=>locate(true));dialog.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();close()}});dialog.addEventListener("cancel",event=>{event.preventDefault();close()});dialog.addEventListener("close",()=>{if(active)close()});
 win.addEventListener?.("scroll",place,{passive:true});win.addEventListener?.("resize",place);win.addEventListener?.("workspace:close",close);
 let seen=false;try{seen=store?.getItem(GUIDE_KEY)==="seen"}catch{}
 if(!seen){if(doc.body?.dataset?.access==="locked")win.addEventListener?.("workspace:open",open,{once:true});else open()}
 return {open,close};
}
if(typeof document!=="undefined"){let storage;try{storage=globalThis.localStorage}catch{}initWalkthrough(document,storage??null)}
