/* =========================================================
   MOTIVATSION SAYT — ASOSIY SKRIPT
   ---------------------------------------------------------
   Ma'lumotlar (ism, qo'shiqlar, gaplar...) data.js faylida.
   Ularni admin paneldan (admin.html) o'zgartirish qulayroq.
   ========================================================= */

/* ---------- Ma'lumotlarni yuklash ----------
   Admin panelda "Saqlash" bosilgan bo'lsa, o'sha brauzerda
   localStorage'dagi nusxa ishlatiladi; aks holda — data.js. */
const DATA = loadData();

function loadData() {
  const base = window.SITE_DATA;
  try {
    const saved = JSON.parse(localStorage.getItem("siteData"));
    // Saqlangan nusxa data.js dan eski bo'lsa (saytga yangisi chiqarilgan) — e'tiborsiz qoladi
    if (saved && (saved.version || "") >= (base.version || "")) {
      return { ...base, ...saved, social: { ...base.social, ...saved.social } };
    }
  } catch { /* buzilgan ma'lumot — e'tiborsiz qoldiramiz */ }
  return base;
}

/* =========================================================
   Yordamchi funksiyalar
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Pastdan chiqadigan qisqa xabar */
let toastTimer;
function showToast(message, ms = 2400) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), ms);
}

/** HTML maxsus belgilarini xavfsiz qilish */
function escapeHTML(str = "") {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Soniyalarni 3:07 ko'rinishiga keltirish */
function formatTime(sec) {
  if (!isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* =========================================================
   1. Shaxsiy ma'lumotlarni sahifaga joylash
   ========================================================= */
function applyConfig() {
  $$("[data-name]").forEach((el) => (el.textContent = DATA.name));
  $$("[data-slogan]").forEach((el) => (el.textContent = DATA.slogan));
  $$("[data-greeting]").forEach((el) => (el.textContent = DATA.greeting));
  $$("[data-footer]").forEach((el) => (el.textContent = DATA.footer));
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  // Sayt nomi va logo
  const siteName = DATA.siteName || DATA.name;
  const letter = (DATA.logoLetter || siteName[0] || "J").slice(0, 2);
  document.title = siteName;
  $$("[data-site-name]").forEach((el) => (el.textContent = siteName));
  $$("[data-logo-letter]").forEach((el) => (el.textContent = letter));

  // Brauzer tabidagi ikonka (favicon) — logo harfi bilan
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb020"/><stop offset="1" stop-color="#ff7a18"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="47" text-anchor="middle" font-family="Montserrat, Arial Black, sans-serif" font-weight="900" font-size="${letter.length > 1 ? 30 : 42}" fill="#1a1100">${escapeHTML(letter)}</text></svg>`;
  $("#favicon").href = "data:image/svg+xml," + encodeURIComponent(favicon);

  // Ijtimoiy tarmoq havolalari (bo'sh bo'lsa — tugma yashiriladi)
  $$("[data-social]").forEach((a) => {
    const url = DATA.social[a.dataset.social];
    if (url) a.href = url;
    else a.remove();
  });
}

/* =========================================================
   2. Navigatsiya: sticky fon, hamburger, aktiv havola
   ========================================================= */
function initNavbar() {
  const navbar = $("#navbar");
  const hamburger = $("#hamburger");
  const navLinks = $("#navLinks");

  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const toggleMenu = (open) => {
    hamburger.classList.toggle("open", open);
    navLinks.classList.toggle("open", open);
    navbar.classList.toggle("menu-open", open);
    hamburger.setAttribute("aria-expanded", open);
  };
  hamburger.addEventListener("click", () => toggleMenu(!navLinks.classList.contains("open")));
  $$("a", navLinks).forEach((a) => a.addEventListener("click", () => toggleMenu(false)));

  // Hozir ko'rinib turgan bo'limning havolasini belgilash
  const links = $$("a", navLinks);
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => observer.observe(s));
}

/* =========================================================
   3. Yorug' / qorong'u rejim (tanlov eslab qolinadi)
   ========================================================= */
function initTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  const systemLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  root.dataset.theme = saved || (systemLight ? "light" : "dark");

  $("#themeToggle").addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    localStorage.setItem("theme", next);
  });
}

/* =========================================================
   4. Kun motivatsiyasi (typing animatsiya, copy, share)
   ========================================================= */
let currentQuote = null;
let typingTimer = null;

function pickRandomQuote() {
  const list = DATA.quotes;
  let q;
  do { q = list[Math.floor(Math.random() * list.length)]; }
  while (list.length > 1 && q === currentQuote); // ketma-ket bir xil chiqmasin
  return q;
}

function showQuote() {
  if (!DATA.quotes.length) return;
  const textEl = $("#quoteText");
  const authorEl = $("#quoteAuthor");
  currentQuote = pickRandomQuote();
  const full = `«${currentQuote.text}»`;

  clearTimeout(typingTimer);
  authorEl.classList.add("hide");

  if (prefersReducedMotion) {
    textEl.textContent = full;
    authorEl.textContent = `— ${currentQuote.author}`;
    authorEl.classList.remove("hide");
    return;
  }

  // Typing (yozilayotgandek) animatsiya
  let i = 0;
  textEl.textContent = "";
  textEl.classList.add("typing");
  const type = () => {
    textEl.textContent = full.slice(0, ++i);
    if (i < full.length) {
      typingTimer = setTimeout(type, 28);
    } else {
      textEl.classList.remove("typing");
      authorEl.textContent = `— ${currentQuote.author}`;
      authorEl.classList.remove("hide");
    }
  };
  type();
}

const quoteAsText = () => `"${currentQuote.text}" — ${currentQuote.author}`;

async function copyQuote() {
  try {
    await navigator.clipboard.writeText(quoteAsText());
  } catch {
    // Eski brauzerlar uchun zaxira usul
    const ta = document.createElement("textarea");
    ta.value = quoteAsText();
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  showToast("✅ Gap nusxalandi!");
}

async function shareQuote() {
  const text = quoteAsText();
  if (navigator.share) {
    try { await navigator.share({ title: "Kun motivatsiyasi", text, url: location.href }); } catch { /* bekor qilindi */ }
    return;
  }
  const url = `https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener");
}

function initQuotes() {
  showQuote();
  $("#newQuoteBtn").addEventListener("click", showQuote);
  $("#copyBtn").addEventListener("click", copyQuote);
  $("#shareBtn").addEventListener("click", shareQuote);
}

/* =========================================================
   5. Motivatsion kartochkalar
   ========================================================= */
function renderCards() {
  $("#cardsGrid").innerHTML = DATA.cards
    .map(
      (c) => `
      <article class="card reveal">
        <div class="card-icon">${window.ICONS[c.icon] || window.ICONS.star}</div>
        <h3>${escapeHTML(c.title)}</h3>
        <p>${escapeHTML(c.text)}</p>
      </article>`
    )
    .join("");
}

/* =========================================================
   6. Playlist kartochkalari
   ========================================================= */

/** YouTube havolasidan video ID ni ajratib olish */
function getYouTubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1) || null;
    if (u.hostname.includes("youtube.com")) return u.searchParams.get("v");
  } catch { /* noto'g'ri havola */ }
  return null;
}

/** Qo'shiq qayerdan ijro etiladi: MP3 fayl > YouTube > yo'q */
function songSource(song) {
  if (song.file) return { type: "audio", src: song.file };
  const id = getYouTubeId(song.url);
  if (id) return { type: "youtube", id };
  return null;
}

function renderSongs() {
  const grid = $("#songsGrid");

  // Havolasi bo'lmagan qo'shiq uchun YouTube qidiruv havolasi
  const songHref = (s) =>
    s.file || s.url || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.artist} ${s.title}`)}`;

  grid.innerHTML = DATA.songs
    .map((s, i) => {
      const src = songSource(s);
      const badge = !src ? "↗ YouTube" : src.type === "audio" ? "MP3" : "";
      return `
      <a class="song reveal" data-index="${i}" href="${escapeHTML(songHref(s))}" target="_blank" rel="noopener">
        <div class="song-num">${String(i + 1).padStart(2, "0")}</div>
        <div class="song-info">
          <div class="song-title">${escapeHTML(s.title)}</div>
          <div class="song-artist">${escapeHTML(s.artist)}${badge ? ` <span class="song-badge">${badge}</span>` : ""}</div>
        </div>
        <div class="song-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
          <span class="eq"><i></i><i></i><i></i></span>
        </div>
      </a>`;
    })
    .join("");

  // Oddiy bosish — saytning o'zida ijro. Ctrl/Cmd + bosish — yangi oynada.
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".song");
    if (!card || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const index = Number(card.dataset.index);
    if (!songSource(DATA.songs[index])) return; // manba yo'q — YouTube qidiruvi ochiladi
    e.preventDefault();
    if (index === currentSong && !$("#player").hidden && currentType === "audio") togglePlay();
    else playSong(index);
  });
}

/* =========================================================
   7. Mini player: MP3 (audio) yoki YouTube
   ========================================================= */
const audio = () => $("#audio");
let currentSong = -1;
let currentType = null;   // "audio" | "youtube"

// --- YouTube qismi ---
let ytPlayer = null;
let ytApiPromise = null;
let ytReady = false;
let ytPendingId = null;   // player tayyor bo'lguncha tanlangan video

/** YouTube API ni faqat kerak bo'lganda yuklaymiz (sayt tez ochilishi uchun) */
function loadYouTubeAPI() {
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { ytApiPromise = null; reject(); };
    document.head.appendChild(s);
  });
  return ytApiPromise;
}

async function playYouTube(id, song) {
  ytPendingId = id;
  try {
    await loadYouTubeAPI();
  } catch {
    showToast("Player yuklanmadi, YouTube'da ochilyapti…");
    window.open(song.url, "_blank", "noopener");
    return;
  }
  if (ytPendingId !== id) return; // shu orada boshqa qo'shiq tanlandi

  if (!ytPlayer) {
    ytPlayer = new YT.Player("ytFrame", {
      videoId: id,
      playerVars: { autoplay: 1, rel: 0, playsinline: 1 },
      events: {
        onReady: (e) => {
          ytReady = true;
          if (currentType !== "youtube") e.target.pauseVideo();
          else if (ytPendingId !== id) e.target.loadVideoById(ytPendingId);
          else e.target.playVideo();
        },
        onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) playNext(1); },
        // Video saytda ochilmasa (o'chirilgan, taqiqlangan va h.k.) — keyingisiga o'tamiz
        onError: () => {
          if (currentType !== "youtube") return;
          showToast(`⚠️ "${DATA.songs[currentSong].title}" saytda ochilmadi — keyingisi`);
          setTimeout(() => playNext(1), 1500);
        },
      },
    });
  } else if (ytReady) {
    ytPlayer.loadVideoById(id);
  }
}

function stopYouTube() {
  ytPendingId = null;
  if (ytPlayer && ytReady) ytPlayer.pauseVideo();
}

// --- Umumiy ---
async function playSong(index) {
  const song = DATA.songs[index];
  const src = songSource(song);
  if (!src) return;

  currentSong = index;
  currentType = src.type;

  const player = $("#player");
  player.hidden = false;
  player.classList.toggle("mode-audio", src.type === "audio");
  player.classList.toggle("mode-youtube", src.type === "youtube");
  $("#playerTitle").textContent = song.title;
  $("#playerArtist").textContent = song.artist;
  $("#playerYT").href = song.url || "#";
  $$(".song").forEach((el) => el.classList.toggle("playing", Number(el.dataset.index) === index));
  updateMediaSession(song);

  if (src.type === "audio") {
    stopYouTube();
    startAudio(src.src); // await yo'q — play() foydalanuvchi bosgan zahoti chaqirilishi shart (telefon qoidasi)
  } else {
    releaseAudio();
    await playYouTube(src.id, song);
  }
}

// --- MP3: sekin internetga chidamli ijro ---
const STALL_RETRY_MS = 10000;  // shuncha vaqt siljish bo'lmasa — qayta urinamiz
const STALL_GIVEUP_MS = 15000; // qayta urinishdan keyin ham bo'lmasa — xabar beramiz
let watchTimer = null;
let watchStage = 0;            // 0 — kuzatyapmiz, 1 — bir marta qayta urinildi, 2 — taslim
let lastTime = 0;
let lastProgressAt = 0;
let audioToken = 0;            // qo'shiq almashsa, eski kutishlar bekor bo'ladi

function setLoading(on) {
  $("#player").classList.toggle("is-loading", on);
}

/** Avvalgi yuklanishni to'liq to'xtatish (aks holda sekin internetda yangi qo'shiq navbatda qolib ketadi) */
function releaseAudio() {
  const a = audio();
  stopWatchdog();
  audioToken++;
  setLoading(false);
  a.pause();
  $("#player").classList.remove("is-playing"); // load() navbatdagi "pause" hodisasini o'chirib yuboradi
  if (a.hasAttribute("src")) {
    a.removeAttribute("src");
    a.load();
  }
}

/** Eski audio elementni butunlay yangisi bilan almashtirish.
    Bitta elementni qayta-qayta ishlatganda sekin internetda brauzer yangi
    faylni yuklamay "qotib" qolishi mumkin — yangi element bunday holatga tushmaydi. */
function freshAudio() {
  const a = document.createElement("audio");
  a.id = "audio";
  a.preload = "auto";
  audio().replaceWith(a);
  bindAudioEvents(a);
  return a;
}

function startAudio(url) {
  releaseAudio();
  const a = freshAudio();
  a.src = url;
  setLoading(true);
  a.play().catch(() => { /* brauzer avtoijroni bloklasa — foydalanuvchi ▶ bosadi */ });
  startWatchdog();
}

function stopWatchdog() {
  clearInterval(watchTimer);
  watchTimer = null;
}

/** Har soniyada tekshiramiz: ijro etilyaptimi yoki "qotib" qoldimi */
function startWatchdog() {
  stopWatchdog();
  watchStage = 0;
  lastTime = audio().currentTime;
  lastProgressAt = Date.now();
  watchTimer = setInterval(() => {
    if (currentType !== "audio") return stopWatchdog();
    const a = audio(); // qayta urinishda element almashadi
    const now = Date.now();
    // Pauzada yoki siljish bo'lsa — hammasi joyida
    if (a.paused || (a.currentTime !== lastTime && a.readyState >= 3)) {
      if (a.currentTime !== lastTime) watchStage = 0;
      lastTime = a.currentTime;
      lastProgressAt = now;
      return;
    }
    const waited = now - lastProgressAt;
    if (watchStage === 0 && waited > STALL_RETRY_MS) {
      watchStage = 1;
      lastProgressAt = now;
      retryAudio();
    } else if (watchStage === 1 && waited > STALL_GIVEUP_MS) {
      watchStage = 2;
      stopWatchdog();
      setLoading(false);
      a.pause();
      showToast("⚠️ Internet sekin — qo'shiq yuklanmadi, qayta bosing", 5000);
    }
  }, 1000);
}

/** Bir marta qayta urinish: manzilni qaytadan beramiz va o'sha joydan davom etamiz */
function retryAudio() {
  const a = audio();
  const url = a.getAttribute("src");
  if (!url) return;
  const at = a.currentTime;
  const token = ++audioToken;
  a.pause();
  a.removeAttribute("src");
  a.load();
  const b = freshAudio();
  b.src = url;
  if (at > 0) {
    b.addEventListener("loadedmetadata", () => { if (token === audioToken) b.currentTime = at; }, { once: true });
  }
  setLoading(true);
  b.play().catch(() => {});
}

function togglePlay() {
  const a = audio();
  if (a.paused) {
    if (!a.getAttribute("src") && currentSong >= 0) return playSong(currentSong);
    a.play().catch(() => {});
    if (a.readyState < 3) setLoading(true);
    startWatchdog(); // qayta bosilganda yana kuzatamiz
  } else {
    a.pause();
  }
}

/** Keyingi (+1) yoki oldingi (-1) ijro etiladigan qo'shiq */
function playNext(step) {
  const n = DATA.songs.length;
  for (let k = 1; k <= n; k++) {
    const i = (((currentSong + step * k) % n) + n) % n;
    if (songSource(DATA.songs[i])) return playSong(i);
  }
}

function closePlayer() {
  releaseAudio();
  stopYouTube();
  currentType = null;
  $("#player").hidden = true;
  $$(".song").forEach((el) => el.classList.remove("playing"));
}

/** Telefon qulf ekranida qo'shiq nomi va ⏮ ⏭ tugmalari */
function updateMediaSession(song) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.artist, album: DATA.name });
}

/** Audio element hodisalarini interfeysga ulash (har yangi element uchun) */
function bindAudioEvents(a) {
  const player = $("#player");
  // Faqat joriy element hodisalari hisobga olinadi — eskisiniki e'tiborsiz
  const on = (type, fn) => a.addEventListener(type, (e) => { if (a === audio()) fn(e); });

  on("play", () => player.classList.add("is-playing"));
  on("pause", () => { player.classList.remove("is-playing"); setLoading(false); });

  // Yuklanish holati: "Yuklanmoqda…" va aylanuvchi belgi
  on("loadstart", () => { if (!a.paused) setLoading(true); });
  on("waiting", () => { if (!a.paused) setLoading(true); });
  on("stalled", () => { if (!a.paused && a.readyState < 3) setLoading(true); });
  on("playing", () => setLoading(false));
  on("canplay", () => { if (a.paused) setLoading(false); });
  on("ended", () => playNext(1));
  on("loadedmetadata", () => ($("#timeDur").textContent = formatTime(a.duration)));
  on("timeupdate", () => {
    $("#timeCur").textContent = formatTime(a.currentTime);
    if (a.duration) $("#seek").value = (a.currentTime / a.duration) * 100;
  });
  on("error", () => {
    if (!a.getAttribute("src")) return; // manzilni o'zimiz olib tashlaganmiz — xato emas
    stopWatchdog();
    setLoading(false);
    if (currentType === "audio") showToast("⚠️ MP3 fayl topilmadi: " + DATA.songs[currentSong].file, 4000);
  });
}

function initPlayer() {
  const seek = $("#seek");

  $("#playerPrev").addEventListener("click", () => playNext(-1));
  $("#playerNext").addEventListener("click", () => playNext(1));
  $("#playerClose").addEventListener("click", closePlayer);
  $("#playerPlay").addEventListener("click", togglePlay);

  bindAudioEvents(audio());

  // Vaqt chizig'ini surish
  seek.addEventListener("input", () => {
    const a = audio();
    if (a.duration) a.currentTime = (seek.value / 100) * a.duration;
  });

  // Telefon qulf ekrani tugmalari
  if ("mediaSession" in navigator) {
    navigator.mediaSession.setActionHandler("previoustrack", () => playNext(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => playNext(1));
  }
}

/* ---------- Embed playlist (ixtiyoriy) ---------- */
function toEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("spotify.com")) {
      return `https://open.spotify.com/embed${u.pathname.replace(/^\/embed/, "")}`;
    }
    if (u.hostname.includes("youtube.com") || u.hostname.includes("youtu.be")) {
      const list = u.searchParams.get("list");
      if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
    }
  } catch { /* noto'g'ri havola */ }
  return null;
}

function renderEmbed() {
  const embed = toEmbedUrl(DATA.playlistUrl);
  if (!embed) return;
  const wrap = $("#embedWrap");
  wrap.innerHTML = `<iframe src="${embed}" height="${embed.includes("spotify") ? 380 : 420}" loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen title="Playlist"></iframe>`;
  wrap.hidden = false;
}

/* =========================================================
   8. Scroll reveal — bo'limlar silliq paydo bo'ladi
   ========================================================= */
function initReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const siblings = $$(".reveal", entry.target.parentElement);
        entry.target.style.transitionDelay = `${Math.min(siblings.indexOf(entry.target), 5) * 80}ms`;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );
  $$(".reveal").forEach((el) => observer.observe(el));
}

/* =========================================================
   9. Hero fonidagi zarrachalar (particles)
   ========================================================= */
function initParticles() {
  const canvas = $("#particles");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let w, h, rafId;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(Math.floor((w * h) / 14000), 90); // telefonda kamroq
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 0.6,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const color = document.documentElement.dataset.theme === "light" ? "224, 138, 0" : "255, 176, 32";

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${color}, .8)`;
      ctx.fill();

      // Yaqin zarrachalarni ingichka chiziq bilan bog'lash
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = dx * dx + dy * dy;
        if (dist < 120 * 120) {
          ctx.strokeStyle = `rgba(${color}, ${0.18 * (1 - Math.sqrt(dist) / 120)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }
    rafId = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  if (prefersReducedMotion) return;

  // Hero ko'rinmay qolganda animatsiyani to'xtatamiz (batareya tejash)
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(rafId);
    if (entry.isIntersecting) draw();
  }).observe(canvas);
}

/* =========================================================
   ISHGA TUSHIRISH
   ========================================================= */
function init() {
  initTheme();
  applyConfig();
  initNavbar();
  initQuotes();
  renderCards();
  renderSongs();
  initPlayer();
  renderEmbed();
  initReveal();
  initParticles();
}

// Skript dinamik yuklanadi — sahifa allaqachon tayyor bo'lishi mumkin
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
