export const GUIDE_KEY="coursenest-guide-seen-v1";
export const STEPS=[
  {
    "title": "Welcome to CourseNest",
    "body": "Use the workspace overview and ten workflow links to browse course catalog, learner directory, enrollment, lesson progress, knowledge checks and reports.",
    "selector": "nav [href=\"#overview-heading\"]"
  },
  {
    "title": "Explore the course catalog",
    "body": "Choose a sample course to learn which lessons are included. The learner directory lists sample learners and study tracks; the workspace uses public sample access.",
    "selector": "nav [href=\"#catalog-heading\"]"
  },
  {
    "title": "Enroll a learner",
    "body": "Use Enroll learners to select a sample learner and course, then click Enroll learner. Existing enrollments can be selected in the progress area.",
    "selector": "nav [href=\"#enrollment\"]"
  },
  {
    "title": "Track lesson progress",
    "body": "Select an active enrollment, mark lesson checkboxes complete, and observe the progress change in the dashboard and enrollment registry.",
    "selector": "nav [href=\"#progress-heading\"]"
  },
  {
    "title": "Practice and inspect results",
    "body": "Answer the three sample Knowledge check questions and score the check. Quiz results retain submitted scores including retakes; these are practice results, not formal credentials.",
    "selector": "nav [href=\"#quiz\"]"
  },
  {
    "title": "Plan study routines",
    "body": "Choose a first study date and repeat interval in Study plans, then save. Record a study session manually when due to move the next date; no notifications are sent.",
    "selector": "nav [href=\"#study\"]"
  },
  {
    "title": "Filter records and export",
    "body": "Use Enrollment registry to search by learner or course, then open Learning reports to see local activity and download filtered CSV. Reset sample records restores sample records.",
    "selector": "nav [href=\"#reports\"]"
  }
];

/** Stores only whether this quick guide has been dismissed. No personal information. */
export function initWalkthrough(doc=document, store=globalThis.localStorage) {
  const byId=id=>doc.getElementById(id);
  const dialog=byId("walkthrough-dialog"), opener=byId("walkthrough-open");
  if(!dialog || !opener || typeof dialog.showModal!=="function") return null;
  let index=0,returnFocus=opener;
  const markSeen=()=>{try{store?.setItem(GUIDE_KEY,"seen");}catch{/* optional browser storage */}};
  const render=()=>{
    const step=STEPS[index];
    byId("walkthrough-step").textContent=`Quick guide · Step ${index+1} of ${STEPS.length}`;
    byId("walkthrough-title").textContent=step.title;
    byId("walkthrough-body").textContent=step.body;
    byId("walkthrough-progress").style.width=`${(index+1)/STEPS.length*100}%`;
    byId("walkthrough-back").disabled=index===0;
    byId("walkthrough-next").textContent=index===STEPS.length-1?"Finish":"Next";
  };
  const open=()=>{index=0;returnFocus=opener;render();if(!dialog.open)dialog.showModal();byId("walkthrough-next").focus();};
  const close=()=>{markSeen();if(dialog.open)dialog.close();};
  opener.addEventListener("click",open);
  byId("walkthrough-close").addEventListener("click",close);
  byId("walkthrough-skip").addEventListener("click",close);
  byId("walkthrough-back").addEventListener("click",()=>{if(index>0){index--;render();}});
  byId("walkthrough-next").addEventListener("click",()=>{if(index===STEPS.length-1){close();return;}index++;render();});
  byId("walkthrough-explore").addEventListener("click",()=>{
    const target=doc.querySelector(STEPS[index].selector);
    if(target)returnFocus=target;
    close();
    if(target){target.click();target.focus();}
  });
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("close",()=>{markSeen();returnFocus.focus();});
  let seen=false;try{seen=store?.getItem(GUIDE_KEY)==="seen";}catch{/* still open for current visit */}
  if(!seen){if(doc.body?.dataset?.access==="locked")globalThis.addEventListener("workspace:open",open,{once:true});else open();}
  if(doc.body?.dataset)globalThis.addEventListener("workspace:close",()=>{if(dialog.open)close();});
  return {open,close};
}
if(typeof document!=="undefined"){
  let storage;try{storage=globalThis.localStorage;}catch{/* optional */}
  initWalkthrough(document,storage??null);
}
