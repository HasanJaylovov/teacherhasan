const $=id=>document.getElementById(id);let token=localStorage.getItem('th_admin_token')||'',allUsers=[];
async function api(url,opt={}){const headers={'Content-Type':'application/json',...(opt.headers||{})};if(token)headers.Authorization='Bearer '+token;const r=await fetch(url,{...opt,headers});const d=await r.json().catch(()=>({}));if(r.status===401){logout(false);throw Error('Admin sessiyasi tugagan.')}if(!r.ok)throw Error(d.error||'Xatolik');return d}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const money=x=>Number(x||0).toLocaleString('uz-UZ')+' so‘m';
function pill(s){let c=['success','premium','trial'].includes(s)?'ok':['error','failed','blocked'].includes(s)?'bad':'';return `<span class="pill ${c}">${esc(s||'—')}</span>`}
function table(h,rows){if(!rows.length)return '<div class="empty">Hozircha ma’lumot yo‘q.</div>';return `<div class="tablewrap"><table class="table"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
async function login(e){e.preventDefault();$('error').style.display='none';try{const r=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('username').value,password:$('password').value})});const d=await r.json();if(!r.ok)throw Error(d.error||'Kirish xatosi');token=d.token;localStorage.setItem('th_admin_token',token);$('login').classList.add('hidden');$('app').classList.remove('hidden');await load()}catch(e){$('error').textContent=e.message;$('error').style.display='block'}}
async function load(){const d=await api('/api/admin/dashboard'),s=d.stats;$('usersN').textContent=s.users;$('premiumN').textContent=s.premium;$('trialN').textContent=s.trial;$('blockedN').textContent=s.blocked;$('paymentsN').textContent=s.payments;$('revenueN').textContent=money(s.revenue);$('recentPayments').innerHTML=table(['User','Tarif','Summa','Status'],(d.recentPayments||[]).map(p=>`<tr><td>${esc(p.userName||p.userId)}</td><td>${esc(p.plan)}</td><td>${money(p.amount)}</td><td>${pill(p.status)}</td></tr>`));$('recentUsers').innerHTML=table(['Ism','Aloqa','Holat','Muddat'],(d.recentUsers||[]).map(u=>`<tr><td>${esc(u.fullName)}</td><td>${esc(u.email||u.phone||'—')}</td><td>${u.blocked?pill('blocked'):pill(u.subscriptionStatus||'trial')}</td><td>${esc(u.expiresAt||u.trialUntil||'—')}</td></tr>`));await Promise.all([loadUsers(),loadPayments(),loadSpeaking(),loadSettings()])}
async function loadUsers(){const d=await api('/api/admin/users');allUsers=d.users||[];renderUsers(allUsers)}function renderUsers(list){$('usersTable').innerHTML=table(['Ism','Aloqa','Obuna','Muddat','Amal'],list.map(u=>`<tr><td>${esc(u.fullName)}</td><td>${esc(u.email||u.phone||'—')}</td><td>${u.blocked?pill('blocked'):pill(u.subscriptionStatus||'trial')}</td><td>${esc(u.expiresAt||u.trialUntil||'—')}</td><td><div class="user-actions"><button class="action" onclick="blockUser('${esc(u.id)}',${!u.blocked})">${u.blocked?'Unblock':'Block'}</button><select id="premiumMonths-${esc(u.id)}" class="premium-select"><option value="1">1 oy bepul</option><option value="2">2 oy bepul</option><option value="3">3 oy bepul</option></select><button class="action premium-action" onclick="grantPremium('${esc(u.id)}')">⭐ Premium berish</button><button class="action" onclick="resetUserPassword('${esc(u.id)}','${esc(u.fullName)}')">🔑 Parolni yangilash</button></div></td></tr>`))}
async function blockUser(id,blocked){await api('/api/admin/users/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({blocked})});await loadUsers();await load()}
async function grantPremium(id){
    const select=$('premiumMonths-'+id);
    const months=Number(select?.value||1);
    if(![1,2,3].includes(months))return;
    if(!confirm(`${months} oy premiumni bu foydalanuvchiga bepul berasizmi?`))return;
    try{
        await api('/api/admin/users/'+encodeURIComponent(id)+'/premium',{method:'POST',body:JSON.stringify({months})});
        alert(`Premium ${months} oyga bepul faollashtirildi.`);
        await loadUsers();
        await load();
    }catch(e){alert(e.message)}
}
async function resetUserPassword(id,name){
    if(!confirm(name+' foydalanuvchisining parolini yangilaysizmi? Eski parol ishlamay qoladi va barcha qurilmalardagi sessiyalar bekor qilinadi.'))return;
    try{
        const d=await api('/api/admin/users/'+encodeURIComponent(id)+'/reset-password',{method:'POST',body:JSON.stringify({})});
        const message='Yangi vaqtinchalik parol (faqat bir marta ko‘rsatiladi):\\n\\n'+d.temporaryPassword+'\\n\\nFoydalanuvchiga xavfsiz kanal orqali yuboring.';
        try{
            await navigator.clipboard.writeText(d.temporaryPassword);
            alert(message+'\\n\\nParol clipboardga nusxalandi.');
        }catch(_){
            prompt(message,d.temporaryPassword);
        }
    }catch(e){alert(e.message)}
}
async function loadPayments(){const d=await api('/api/admin/payments');$('paymentsTable').innerHTML=table(['Invoice','User','Tarif','Summa','Method','Status','Sana'],(d.payments||[]).map(p=>`<tr><td>${esc(p.invoiceId||'—')}</td><td>${esc(p.userName||p.userId||'—')}</td><td>${esc(p.plan||'—')}</td><td>${money(p.amount)}</td><td>${esc(p.paymentMethod||'—')}</td><td>${pill(p.status)}</td><td>${esc(p.createdAt||'—')}</td></tr>`))}
async function loadSpeaking(){const d=await api('/api/admin/speaking-results');$('speakingTable').innerHTML=table(['User','CEFR','Grammar','Vocabulary','Fluency','Pronunciation','Sana'],(d.results||[]).map(r=>`<tr><td>${esc(r.userName||r.userId||'—')}</td><td><b>${esc(r.cefr||'—')}</b></td><td>${esc(r.grammar??'—')}</td><td>${esc(r.vocabulary??'—')}</td><td>${esc(r.fluency??'—')}</td><td>${esc(r.pronunciation??'—')}</td><td>${esc(r.createdAt||'—')}</td></tr>`))}
async function loadSettings(){const d=await api('/api/admin/settings'),s=d.settings;$('settingsBox').innerHTML=`<div class="cards"><div class="card"><span>MEHMON</span><b>${s.guestMinutes} daqiqa</b></div><div class="card"><span>TRIAL</span><b>${s.trialDays} kun</b></div><div class="card"><span>1 OY</span><b>${money(s.plans.oneMonth)}</b></div><div class="card"><span>2 OY</span><b>${money(s.plans.twoMonths)}</b></div><div class="card"><span>3 OY</span><b>${money(s.plans.threeMonths)}</b></div></div><div class="box"><div class="muted">Hozircha qiymatlar Render Environment Variables orqali olinadi. Multicard ulanganidan keyin payment/subscription boshqaruvi shu yerga to‘liq ulanadi.</div></div>`}
function logout(remote=true){if(remote&&token)fetch('/api/admin/logout',{method:'POST',headers:{Authorization:'Bearer '+token}}).catch(()=>{});token='';localStorage.removeItem('th_admin_token');$('app').classList.add('hidden');$('login').classList.remove('hidden')}
document.addEventListener('DOMContentLoaded',()=>{ $('loginForm').onsubmit=login;$('logout').onclick=()=>logout(true);document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-view]').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$(b.dataset.view).classList.add('active');$('title').textContent=b.textContent.trim()});$('search').oninput=()=>{const q=$('search').value.toLowerCase();renderUsers(allUsers.filter(u=>JSON.stringify(u).toLowerCase().includes(q)))};if(token){$('login').classList.add('hidden');$('app').classList.remove('hidden');load().catch(()=>logout(false))}})
