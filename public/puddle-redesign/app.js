const API_BASE="";
const views=["home","chat","practice","profile"],viewEls=Object.fromEntries(views.map(v=>[v,document.getElementById(v+"View")])),navItems=document.querySelectorAll(".nav-item[data-view]"),messagesEl=document.getElementById("chatMessages"),form=document.getElementById("chatForm"),input=document.getElementById("chatInput"),token=()=>localStorage.getItem("th_auth_token")||"",authHeaders=()=>token()?{Authorization:"Bearer "+token()}:{};
const CHAT_STORAGE_PREFIX="th_puddle_chat_v1";let CHAT_STORAGE_KEY=null,chatIdentityReady=false,identityReadyPromise=Promise.resolve(),accountRefreshVersion=0;
function setChatIdentity(userId){CHAT_STORAGE_KEY=CHAT_STORAGE_PREFIX+"_"+(userId?"user_"+String(userId):"guest");chatIdentityReady=true;restoreChat();}
function persistChat(){if(!chatIdentityReady||!CHAT_STORAGE_KEY)return;try{const items=[...messagesEl.querySelectorAll(".message")].filter(m=>!m.classList.contains("error")).slice(-80).map(m=>({role:m.classList.contains("user")?"user":"assistant",text:m.textContent}));localStorage.setItem(CHAT_STORAGE_KEY,JSON.stringify(items));}catch(e){console.warn("Chat history save failed",e);}}
function restoreChat(){if(!CHAT_STORAGE_KEY)return;messagesEl.innerHTML="";try{const items=JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY)||"[]");if(Array.isArray(items))items.slice(-80).forEach(m=>{if(["user","assistant"].includes(m.role)&&typeof m.text==="string")addMessage(m.role,m.text,"restored");});}catch(e){localStorage.removeItem(CHAT_STORAGE_KEY);}}
function switchView(name){if(!viewEls[name])return;views.forEach(v=>viewEls[v]?.classList.toggle("active",v===name));navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===name));document.getElementById("mobileMenu")?.classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});if(name==="chat"&&!messagesEl.children.length)addMessage("assistant","Assalomu alaykum! 👋 Men Teacher Hasan AI — sizning sun’iy intellekt ustozingizman. Men 8 ta tilni o‘rgata olaman: Uzbek (o‘zbek), English (ingliz), German (nemis), Arabic (arab), Russian (rus), Turkish (turk), Korean (koreys) va Chinese (xitoy). Qaysi tilni o‘rganmoqchisiz? Agar birinchi xabaringizda tilni tanlasangiz, darhol shu tildan boshlaymiz.");}
function addMessage(role,text,extra=""){const d=document.createElement("div");d.className="message "+role+(extra?" "+extra:"");d.textContent=text;messagesEl.appendChild(d);persistChat();messagesEl.scrollIntoView({block:"end",behavior:"smooth"});}
function busy(v){const b=document.getElementById("sendBtn");b.disabled=v;b.textContent=v?"…":"➤";}
async function sendMessage(raw){const message=raw.trim();if(!message||form.dataset.busy==="true")return;form.dataset.busy="true";await identityReadyPromise;addMessage("user",message);input.value="";input.style.height="auto";busy(true);const p=document.createElement("div");p.className="message assistant";p.textContent="Teacher Hasan javob tayyorlamoqda…";messagesEl.appendChild(p);try{const r=await fetch("/api/chat",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json",...authHeaders()},body:JSON.stringify({message})}),d=await r.json().catch(()=>({}));p.remove();if(!r.ok||!d.success)throw Error(d.error||"Javob olishda xatolik.");addMessage("assistant",d.reply||"Javob olinmadi.");}catch(e){p.remove();addMessage("assistant",e.message||"Ulanishda xatolik. Qayta urinib ko‘ring.","error");}finally{form.dataset.busy="false";busy(false);input.focus();}}
async function account(){
    const requestVersion=++accountRefreshVersion;
    try{
        const r=await fetch("/api/me",{credentials:"same-origin",headers:authHeaders()});
        const payload=await r.json().catch(()=>({}));
        const d=payload&&typeof payload==="object"?payload:{};
        if(requestVersion!==accountRefreshVersion)return;
        const u=d.user;
        const authenticated=r.status!==401&&d.authenticated===true;

        // A 401 or the documented { authenticated:false } response means the session is invalid.
        if(r.status===401||(r.ok&&d.authenticated===false)){
            if(token())localStorage.removeItem("th_auth_token");
            setChatIdentity(null);
        }else{
            // Do not treat a temporary API failure or malformed response as a guest session:
            // that could store a signed-in learner's chat under the shared guest key.
            if(!r.ok)throw Error("Account status unavailable: "+r.status);
            if(typeof d.authenticated!=="boolean")throw Error("Account API returned an invalid authentication status.");
            if(authenticated&&(!u||u.id==null))throw Error("Authenticated account response is missing a user id.");
            setChatIdentity(authenticated?u.id:null);
        }

        const access=d.access||{};
        const mode=authenticated?(access.mode||"unknown"):((r.status===401||d.authenticated===false)?"guest":"unknown");
        const card=document.getElementById("accountAccessCard");
        if(card){
            const title=document.getElementById("accessTitle"),sub=document.getElementById("accessSubtitle"),badge=document.getElementById("accessBadge"),info=document.getElementById("accessInfo"),bar=document.getElementById("accessProgress");
            if(mode==="premium"){title.textContent="Premium faol";sub.textContent=access.plan||"Premium obuna";badge.textContent="PREMIUM";bar.style.width="100%";info.textContent="Barcha premium imkoniyatlar";}
            else if(mode==="trial"){title.textContent="Bepul sinov";sub.textContent="Trial faol";badge.textContent="TRIAL";bar.style.width="35%";info.textContent=access.until?"Sinov muddati: "+new Date(access.until).toLocaleDateString():"Bepul sinov faol";}
            else if(mode==="guest"){title.textContent="Mehmon rejimi";sub.textContent="Cheklangan foydalanish";badge.textContent="GUEST";bar.style.width="10%";info.textContent="To‘liq imkoniyatlar uchun hisob yarating";}
            else if(mode==="blocked"){title.textContent="Hisob bloklangan";sub.textContent="Kirish cheklangan";badge.textContent="BLOCKED";bar.style.width="0%";info.textContent="Hisob holatini aniqlashtirish uchun admin bilan bog‘laning";}
            else if(mode==="expired"){title.textContent="Obuna muddati tugagan";sub.textContent="Trial yoki Premium faol emas";badge.textContent="EXPIRED";bar.style.width="0%";info.textContent="Davom etish uchun Premium tarifni tanlang";}
            else{title.textContent="Holat aniqlanmadi";sub.textContent="API obuna ma’lumotini bermadi";badge.textContent="UNKNOWN";bar.style.width="0%";info.textContent="Tarif faolligini tasdiqlab bo‘lmadi";}
        }
        if(authenticated&&u){
            document.getElementById("learnerName").textContent=u.fullName||"O‘quvchi";
            document.getElementById("profileName").textContent=u.fullName||"O‘quvchi";
            document.getElementById("profileEmail").textContent=u.email||"";
            document.getElementById("menuLogin").hidden=true;
            document.getElementById("menuRegister").hidden=true;
            document.getElementById("menuLogout").style.display="block";
            document.getElementById("homeLogin").style.display="none";
        }else{
            document.getElementById("learnerName").textContent="Til o‘rganuvchi!";
            document.getElementById("profileName").textContent="Til o‘rganuvchi!";
            document.getElementById("profileEmail").textContent="Hisobingizga kiring";
            document.getElementById("menuLogin").hidden=false;
            document.getElementById("menuRegister").hidden=false;
            document.getElementById("menuLogout").style.display="none";
            document.getElementById("homeLogin").style.display="";
        }
    }catch(e){
        if(requestVersion!==accountRefreshVersion)return;
        chatIdentityReady=false;
        CHAT_STORAGE_KEY=null;
        console.warn("Account status:",e);
        const title=document.getElementById("accessTitle");
        if(title)title.textContent="Ulanish vaqtincha mavjud emas";
        const sub=document.getElementById("accessSubtitle");
        if(sub)sub.textContent="API bilan bog‘lanib bo‘lmadi";
    }
}
async function logout(){try{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:authHeaders()});}catch{}localStorage.removeItem("th_auth_token");if(CHAT_STORAGE_KEY)localStorage.removeItem(CHAT_STORAGE_KEY);location.href="./index.html";}
document.addEventListener("click",e=>{const t=e.target.closest("[data-view]");if(t){e.preventDefault();switchView(t.dataset.view);}const p=e.target.closest("[data-prompt]");if(p){switchView("chat");input.value=p.dataset.prompt;input.focus();}});
form.addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value);});input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,120)+"px";});
document.getElementById("clearChat").addEventListener("click",()=>{messagesEl.innerHTML="";if(CHAT_STORAGE_KEY)localStorage.removeItem(CHAT_STORAGE_KEY);switchView("chat");});document.getElementById("voiceShortcut").addEventListener("click",()=>location.href="./voice.html");document.getElementById("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("th_theme",document.body.classList.contains("dark")?"dark":"light");});if(localStorage.getItem("th_theme")==="dark")document.body.classList.add("dark");document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mobileMenu").classList.toggle("open"));document.getElementById("menuLogout").addEventListener("click",logout);identityReadyPromise=account().catch(()=>{chatIdentityReady=false;CHAT_STORAGE_KEY=null;});window.addEventListener("storage",event=>{if(event.key!=="th_auth_token")return;identityReadyPromise=account().catch(()=>{chatIdentityReady=false;CHAT_STORAGE_KEY=null;});});if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));