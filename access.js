/* Public local workspace entry. No server-side authentication. */
(()=>{
 "use strict";
 const EMAIL='admin@coursenest.com', PASSWORD="Admin#9999", SESSION='learning-management-system-workspace-open-v1';
 const el=id=>document.getElementById(id), home=el("access-home"), workspace=el("access-workspace");
 function open(focus=true){document.body.dataset.access="open";try{sessionStorage.setItem(SESSION,"1");}catch{}window.dispatchEvent(new Event("workspace:open"));if(focus){window.scrollTo(0,0);el("access-logout").focus();}}
 function close(){window.dispatchEvent(new Event("workspace:close"));document.body.dataset.access="locked";try{sessionStorage.removeItem(SESSION);}catch{}el("access-form").reset();el("access-message").textContent="";window.scrollTo(0,0);el("access-email").focus();}
 el("access-fill").addEventListener("click",()=>{el("access-email").value=EMAIL;el("access-password").value=PASSWORD;el("access-email").focus();});
 el("access-form").addEventListener("submit",event=>{event.preventDefault();if(el("access-email").value.trim().toLowerCase()===EMAIL && el("access-password").value===PASSWORD){el("access-password").value="";el("access-message").textContent="";open();}else{el("access-password").value="";el("access-message").textContent="Enter the public workspace account or select Use public workspace account.";globalThis.PortfolioMotion?.feedback(el("access-message"),"error");el("access-password").focus();}});
 el("access-logout").addEventListener("click",close);
 try{if(sessionStorage.getItem(SESSION)==="1")open(false);}catch{}
})();
