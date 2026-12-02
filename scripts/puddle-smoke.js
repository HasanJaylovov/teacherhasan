import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.join(process.cwd(), "public/puddle-redesign");
const publicRoot = path.join(process.cwd(), "public");
const read = file => fs.readFileSync(path.join(process.cwd(), file), "utf8");

const required = [
    "index.html", "styles.css", "app.js", "manifest.json", "sw.js",
    "reading.html", "listening.html", "english-practice.html",
    "cefr-assessment.html", "video-lessons.html", "voice.html"
];
for (const file of required) {
    const fullPath = path.join(root, file);
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).size) {
        throw Error("Missing/empty PWA asset: " + file);
    }
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "app.js"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const videoLessons = fs.readFileSync(path.join(root, "video-lessons.html"), "utf8");
const voicePage = fs.readFileSync(path.join(root, "voice.html"), "utf8");
const reading = fs.readFileSync(path.join(root, "reading.html"), "utf8");
const listening = fs.readFileSync(path.join(root, "listening.html"), "utf8");
const practice = fs.readFileSync(path.join(root, "english-practice.html"), "utf8");
const cefr = fs.readFileSync(path.join(root, "cefr-assessment.html"), "utf8");
const legacyVoice = read("public/app.js");
const legacyServer = read("server.js");
const legacyAuth = read("public/auth.js");
const legacyAdmin = read("public/admin.js");
const legacyAdminHtml = read("public/admin.html");
const legacyProfile = read("public/profile.html");
const legacyLogin = read("public/login.html");
const legacyRegister = read("public/register.html");
const speaking = read("public/speaking-exam.html");

const mustHaveIds = [
    "homeView", "chatView", "practiceView", "profileView",
    "chatMessages", "chatForm", "chatInput", "sendBtn",
    "accountAccessCard", "learnerName", "profileName", "profileEmail",
    "accessTitle", "accessBadge", "accessProgress", "menuToggle",
    "themeToggle", "menuLogout", "clearChat", "voiceShortcut"
];
for (const id of mustHaveIds) {
    if (!html.includes('id="' + id + '"')) throw Error("Required PWA UI id missing: " + id);
}
const localizedLabels = [
    "AI yordamida til o‘rganish", "O‘RGANISH", "Bosh sahifa", "Til o‘rganuvchi!",
    "AI TIL HAMROHI", "8 TIL · 1 AI", "O‘rganish yo‘li", "Mashqlarni tanlang",
    "Tabiiy suhbat va o‘rganish", "AI ustoz bilan gaplashing", "AI ustoz bilan gaplashish", "Grammatika va lug‘at",
    "Darajangizni tekshiring", "Hisob va yutuqlar", "Mening profilim", "Boshqa mashqlar",
    "Keling, til o‘rganamiz! ✨", "O‘zlashtirish", "Sertifikatlar", "Premium obuna",
    "Profilni ochish ↗", "AI til ustoz", "Xabaringizni yozing...",
    "Grammatika qoidalarini mashq qiling", "Yangi so‘zlarni o‘rganing va takrorlang",
    "Matn va hikoyalarni o‘qing", "Tinglang va tushunishni tekshiring",
    "AI imtihonchi bilan mashq qiling", "QAYTA XUSH KELIBSIZ 👋",
    "Natijalar ↗", "Present Simple mashqi", "Kunlik lug‘at", "Speaking mashqi",
    "Online · Yordamga tayyor", "KO‘NIKMALAR", "HISOB"
];
for (const label of localizedLabels) {
    if (!html.includes(label)) throw Error("Uzbek UI label missing: " + label);
}
const outdatedLabels = [
    "English learning companion", "LEARN", "Dashboard", "English learner!",
    "AI LANGUAGE PARTNER", "ONE AI · EIGHT LANGUAGES", "Learning path",
    "Explore learning", "Chat & learn naturally", "Speak with your tutor",
    "Grammar & vocabulary", "Check your level", "Account & achievements",
    "My Profile", "More to explore", "Let's learn a language! ✨",
    "My Progress", "Certificates", "Premium membership", "Open account profile ↗",
    "AI English Teacher", "Write your message...", "Practice structures and rules",
    "Learn and review new words", "Read short stories and texts",
    "Listen and test comprehension", "Practice with AI examiner",
    "WELCOME BACK 👋", "Progress ↗", "Present Simple practice",
    "Daily vocabulary", "Speaking practice", "Online · Ready to help", "SKILLS", "ACCOUNT"
];
for (const label of outdatedLabels) {
    if (html.includes(label)) throw Error("Outdated English dashboard label remains: " + label);
}
if (html.includes("AI bilan suhbat bilan gaplashish")) throw Error("Duplicated Uzbek CTA wording remains");
for (const route of ["/api/chat", "/api/me", "/api/auth/logout"]) {
    if (!js.includes(route)) throw Error("PWA API integration missing: " + route);
}
for (const localPage of [
    "./english-practice.html", "./cefr-assessment.html", "./video-lessons.html",
    "./reading.html", "./listening.html"
]) {
    if (!html.includes('href="' + localPage + '"')) throw Error("PWA local link missing: " + localPage);
    if (!fs.existsSync(path.join(root, localPage))) throw Error("PWA local target missing: " + localPage);
}
for (const feature of ["th_auth_token", "Authorization", "data-prompt", "serviceWorker.register"]) {
    if (!js.includes(feature)) throw Error("PWA behavior missing: " + feature);
}
if (!js.includes("r.status===401||(r.ok&&d.authenticated===false)") ||
    !js.includes('localStorage.removeItem("th_auth_token")')) {
    throw Error("PWA must clear an expired learner token when /api/me reports an unauthenticated session");
}
if (!js.includes('typeof d.authenticated!=="boolean"') ||
    !js.includes('if(!r.ok)throw Error("Account status unavailable: "+r.status)') ||
    !js.includes("chatIdentityReady=false;") ||
    !js.includes("CHAT_STORAGE_KEY=null;")) {
    throw Error("PWA must preserve learner identity and avoid shared guest chat storage when /api/me is unavailable or malformed");
}
if (!js.includes('((r.status===401||d.authenticated===false)?"guest":"unknown")')) {
    throw Error("PWA should display guest access when /api/me confirms an unauthenticated session");
}
if (!js.includes('else if(mode==="blocked")') || !js.includes('badge.textContent="BLOCKED"') ||
    !js.includes('else if(mode==="expired")') || !js.includes('badge.textContent="EXPIRED"')) {
    throw Error("PWA account access card must distinguish blocked and expired API access states");
}
if (!js.includes("Teacher Hasan javob tayyorlamoqda…")) {
    throw Error("Chat loading state should be localized into Uzbek");
}
if (/Upper Intermediate.{0,30}75%|75%.{0,30}Upper Intermediate/.test(html)) {
    throw Error("Found demo learner progress on the homepage");
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
if (!manifest.name || !manifest.start_url || !manifest.icons?.length) throw Error("PWA manifest incomplete");
if (!sw.includes('const CACHE_PREFIX = "teacherhasan-puddle-redesign-"') ||
    !sw.includes('const CACHE = CACHE_PREFIX + "v1"') ||
    !sw.includes('new Set(["teacherhasan-puddle-v3"])') ||
    !sw.includes("key.startsWith(CACHE_PREFIX)") ||
    !sw.includes("OWNED_LEGACY_CACHES.has(key)") ||
    !sw.includes('url.pathname.startsWith("/api/")') ||
    !sw.includes("url.search") || !sw.includes("APP_PATHS.has(url.pathname)")) {
    throw Error("PWA service worker must isolate its cache namespace and exclude API/query routes");
}

// Execute the real activate handler against multiple same-origin cache namespaces.
// The redesign may remove its own old cache, but must preserve the separate /puddle app cache.
const activationHandlers = new Map();
const deletedCacheNames = [];
const existingCacheNames = [
    "teacherhasan-puddle-v1",
    "teacherhasan-puddle-v3",
    "teacherhasan-puddle-redesign-v0",
    "teacherhasan-puddle-redesign-v1",
    "another-app-cache"
];
const swSelf = {
    registration: { scope: "https://puddle.test/puddle-redesign/" },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (name, handler) => activationHandlers.set(name, handler)
};
const swContext = {
    self: swSelf,
    caches: {
        keys: async () => existingCacheNames,
        delete: async name => { deletedCacheNames.push(name); return true; },
        open: async () => ({ addAll: async () => {} })
    },
    URL,
    Set,
    Promise,
    location: { origin: "https://puddle.test" }
};
vm.runInNewContext(sw, swContext, { filename: "public/puddle-redesign/sw.js" });
let activationPromise;
activationHandlers.get("activate")({ waitUntil: promise => { activationPromise = promise; } });
await activationPromise;
const expectedDeletedCaches = ["teacherhasan-puddle-v3", "teacherhasan-puddle-redesign-v0"].sort();
if (JSON.stringify(deletedCacheNames.sort()) !== JSON.stringify(expectedDeletedCaches)) {
    throw Error("PWA activation deleted a cache outside its own namespace: " + deletedCacheNames.join(", "));
}

// Route compatibility with the existing site pages and Express route.
const routes = [
    { href: "./voice.html", file: "puddle-redesign/voice.html", label: "Voice AI" },
    { href: "/speaking-exam.html", file: "speaking-exam.html", label: "Speaking Exam" },
    { href: "/profile.html?returnTo=%2Fpuddle-redesign%2F", file: "profile.html", label: "Profile" },
    { href: "/profile.html?returnTo=%2Fpuddle-redesign%2F", file: "profile.html", label: "Premium subscription" },
    { href: "/login.html?returnTo=%2Fpuddle-redesign%2F", file: "login.html", label: "Login" },
    { href: "/register.html?returnTo=%2Fpuddle-redesign%2F", file: "register.html", label: "Register" },
    { href: "/admin", file: "admin.html", label: "Admin" }
];
for (const route of routes) {
    if (!html.includes('href="' + route.href + '"')) throw Error("Homepage route link missing: " + route.label);
    if (!fs.existsSync(path.join(publicRoot, route.file))) throw Error("Legacy route file missing: " + route.file);
}
if (!legacyServer.includes('"/admin"') || !legacyServer.includes('"admin.html"')) {
    throw Error("Express admin route does not point to admin.html");
}

// Login/register response contract: both endpoints return success, token, user and access.
for (const endpoint of ["/api/auth/register", "/api/auth/login"]) {
    const start = legacyServer.indexOf('"' + endpoint + '"');
    if (start < 0) throw Error("Legacy auth endpoint missing: " + endpoint);
    const next = legacyServer.indexOf("app.post(", start + endpoint.length);
    const section = legacyServer.slice(start, next < 0 ? start + 5000 : next);
    for (const key of ["success:", "token", "user:", "access:"]) {
        if (!section.includes(key)) throw Error(endpoint + " response missing " + key);
    }
}
for (const endpoint of ["/api/auth/login", "/api/auth/register", "/api/me", "/api/auth/logout"]) {
    if (!legacyAuth.includes(endpoint)) throw Error("Auth client route missing: " + endpoint);
}
const meRouteStart = legacyServer.indexOf('"/api/me"');
const guestRouteStart = legacyServer.indexOf('"/api/guest/start"', meRouteStart);
const meRouteSection = legacyServer.slice(meRouteStart, guestRouteStart);
if (meRouteStart < 0 || !/authenticated:\s*false/.test(meRouteSection) ||
    !/authenticated:\s*true/.test(meRouteSection)) {
    throw Error("/api/me must return an explicit authenticated boolean for guest and signed-in sessions");
}
for (const field of ["userAccess(", "id:", "fullName:", "email:", "phone:", "createdAt:", "access"]) {
    if (!meRouteSection.includes(field)) throw Error("/api/me authenticated response missing " + field);
}
if (!js.includes('fetch("/api/me"') || !js.includes("headers:authHeaders()") ||
    !js.includes("d.authenticated===true")) {
    throw Error("PWA account lookup must send the learner Bearer token and consume /api/me.authenticated");
}

const learnerLogoutStart = legacyServer.indexOf('"/api/auth/logout"');
const learnerLogoutSection = legacyServer.slice(learnerLogoutStart, meRouteStart);
for (const field of ["req.headers.authorization", 'req.headers["x-auth-token"]', "userSessions.delete(", "success: true"]) {
    if (!learnerLogoutSection.includes(field)) throw Error("Learner logout API contract missing " + field);
}
if (!js.includes('fetch("/api/auth/logout"') || !js.includes("headers:authHeaders()")) {
    throw Error("PWA logout must revoke the current learner session using its Bearer token");
}
if (!legacyAuth.includes("function getAuthSwitchUrl(path)") ||
    !legacyAuth.includes('switchLink.href = getAuthSwitchUrl(loginForm ? "/register.html" : "/login.html")')) {
    throw Error("Login/register switching must preserve a validated PWA returnTo path");
}
if (!legacyAuth.includes('const AUTH_TOKEN_KEY = "th_auth_token"') ||
    !legacyAuth.includes("setAuthToken(data.token)") ||
    !legacyAuth.includes("clearAuthToken()") ||
    !legacyAuth.includes("Authorization")) {
    throw Error("Login/register/profile/logout token behavior incomplete");
}
if (!legacyAuth.includes("getSafeReturnTo") || !legacyAuth.includes("new URL(target, location.origin)") ||
    !legacyAuth.includes("target.startsWith(\"//\")") || !legacyAuth.includes("url.origin === location.origin") || !legacyAuth.includes('"/login.html?returnTo="')) {
    throw Error("Safe returnTo behavior missing from legacy auth flow");
}
if (!legacyAuth.includes("function getCurrentPagePath()") ||
    !legacyAuth.includes("function redirectToLoginForCurrentPage()") ||
    !legacyAuth.includes("error.status = response.status") ||
    !legacyAuth.includes("error.status === 401")) {
    throw Error("Profile login return path or transient-error handling missing");
}
if (!html.includes('href="/profile.html?returnTo=%2Fpuddle-redesign%2F"') ||
    html.includes('href="/offer.html"') || !html.includes("Maxfiylik siyosati")) {
    throw Error("Premium/profile routes or localized privacy link are incorrect");
}
if (!legacyProfile.includes('href="/payment.html"') ||
    !fs.existsSync(path.join(publicRoot, "payment.html"))) {
    throw Error("Premium purchase route must resolve to the existing payment page");
}
if (!js.includes('location.href="./index.html"')) throw Error("PWA logout must return to redesigned home");
if (!legacyProfile.includes('id="profile"') || !legacyProfile.includes('id="logout"')) {
    throw Error("Profile page auth hooks missing");
}
if (!legacyLogin.includes('id="loginForm"') || !legacyRegister.includes('id="registerForm"') ||
    !legacyRegister.includes('id="legalConsent"')) {
    throw Error("Login/register page form hooks missing");
}

// Live Voice AI: verify the client consumes the actual ephemeral-token response.
const liveTokenStart = legacyServer.indexOf('"/api/live-token"');
const speakingApiStart = legacyServer.indexOf('"/api/speaking/upload"');
const liveTokenSection = legacyServer.slice(liveTokenStart, speakingApiStart);
for (const feature of [
    'fetch("/api/live-token"', "client.live.connect", "tokenData.token", "tokenData.model"
]) {
    if (!legacyVoice.includes(feature)) throw Error("Voice AI client integration missing: " + feature);
}
for (const field of ["token:", "model:", "learner:", "access:"]) {
    if (!liveTokenSection.includes(field)) throw Error("Live-token API response missing: " + field);
}

// Learner sessions remain Bearer-token based; the admin cookie is deliberately separate.
const learnerAuthStart = legacyServer.indexOf("async function getAuthenticatedUser");
const learnerAuthSection = legacyServer.slice(learnerAuthStart, learnerAuthStart + 1100);
for (const feature of ["req.headers.authorization", "userSessions.get(token)", 'req.headers["x-auth-token"]']) {
    if (!learnerAuthSection.includes(feature)) throw Error("Legacy learner Bearer-token authentication missing " + feature);
}
if (!legacyServer.includes("userSessions.delete(") || !legacyAuth.includes('setAuthToken(data.token)')) {
    throw Error("Learner login/logout token lifecycle is incomplete");
}

// Speaking Exam is a real upload/evaluation integration, not a static mock.
const chatEndpointStart = legacyServer.indexOf('"/api/chat"', speakingApiStart);
const speakingApiSection = legacyServer.slice(speakingApiStart, chatEndpointStart);
const voiceMemoryStart = legacyServer.indexOf('"/api/learner/voice-memory"', chatEndpointStart);
const chatRouteSection = legacyServer.slice(chatEndpointStart, voiceMemoryStart);
if (chatEndpointStart < 0 || !/success:\s*true/.test(chatRouteSection) ||
    !/reply/.test(chatRouteSection)) {
    throw Error("/api/chat must return the documented success/reply payload");
}
if (!js.includes('fetch("/api/chat"') || !js.includes("d.reply||") || !js.includes("!d.success")) {
    throw Error("PWA chat client must consume the actual /api/chat success/reply response");
}
if (!speaking.includes("/api/speaking/upload") || !speaking.includes("data.evaluated") ||
    !speaking.includes("data.evaluation") || !speaking.includes("evaluations.push")) {
    throw Error("Speaking Exam client must require real evaluation data");
}
if (!speaking.includes('headers:{Authorization:"Bearer "+token}')) {
    throw Error("Speaking audio upload must send the active learner Bearer token");
}
if (!speaking.includes('fetch("/api/me"') ||
    !speaking.includes('headers:{Authorization:"Bearer "+token}') ||
    !speaking.includes("data.authenticated===false") ||
    !speaking.includes('localStorage.removeItem("th_auth_token")') ||
    !speaking.includes("encodeURIComponent(returnTo)")) {
    throw Error("Speaking Exam must validate the learner session before recording and return expired sessions to login");
}
if (!speakingApiSection.includes("evaluated: true") || !speakingApiSection.includes("evaluation")) {
    throw Error("Speaking Exam server response contract missing");
}
if (!speaking.includes('id="retryEvaluationBtn"') ||
    !speaking.includes("for(let i=evaluations.length;i<recordings.length;i++)") ||
    !speaking.includes("Muvaffaqiyatli tahlil qilingan javoblar saqlandi")) {
    throw Error("Speaking Exam must retain recordings and retry only unanswered AI evaluations");
}
// Saved Speaking history: verify the actual GET response shape used by the PWA profile.
const speakingSaveStart = legacyServer.indexOf('app.post("/api/speaking/results"');
if (speakingSaveStart < 0) throw Error("Speaking result save API route missing");
const speakingHistoryStart = legacyServer.indexOf('app.get("/api/speaking/results"', speakingSaveStart);
if (speakingHistoryStart < 0) throw Error("Speaking result history API route missing");
const speakingSaveSection = legacyServer.slice(speakingSaveStart, speakingHistoryStart);
for (const field of ["success: true", "saved: true", "resultId: saved.rows[0].id", "createdAt: saved.rows[0].created_at"]) {
    if (!speakingSaveSection.includes(field)) throw Error("Speaking result save response field missing: " + field);
}
if (speakingHistoryStart < 0) throw Error("Speaking result history API route missing");
const speakingHistorySection = legacyServer.slice(speakingHistoryStart, speakingHistoryStart + 1500);
for (const field of ["success: true", "results:", "result: row.result", "createdAt: row.created_at"]) {
    if (!speakingHistorySection.includes(field)) throw Error("Speaking history API response field missing: " + field);
}
for (const field of ['fetch("/api/speaking/results"', "d.results", "row.result", "row.createdAt", "Authorization"]) {
    if (!html.includes(field)) throw Error("PWA speaking history client contract missing: " + field);
}

// Video catalog selections now pass a whitelisted lesson context to the live AI room.
const lessonIds = ["present-simple", "past-simple", "present-continuous", "present-perfect"];
for (const lesson of lessonIds) {
    if (!videoLessons.includes("lesson=" + lesson)) throw Error("Video lesson catalog link missing: " + lesson);
    if (!legacyVoice.includes('"' + lesson + '"')) throw Error("Voice AI lesson map missing: " + lesson);
}
for (const feature of ["new URLSearchParams", "selectedVideoLesson", "VIDEO LESSON MODE"]) {
    if (!legacyVoice.includes(feature)) throw Error("Video lesson query integration missing: " + feature);
}
if (!videoLessons.includes("video fayllar mavjudligini anglatmaydi")) {
    throw Error("Video lesson page must disclose that the catalog is not video playback");
}
if (!voicePage.includes('src="/"') || !voicePage.includes('title="Teacher Hasan AI jonli ovozli ustoz"') ||
    !voicePage.includes('aria-label="Ovozli suhbat oynasi"') || !voicePage.includes('loading="eager"') ||
    !voicePage.includes('allow="microphone; autoplay"') || !voicePage.includes('./index.html')) {
    throw Error("Voice AI wrapper must preserve same-origin live client, accessible iframe naming and microphone permissions");
}
if (!voicePage.includes("100dvh - 56px") || !voicePage.includes("min-height:0")) {
    throw Error("Voice AI wrapper must fit short mobile viewports using dynamic viewport units");
}
if (!voicePage.includes("<title>AI bilan suhbat — Teacher Hasan AI</title>") || !voicePage.includes("Jonli suhbat · AI bilan suhbat")) {
    throw Error("PWA voice page labels should use the Uzbek AI conversation name");
}
if ((html.match(/href="\.\/voice\.html"/g) || []).length < 3 || !sw.includes('"./voice.html"')) {
    throw Error("PWA Voice AI navigation or offline shell registration missing");
}
// Voice AI visual redesign must retain every DOM hook consumed by the live client.
const legacyVoiceHtml = read("public/index.html");
for (const id of ["startBtn", "stopBtn", "status", "transcript", "menuButton", "sideMenu", "menuOverlay", "closeMenu"]) {
    if (!legacyVoiceHtml.includes('id="' + id + '"')) throw Error("Legacy Voice AI DOM hook missing: " + id);
}
for (const visual of ["puddle-voice-redesign", "--voice-accent", ".teacher-hero", "#startBtn", "#stopBtn", "#transcript", "@media (max-width: 700px)", "aria-label=\"Ovozli suhbat\"", "role=\"log\"", "aria-live=\"polite\"", "role=\"status\"", ":focus-visible"]) {
    if (!legacyVoiceHtml.includes(visual)) throw Error("Puddle Voice AI visual layer missing: " + visual);
}
for (const liveHook of ["startBtn.addEventListener", "stopBtn.addEventListener", "function startTeacher", "function stopTeacher", 'fetch("/api/live-token"', "client.live.connect", "getUserMedia", "createBufferSource"]) {
    if (!legacyVoice.includes(liveHook)) throw Error("Legacy Voice AI live behavior hook missing: " + liveHook);
}
if (!legacyVoiceHtml.includes('<script type="module" src="/app.js"') && !legacyVoiceHtml.includes('src="/app.js"')) {
    throw Error("Legacy Voice AI client script reference missing");
}

const videoBrandLink = videoLessons.match(/<a class="brand" href="([^"]+)"/);
if (!videoBrandLink || videoBrandLink[1] !== "./index.html") throw Error("Video lesson brand must return to the redesigned PWA");

// Static/local modules are checked for their actual client-side behavior, Uzbek UI and disclaimers.
if (!practice.includes("const qs=") || !practice.includes("Natijangiz:") || !practice.includes("Rasmiy CEFR")) {
    throw Error("English Practice module behavior/disclaimer missing");
}
if (!cefr.includes("const qs=") || !cefr.includes("Dastlabki natija") || !cefr.includes("Rasmiy CEFR")) {
    throw Error("CEFR Assessment disclaimer/quiz missing");
}
if (!reading.includes("quizChoices") || !reading.includes("quizFeedback")) {
    throw Error("Reading comprehension quiz missing");
}
if (!listening.includes("speechSynthesis") || !listening.includes("stopAudio") || !listening.includes("Tinglashni tekshirish")) {
    throw Error("Listening playback/check missing");
}
const moduleLabels = [
    [practice, ["KUNLIK MASHQ", "Grammatika sinovi", "Keyingi savol", "Natijangiz:", "Mashq yakunlandi"]],
    [cefr, ["TEZKOR DARAJA TESTI", "Dastlabki natija", "Sizning natijangiz:", "To‘g‘ri javob:"]],
    [videoLessons, ["DARS KATALOGI", "Video darslar", "AI darsni ochish", "video fayllar mavjudligini anglatmaydi"]],
    [reading, ["O‘QING VA TUSHUNING", "Tushunganingizni tekshiring", "To‘g‘ri! Barakalla 🎉"]],
    [listening, ["TINGLANG VA O‘RGANING", "Audioni tinglash", "Tinglashni tekshirish", "To‘g‘ri! 🎉"]]
];
for (const [page, labels] of moduleLabels) {
    for (const label of labels) {
        if (!page.includes(label)) throw Error("Localized learning module UI missing: " + label);
    }
}

// Chat history persistence is account-scoped and identity lookup failure fails closed.
if (!js.includes("CHAT_STORAGE_PREFIX") || !js.includes("user_") || !js.includes("setChatIdentity") || !js.includes("chatIdentityReady") || !js.includes("identityReadyPromise") || !js.includes("await identityReadyPromise") || !js.includes("messagesEl.innerHTML=\"\"") || !js.includes("persistChat()") || !js.includes("restoreChat()") || !js.includes("localStorage.removeItem(CHAT_STORAGE_KEY)") || !js.includes("chatIdentityReady=false;CHAT_STORAGE_KEY=null")) {
    throw Error("Puddle account-scoped chat persistence/clear safety hooks missing");
}
if (!js.includes("accountRefreshVersion") || !js.includes("window.addEventListener(\"storage\"") ||
    !js.includes("document.getElementById(\"learnerName\").textContent=\"Til o‘rganuvchi!\"") ||
    !js.includes("document.getElementById(\"homeLogin\").style.display=\"\"")) {
    throw Error("Puddle cross-tab learner auth refresh and guest UI reset hooks missing");
}
if (!legacyServer.includes("user.id") || !legacyServer.includes("authenticated:")) {
    throw Error("Puddle account chat key must use the actual /api/me identity field");
}

// Admin uses a dedicated HttpOnly cookie session and a two-step email OTP flow.
const adminAuthRoutes = [
    "/api/admin/auth/login", "/api/admin/auth/verify-otp",
    "/api/admin/auth/resend-otp", "/api/admin/auth/me", "/api/admin/auth/logout"
];
for (const endpoint of adminAuthRoutes) {
    if (!legacyAdmin.includes(endpoint) || !legacyServer.includes('"' + endpoint + '"')) {
        throw Error("Admin OTP endpoint compatibility missing: " + endpoint);
    }
}
if (!legacyAdmin.includes('localStorage.removeItem("th_admin_token")') ||
    legacyAdmin.includes('localStorage.setItem("th_admin_token"') ||
    legacyAdmin.includes("Authorization") ||
    !legacyAdmin.includes('credentials: "same-origin"') ||
    !legacyAdminHtml.includes('id="email"') ||
    !legacyAdminHtml.includes('id="otpForm"') ||
    !legacyAdminHtml.includes('id="app"')) {
    throw Error("Admin must use email OTP and same-origin HttpOnly cookie sessions, not browser bearer tokens");
}

const adminLoginStart = legacyServer.indexOf('app.post("/api/admin/auth/login"');
const adminVerifyStart = legacyServer.indexOf('app.post("/api/admin/auth/verify-otp"', adminLoginStart);
const adminResendStart = legacyServer.indexOf('app.post("/api/admin/auth/resend-otp"', adminVerifyStart);
if (adminLoginStart < 0 || adminVerifyStart < 0 || adminResendStart < 0) {
    throw Error("Admin OTP server route sequence missing");
}
const adminLoginSection = legacyServer.slice(adminLoginStart, adminVerifyStart);
for (const field of ["success: true, challengeId", "expiresInSeconds", "resendAfterSeconds"]) {
    if (!adminLoginSection.includes(field)) throw Error("Admin OTP challenge response missing " + field);
}
const adminVerifySection = legacyServer.slice(adminVerifyStart, adminResendStart);
for (const field of ["hashSessionToken(token)", "setAdminSessionCookie(res, token)", "admin_sessions", "expiresAt"]) {
    if (!adminVerifySection.includes(field)) throw Error("Admin OTP verification/session contract missing " + field);
}

const requireAdminStart = legacyServer.indexOf("async function requireAdmin");
const requireAdminEnd = legacyServer.indexOf('app.get("/api/admin/auth/me"', requireAdminStart);
const requireAdminSection = legacyServer.slice(requireAdminStart, requireAdminEnd);
for (const feature of ['readCookie(req.headers.cookie, "th_admin_session")', "sameOrigin", "Cache-Control", "hashSessionToken(token)"]) {
    if (!requireAdminSection.includes(feature)) throw Error("Admin cookie/session validation missing " + feature);
}

const retiredAdminStart = legacyServer.indexOf('app.post("/api/admin/login"');
const retiredAdminSection = legacyServer.slice(retiredAdminStart, retiredAdminStart + 400);
if (retiredAdminStart < 0 || !retiredAdminSection.includes("res.status(410)") || retiredAdminSection.includes("token:")) {
    throw Error("Legacy one-step admin login must remain retired with HTTP 410");
}

for (const endpoint of [
    "/api/admin/auth/me", "/api/admin/auth/logout", "/api/admin/dashboard",
    "/api/admin/users", "/api/admin/users/:id", "/api/admin/users/:id/premium",
    "/api/admin/payments", "/api/admin/speaking-results", "/api/admin/settings"
]) {
    const start = legacyServer.indexOf('"' + endpoint + '"');
    const section = legacyServer.slice(start, start + 320);
    if (start < 0 || !section.includes("requireAdmin")) {
        throw Error("Admin route is not guarded by the cookie session: " + endpoint);
    }
}

console.log(
    "Puddle smoke passed: " + required.length + " assets, " + mustHaveIds.length +
    " UI hooks, isolated service-worker caches, /api/me and logout contracts, learner Bearer auth, Voice AI, Speaking Exam preflight/evaluation, lesson query, local modules and admin API guards."
);
