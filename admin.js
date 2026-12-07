/* =========================================================
   ADMIN PANEL
   ---------------------------------------------------------
   - "Saqlash"  -> localStorage (shu brauzerda darhol ko'rinadi)
   - "data.js yuklab olish" -> yangi fayl (hamma ko'rishi uchun
     uni saytga qayta yuklash kerak)
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clone = (obj) => JSON.parse(JSON.stringify(obj));

/** Bo'sh yangi elementlar shabloni */
const EMPTY = {
  songs: { title: "", artist: "", url: "", file: "" },
  cards: { icon: "star", title: "", text: "" },
  quotes: { text: "", author: "" },
};

let state = loadState();
let dirty = false;

/* ---------- Yordamchilar ---------- */
function loadState() {
  const base = clone(window.SITE_DATA);
  try {
    const saved = JSON.parse(localStorage.getItem("siteData"));
    // Saqlangan nusxa data.js dan eski bo'lsa (saytga yangisi chiqarilgan) — e'tiborsiz qoladi
    if (saved && (saved.version || "") >= (base.version || "")) {
      return { ...base, ...saved, social: { ...base.social, ...saved.social } };
    }
  } catch { /* e'tiborsiz */ }
  return base;
}

function escapeHTML(str = "") {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** "social.instagram" kabi yo'l bo'yicha qiymat olish / yozish */
const getPath = (obj, path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), obj);
function setPath(obj, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((o, k) => (o[k] ??= {}), obj)[last] = value;
}

let toastTimer;
function showToast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

function setDirty(value) {
  dirty = value;
  document.body.classList.toggle("dirty", value);
}

function getYouTubeId(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1) || null;
    if (u.hostname.includes("youtube.com")) return u.searchParams.get("v");
  } catch { /* noto'g'ri */ }
  return null;
}

/** Qo'shiq saytda qanday ijro etilishini ko'rsatuvchi belgi */
function songBadge(song) {
  if (song.file) return '<span class="badge mp3">🎧 MP3 — YouTube\'siz</span>';
  if (getYouTubeId(song.url)) return '<span class="badge yt">▶ YouTube orqali</span>';
  return '<span class="badge none">↗ Faqat qidiruv havolasi</span>';
}

/* ---------- Qatorlar shablonlari ---------- */
const actions = (list, i) => `
  <div class="row-actions">
    <button class="mini" data-action="up" data-list="${list}" data-i="${i}" title="Yuqoriga">↑</button>
    <button class="mini" data-action="down" data-list="${list}" data-i="${i}" title="Pastga">↓</button>
    <button class="mini del" data-action="del" data-list="${list}" data-i="${i}" title="O'chirish">✕</button>
  </div>`;

const input = (list, i, key, label, value, placeholder = "") => `
  <label class="field">${label}
    <input type="text" data-list="${list}" data-i="${i}" data-key="${key}" value="${escapeHTML(value)}" placeholder="${placeholder}" />
  </label>`;

const ROW = {
  songs: (s, i) => `
    <div class="row row-song">
      <div class="row-num">${i + 1}</div>
      ${input("songs", i, "title", "Qo'shiq nomi", s.title)}
      ${input("songs", i, "artist", "Ijrochi", s.artist)}
      <div>
        ${input("songs", i, "url", "YouTube havolasi", s.url, "https://www.youtube.com/watch?v=...")}
        <div class="badge-slot">${songBadge(s)}</div>
      </div>
      ${input("songs", i, "file", "MP3 fayl (ixtiyoriy)", s.file || "", "music/qoshiq.mp3")}
      ${actions("songs", i)}
    </div>`,

  cards: (c, i) => `
    <div class="row row-card">
      <div class="row-num">${i + 1}</div>
      <div class="icon-preview">${window.ICONS[c.icon] || window.ICONS.star}</div>
      <label class="field">Ikonka
        <select data-list="cards" data-i="${i}" data-key="icon">
          ${Object.keys(window.ICONS)
            .map((k) => `<option value="${k}" ${k === c.icon ? "selected" : ""}>${window.ICON_LABELS[k] || k}</option>`)
            .join("")}
        </select>
      </label>
      ${input("cards", i, "title", "Sarlavha", c.title)}
      <label class="field">Matn
        <textarea data-list="cards" data-i="${i}" data-key="text" rows="2">${escapeHTML(c.text)}</textarea>
      </label>
      ${actions("cards", i)}
    </div>`,

  quotes: (q, i) => `
    <div class="row row-quote">
      <div class="row-num">${i + 1}</div>
      <label class="field">Gap
        <textarea data-list="quotes" data-i="${i}" data-key="text" rows="2">${escapeHTML(q.text)}</textarea>
      </label>
      ${input("quotes", i, "author", "Muallif", q.author)}
      ${actions("quotes", i)}
    </div>`,
};

/* ---------- Chizish (render) ---------- */
function renderList(list) {
  $(`#${list}List`).innerHTML = state[list].map(ROW[list]).join("");
  $(`[data-count="${list}"]`).textContent = state[list].length;
}

function render() {
  $$("[data-field]").forEach((el) => (el.value = getPath(state, el.dataset.field) ?? ""));
  ["songs", "cards", "quotes"].forEach(renderList);
}

/* ---------- Hodisalar ---------- */

// Har qanday maydonga yozilganda — holatni yangilaymiz
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.field) {
    setPath(state, el.dataset.field, el.value.trim() ? el.value : "");
  } else if (el.dataset.list) {
    const item = state[el.dataset.list][Number(el.dataset.i)];
    item[el.dataset.key] = el.value;

    // Faqat kerakli joyni yangilaymiz (fokus yo'qolmasin)
    const row = el.closest(".row");
    if (el.dataset.list === "songs") row.querySelector(".badge-slot").innerHTML = songBadge(item);
    if (el.dataset.key === "icon") row.querySelector(".icon-preview").innerHTML = window.ICONS[el.value];
  } else {
    return;
  }
  setDirty(true);
});

document.addEventListener("click", (e) => {
  // Tablar
  const tab = e.target.closest("[data-tab]");
  if (tab) {
    $$(".tab").forEach((t) => t.classList.toggle("active", t === tab));
    $$(".panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === tab.dataset.tab));
    return;
  }

  // Qo'shish
  const add = e.target.closest("[data-add]");
  if (add) {
    const list = add.dataset.add;
    state[list].push(clone(EMPTY[list]));
    renderList(list);
    setDirty(true);
    // Yangi qatorning birinchi maydoniga fokus
    const rows = $$(`#${list}List .row`);
    rows[rows.length - 1].querySelector("input, textarea")?.focus();
    return;
  }

  // Yuqoriga / pastga / o'chirish
  const btn = e.target.closest("[data-action]");
  if (btn) {
    const list = state[btn.dataset.list];
    const i = Number(btn.dataset.i);
    const action = btn.dataset.action;

    if (action === "del") {
      const name = list[i].title || list[i].text?.slice(0, 40) || "bu element";
      if (!confirm(`"${name}" o'chirilsinmi?`)) return;
      list.splice(i, 1);
    } else {
      const j = action === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
    }
    renderList(btn.dataset.list);
    setDirty(true);
  }
});

/* ---------- Saqlash ---------- */
function cleanState() {
  // Bo'sh qatorlarni tashlab yuboramiz
  const s = clone(state);
  s.songs = s.songs.filter((x) => x.title.trim() || x.url.trim() || (x.file || "").trim());
  s.cards = s.cards.filter((x) => x.title.trim() || x.text.trim());
  s.quotes = s.quotes.filter((x) => x.text.trim());
  return s;
}

function save() {
  state = cleanState();
  localStorage.setItem("siteData", JSON.stringify(state));
  render();
  setDirty(false);
  showToast("💾 Shu brauzerda saqlandi. Hamma ko'rishi uchun — \"🚀 Saytga chiqarish\".");
}

$("#saveBtn").addEventListener("click", save);

// Ctrl + S — tezkor saqlash
document.addEventListener("keydown", (e) => {
  if (!started) return;                        // kirilmagan bo'lsa — hech narsa qilmaymiz
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    save();
  }
});

/* ---------- data.js yuklab olish ---------- */
/** Yangi versiya belgisi: bu fayl saytga qo'yilgach, eski saqlangan nusxalar o'rnini bosadi */
const newVersion = () => new Date().toISOString().slice(0, 19);

/** data.js fayl matnini yasash */
function buildDataJs(data) {
  return (
    "/* =========================================================\n" +
    "   SAYT MA'LUMOTLARI — admin paneldan yangilangan\n" +
    `   Sana: ${new Date().toLocaleString("uz-UZ")}\n` +
    "   ========================================================= */\n" +
    `window.SITE_DATA = ${JSON.stringify(data, null, 2)};\n`
  );
}

$("#exportBtn").addEventListener("click", () => {
  const data = cleanState();
  data.version = newVersion();
  const content = buildDataJs(data);

  const blob = new Blob([content], { type: "text/javascript" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "data.js";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("⬇ data.js yuklandi — uni sayt papkasidagi eski fayl o'rniga qo'ying.");
});

/* =========================================================
   GitHub orqali saytga chiqarish
   data.js GitHub API orqali yangilanadi -> GitHub Pages 1–2 daqiqada
   saytni qayta quradi -> o'zgarish hamma uchun ko'rinadi.
   ========================================================= */
const GH_KEY = "ghConfig";
const GH_DEFAULT = { owner: "Jumanovv", repo: "jumanov-motiv", branch: "main", token: "" };

function getGh() {
  try { return { ...GH_DEFAULT, ...JSON.parse(localStorage.getItem(GH_KEY)) }; }
  catch { return { ...GH_DEFAULT }; }
}

/** Matnni (o'zbek/rus harflari bilan) base64 ga o'tkazish */
function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** GitHub API ga so'rov; xatolarni tushunarli o'zbekcha matnga aylantiradi */
async function gh(path, options = {}) {
  const cfg = getGh();
  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}${path}`, {
      ...options,
      cache: "no-store",
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json", ...options.headers },
    });
  } catch {
    throw new Error("Internet aloqasini tekshiring");
  }
  if (res.ok) return res.json();
  const messages = {
    401: "Token noto'g'ri yoki muddati o'tgan",
    403: "Tokenda yozish ruxsati yo'q (Contents: Read and write kerak)",
    404: "Repozitoriy yoki fayl topilmadi — akkaunt/repo nomini tekshiring",
    409: "GitHub band edi — yana bir marta bosing",
    422: "GitHub so'rovni qabul qilmadi — yana bir marta bosing",
  };
  throw new Error(messages[res.status] || `GitHub xatosi (${res.status})`);
}

async function publish() {
  const cfg = getGh();
  if (!cfg.token) {
    $('[data-tab="settings"]').click();
    $("#ghToken").focus();
    showToast("🔑 Avval GitHub tokenini kiriting");
    return;
  }

  const btn = $("#publishBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Chiqarilmoqda…";
  try {
    const data = cleanState();
    data.version = newVersion();
    const ref = `?ref=${encodeURIComponent(cfg.branch)}`;
    const current = await gh(`/contents/data.js${ref}`);           // joriy fayl (sha kerak)
    await gh("/contents/data.js", {
      method: "PUT",
      body: JSON.stringify({
        message: "Admin panel: sayt ma'lumotlari yangilandi",
        content: toBase64(buildDataJs(data)),
        sha: current.sha,
        branch: cfg.branch,
      }),
    });

    // Shu brauzerda ham yangi versiyani saqlaymiz (sayt qayta qurilguncha ham ko'rinsin)
    state = data;
    localStorage.setItem("siteData", JSON.stringify(state));
    render();
    setDirty(false);
    showToast("🚀 Chiqarildi! 1–2 daqiqada saytda hamma uchun ko'rinadi.");
  } catch (err) {
    showToast("⚠️ " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "🚀 Saytga chiqarish";
  }
}

function initGitHub() {
  const cfg = getGh();
  $("#ghOwner").value = cfg.owner;
  $("#ghRepo").value = cfg.repo;
  $("#ghToken").value = cfg.token;
  const status = $("#ghStatus");
  status.textContent = cfg.token ? "🔑 Token saqlangan" : "Token kiritilmagan";

  $("#ghSaveBtn").addEventListener("click", async () => {
    localStorage.setItem(GH_KEY, JSON.stringify({
      ...cfg,
      owner: $("#ghOwner").value.trim(),
      repo: $("#ghRepo").value.trim(),
      token: $("#ghToken").value.trim(),
    }));
    status.textContent = "⏳ Tekshirilmoqda…";
    try {
      const repo = await gh("");
      if (!repo.permissions?.push) throw new Error("Tokenda yozish ruxsati yo'q");
      status.textContent = `✅ Ulandi: ${repo.full_name}`;
      showToast("✅ GitHub ulandi — endi \"🚀 Saytga chiqarish\" ishlaydi");
    } catch (err) {
      status.textContent = "⚠️ " + err.message;
    }
  });

  $("#ghForgetBtn").addEventListener("click", () => {
    localStorage.setItem(GH_KEY, JSON.stringify({ ...getGh(), token: "" }));
    $("#ghToken").value = "";
    status.textContent = "Token o'chirildi";
  });

  $("#publishBtn").addEventListener("click", publish);
}

/* ---------- Import ---------- */
$("#importInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    // "window.SITE_DATA = {...};" ichidagi JSON qismini ajratamiz
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const data = JSON.parse(json);
    if (!Array.isArray(data.songs) || !Array.isArray(data.quotes)) throw new Error();
    // Versiya joriy data.js nikida qoladi, aks holda saqlangan nusxa ishlamay qoladi
    state = { ...clone(window.SITE_DATA), ...data, version: window.SITE_DATA.version };
    render();
    setDirty(true);
    showToast("📂 Fayl yuklandi. Endi \"Saqlash\" ni bosing.");
  } catch {
    showToast("⚠️ Bu fayl to'g'ri data.js emas.");
  }
  e.target.value = "";
});

/* ---------- Asl holatga qaytarish ---------- */
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("Shu brauzerdagi barcha o'zgarishlar o'chiriladi. Davom etilsinmi?")) return;
  localStorage.removeItem("siteData");
  state = clone(window.SITE_DATA);
  render();
  setDirty(false);
  showToast("↺ data.js dagi asl holatga qaytarildi.");
});

/* ---------- Saqlanmagan o'zgarishlar haqida ogohlantirish ---------- */
window.addEventListener("beforeunload", (e) => {
  if (dirty) { e.preventDefault(); e.returnValue = ""; }
});

/* ---------- Mavzu (saytdagi bilan bir xil) ---------- */
document.documentElement.dataset.theme = localStorage.getItem("theme") || "dark";

/* =========================================================
   KIRISH (login + parol)
   ---------------------------------------------------------
   Parolning o'zi hech qayerda saqlanmaydi — faqat uning
   PBKDF2-SHA256 xeshi (tuz bilan). Kiritilgan login:parol
   brauzerda xuddi shu usulda xeshlanib, solishtiriladi.
   Eslatma: bu brauzer tomonidagi "eshik". Saytni haqiqatan
   o'zgartirish faqat GitHub token bilan mumkin, token esa
   faqat egasining brauzerida saqlanadi.
   ========================================================= */
const AUTH = {
  salt: "9ed880da16926837aa5c7f9c3b863404",
  iterations: 200000,
  hash: "6614896ed914de08c7a8b95a071c2b1842599af3f016750ba1de567110d9f577",
};
const AUTH_KEY = "adminAuth";   // sessionStorage: tab yopilsa — chiqiladi
const LOCK_KEY = "adminLock";   // localStorage: noto'g'ri urinishlar soni va blok vaqti
const MAX_TRIES = 5;
const LOCK_MS = 30 * 1000;

const hexToBytes = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));
const bytesToHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** login:parol dan PBKDF2-SHA256 xesh (hex) */
async function deriveHash(login, password) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(`${login}:${password}`), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(AUTH.salt), iterations: AUTH.iterations }, key, 256
  );
  return bytesToHex(bits);
}

const SESSION_TOKEN = AUTH.hash.slice(0, 16);
const isAuthed = () => sessionStorage.getItem(AUTH_KEY) === SESSION_TOKEN;

function getLock() {
  try { return { tries: 0, until: 0, ...JSON.parse(localStorage.getItem(LOCK_KEY)) }; }
  catch { return { tries: 0, until: 0 }; }
}
const setLock = (lock) => localStorage.setItem(LOCK_KEY, JSON.stringify(lock));

let started = false;
/** Panel faqat kirilgandan keyin ishga tushadi */
function startPanel() {
  if (started) return;
  started = true;
  document.body.classList.remove("locked");
  $("#loginScreen").hidden = true;
  initGitHub();
  render();
}

function initLogin() {
  const form = $("#loginForm");
  const msg = $("#loginError");
  const btn = $("#loginBtn");
  let timer;

  // Bloklangan bo'lsa — forma o'chadi va teskari sanoq ko'rsatiladi
  function checkLock() {
    clearInterval(timer);
    const tick = () => {
      const left = Math.ceil((getLock().until - Date.now()) / 1000);
      const locked = left > 0;
      $$("input, button", form).forEach((el) => (el.disabled = locked));
      if (locked) {
        msg.textContent = `Juda ko'p noto'g'ri urinish. ${left} soniyadan so'ng qayta urinib ko'ring.`;
      } else {
        clearInterval(timer);
        if (getLock().until) { setLock({ tries: 0, until: 0 }); msg.textContent = ""; }
      }
      return locked;
    };
    if (tick()) timer = setInterval(tick, 1000);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (getLock().until > Date.now()) return checkLock();
    if (!window.crypto?.subtle) {
      msg.textContent = "Brauzer xavfsiz rejimda emas (https orqali oching).";
      return;
    }
    btn.disabled = true;
    btn.textContent = "⏳ Tekshirilmoqda…";
    msg.textContent = "";
    try {
      const hash = await deriveHash($("#loginUser").value.trim(), $("#loginPass").value);
      if (hash === AUTH.hash) {
        setLock({ tries: 0, until: 0 });
        sessionStorage.setItem(AUTH_KEY, SESSION_TOKEN);
        $("#loginPass").value = "";
        startPanel();
        return;
      }
      const lock = getLock();
      lock.tries += 1;
      if (lock.tries >= MAX_TRIES) { lock.tries = 0; lock.until = Date.now() + LOCK_MS; }
      setLock(lock);
      msg.textContent = "Login yoki parol noto'g'ri";
      $("#loginPass").value = "";
      $("#loginPass").focus();
    } finally {
      btn.disabled = false;
      btn.textContent = "Kirish";
      checkLock();
    }
  });

  checkLock();
  $("#loginUser").focus();
}

/* ---------- Chiqish ---------- */
$("#logoutBtn").addEventListener("click", () => {
  if (dirty && !confirm("Saqlanmagan o'zgarishlar bor. Baribir chiqilsinmi?")) return;
  setDirty(false);
  sessionStorage.removeItem(AUTH_KEY);
  location.reload();
});

if (isAuthed()) startPanel();
else initLogin();
