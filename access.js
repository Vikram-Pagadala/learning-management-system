/* Public local workspace entry. No server-side authentication. */
(()=>{
 "use strict";
 const EMAIL='admin@coursenest.com', PASSWORD="Admin#9999", SESSION='learning-management-system-workspace-open-v1';
 const el=id=>document.getElementById(id), home=el("access-home"), workspace=el("access-workspace");
 const password=el("access-password"), toggle=el("access-password-toggle"), success=el("access-success");
 let successTimer;
 function setPasswordVisible(visible){password.type=visible?"text":"password";if(toggle){toggle.textContent=visible?"Hide":"Show";toggle.setAttribute?.("aria-label",visible?"Hide password":"Show password")}}
 toggle?.addEventListener("click",()=>setPasswordVisible(password.type!=="text"));
 function clearSuccess(){if(successTimer!==undefined)globalThis.clearTimeout?.(successTimer);successTimer=undefined;if(!success)return;success.hidden=true;success.textContent="";globalThis.PortfolioMotion?.reset(success)}
 function confirmOpen(){clearSuccess();if(!success)return;success.hidden=false;success.textContent="Sample workspace opened";globalThis.PortfolioMotion?.feedback(success,"success");if(typeof globalThis.setTimeout==="function")successTimer=globalThis.setTimeout(clearSuccess,4000)}
 function open(focus=true){document.body.dataset.access="open";try{sessionStorage.setItem(SESSION,"1");}catch{}window.dispatchEvent(new Event("workspace:open"));if(focus){window.scrollTo(0,0);el("access-logout").focus();}}
 function close(){clearSuccess();setPasswordVisible(false);window.dispatchEvent(new Event("workspace:close"));document.body.dataset.access="locked";try{sessionStorage.removeItem(SESSION);}catch{}el("access-form").reset();el("access-message").textContent="";window.scrollTo(0,0);el("access-email").focus();}
 el("access-fill").addEventListener("click",()=>{el("access-email").value=EMAIL;el("access-password").value=PASSWORD;setPasswordVisible(false);el("access-message").textContent="";el("access-email").focus();});
 el("access-form").addEventListener("submit",event=>{event.preventDefault();if(el("access-email").value.trim().toLowerCase()===EMAIL && el("access-password").value===PASSWORD){el("access-password").value="";el("access-message").textContent="";setPasswordVisible(false);open();confirmOpen();}else{el("access-password").value="";setPasswordVisible(false);el("access-message").textContent="Enter the public workspace account or select Fill account details.";globalThis.PortfolioMotion?.feedback(el("access-message"),"error");el("access-password").focus();}});
 el("access-logout").addEventListener("click",close);
 try{if(sessionStorage.getItem(SESSION)==="1")open(false);}catch{}
})();
