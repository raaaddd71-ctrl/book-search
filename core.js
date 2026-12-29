(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BookCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const G = (site) => "https://www.google.com/search?q=site:" + site + "+{q}";

  const GROUP_ORDER = [
    "⭐ المفضلة",
    "بحث موحّد بضغطة واحدة",
    "قنواتي على تيليجرام",
    "عربية",
    "عالمية",
    "مواقع كتب مفتوحة",
    "مصادري",
    "بحث عام",
  ];

  const DEFAULT_SOURCES = [
    {
      id: "uar",
      g: "بحث موحّد بضغطة واحدة",
      n: "المكتبات العربية معاً",
      u: "https://www.google.com/search?q={q}+(site:noor-book.com+OR+site:shamela.ws+OR+site:waqfeya.net+OR+site:ketabonline.com+OR+site:usul.ai+OR+site:hindawi.org+OR+site:archive.org)",
      d: "قوقل",
    },
    {
      id: "uen",
      g: "بحث موحّد بضغطة واحدة",
      n: "المكتبات العالمية المفتوحة معاً",
      u: "https://www.google.com/search?q={q}+(site:archive.org+OR+site:openlibrary.org+OR+site:gutenberg.org+OR+site:standardebooks.org)",
      d: "قوقل",
    },
    {
      id: "tth",
      g: "قنواتي على تيليجرام",
      n: "تراث الحنابلة",
      u: "https://t.me/s/torathelhanabila?q={q}",
      d: "داخل القناة",
      tgBuiltIn: true,
    },
    {
      id: "alm",
      g: "قنواتي على تيليجرام",
      n: "قالوا عن الكتب (Al_eilm)",
      u: "https://t.me/s/Al_eilm?q={q}",
      d: "داخل القناة",
      tgBuiltIn: true,
    },
    { id: "wqf", g: "عربية", n: "المكتبة الوقفية", u: G("waqfeya.net"), d: "عبر قوقل" },
    { id: "noor", g: "عربية", n: "مكتبة نور", u: G("noor-book.com"), d: "عبر قوقل" },
    { id: "tg", g: "عربية", n: "قنوات الكتب على تيليجرام", u: G("t.me"), d: "عبر قوقل" },
    { id: "hin", g: "عربية", n: "هنداوي", u: G("hindawi.org"), d: "عبر قوقل" },
    { id: "sha", g: "عربية", n: "المكتبة الشاملة", u: G("shamela.ws"), d: "عبر قوقل" },
    { id: "msh", g: "عربية", n: "موقع الشيخ مشهور بن حسن آل سلمان", u: G("meshhoor.com"), d: "عبر قوقل" },
    { id: "tas", g: "عربية", n: "دار التأصيل (مركز البحوث وتقنية المعلومات)", u: G("taaseel.com"), d: "عبر قوقل" },
    { id: "usl", g: "عربية", n: "أصول usul.ai", u: G("usul.ai"), d: "عبر قوقل" },
    { id: "kto", g: "عربية", n: "كتاب أونلاين", u: G("ketabonline.com"), d: "عبر قوقل" },
    { id: "nef", g: "عربية", n: "نيل وفرات", u: G("neelwafurat.com"), d: "عبر قوقل" },
    { id: "wsa", g: "عربية", n: "ويكي مصدر", u: "https://ar.wikisource.org/w/index.php?search={q}", d: "مباشر" },
    { id: "ol", g: "عالمية", n: "Open Library", u: "https://openlibrary.org/search?q={q}", d: "مباشر" },
    { id: "ia", g: "عالمية", n: "Internet Archive", u: "https://archive.org/search?query={q}", d: "مباشر" },
    { id: "gb", g: "عالمية", n: "Google Books", u: "https://www.google.com/search?tbm=bks&q={q}", d: "مباشر" },
    { id: "wc", g: "عالمية", n: "WorldCat", u: "https://search.worldcat.org/search?q={q}", d: "مباشر" },
    { id: "gut", g: "عالمية", n: "Project Gutenberg", u: "https://www.gutenberg.org/ebooks/search/?query={q}", d: "مباشر" },
    { id: "gr", g: "عالمية", n: "Goodreads", u: "https://www.goodreads.com/search?q={q}", d: "مباشر" },
    { id: "k1", g: "مواقع كتب مفتوحة", n: "Planet eBook", u: G("planetebook.com"), d: "عبر قوقل" },
    { id: "k2", g: "مواقع كتب مفتوحة", n: "Free-eBooks.net", u: G("free-ebooks.net"), d: "عبر قوقل" },
    { id: "k3", g: "مواقع كتب مفتوحة", n: "ManyBooks", u: "https://manybooks.net/search-book?search={q}", d: "مباشر" },
    { id: "k4", g: "مواقع كتب مفتوحة", n: "LibriVox (كتب صوتية)", u: "https://librivox.org/search?q={q}&search_form=advanced", d: "مباشر" },
    { id: "k6", g: "مواقع كتب مفتوحة", n: "BookBub", u: G("bookbub.com"), d: "عبر قوقل" },
    { id: "k8", g: "مواقع كتب مفتوحة", n: "BookBoon", u: G("bookboon.com"), d: "عبر قوقل" },
    { id: "k9", g: "مواقع كتب مفتوحة", n: "Feedbooks", u: G("feedbooks.com"), d: "عبر قوقل" },
    { id: "k10", g: "مواقع كتب مفتوحة", n: "Smashwords", u: "https://www.smashwords.com/books/search?query={q}", d: "مباشر" },
    { id: "k13", g: "مواقع كتب مفتوحة", n: "PDFBooksWorld", u: G("pdfbooksworld.com"), d: "عبر قوقل" },
    { id: "k14", g: "مواقع كتب مفتوحة", n: "FreeTechBooks", u: G("freetechbooks.com"), d: "عبر قوقل" },
    { id: "k15", g: "مواقع كتب مفتوحة", n: "Bookyards", u: G("bookyards.com"), d: "عبر قوقل" },
    { id: "k16", g: "مواقع كتب مفتوحة", n: "GetFreeBooks", u: G("getfreebooks.com"), d: "عبر قوقل" },
    { id: "k17", g: "مواقع كتب مفتوحة", n: "eBookLobby", u: G("ebooklobby.com"), d: "عبر قوقل" },
    { id: "k18", g: "مواقع كتب مفتوحة", n: "FreeComputerBooks", u: G("freecomputerbooks.com"), d: "عبر قوقل" },
    { id: "k19", g: "مواقع كتب مفتوحة", n: "OpenCulture", u: G("openculture.com"), d: "عبر قوقل" },
    { id: "k22", g: "مواقع كتب مفتوحة", n: "Obooko", u: G("obooko.com"), d: "عبر قوقل" },
    { id: "k23", g: "مواقع كتب مفتوحة", n: "O'Reilly Open Books", u: G("oreilly.com/openbook"), d: "عبر قوقل" },
    { id: "k34", g: "مواقع كتب مفتوحة", n: "Elejandria (إسبانية)", u: G("elejandria.com"), d: "عبر قوقل" },
    { id: "k36", g: "مواقع كتب مفتوحة", n: "Wonderful Books", u: G("wonderfulbooks.com"), d: "عبر قوقل" },
    { id: "k40", g: "مواقع كتب مفتوحة", n: "Standard Ebooks", u: "https://standardebooks.org/ebooks?query={q}", d: "مباشر" },
    { id: "pdf", g: "بحث عام", n: "ملفات PDF", u: "https://www.google.com/search?q={q}+filetype:pdf", d: "قوقل" },
    { id: "web", g: "بحث عام", n: "الشبكة كلها", u: "https://www.google.com/search?q={q}+كتاب", d: "قوقل" },
  ];

  const DEFAULT_TAGS = {
    tth: 1,
    alm: 1,
    k3: 1,
    k4: 1,
    k9: 1,
    k40: 1,
    hin: 1,
    sha: 1,
    wqf: 1,
    usl: 1,
    kto: 1,
    nef: 3,
    wsa: 1,
    ol: 2,
    ia: 2,
    wc: 1,
    gut: 1,
    gr: 1,
  };

  const TAGS = ["غير معروف", "مجاني", "يحتاج حساباً", "مدفوع"];
  const MODES = [
    ["all", "عام"],
    ["exact", "عبارة دقيقة"],
    ["isbn", "ISBN"],
  ];
  const LIST_STATUSES = [
    ["want", "أريد قراءته"],
    ["reading", "أقرؤه الآن"],
    ["read", "قرأته"],
  ];

  const isObj = (o) => Boolean(o && typeof o === "object" && !Array.isArray(o));

  const createDefaultState = () => ({
    fav: {},
    off: {},
    custom: [],
    hist: [],
    mode: "all",
    list: [],
    lt: "want",
    tag: {},
    tgc: [],
  });

  function isSafeHttpUrl(url) {
    if (typeof url !== "string") return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }

  function validateSourceUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!/^https?:\/\/.+\{q\}/.test(trimmed)) return false;
    return isSafeHttpUrl(trimmed.replace("{q}", "test"));
  }

  function parseTelegramHandle(raw) {
    if (typeof raw !== "string") return { ok: false, reason: "invalid" };
    const trimmed = raw.trim();
    if (/\+|joinchat/i.test(trimmed)) return { ok: false, reason: "private" };
    const cleaned = trimmed.replace(/[?#].*$/, "");
    const m = cleaned.match(/(?:https?:\/\/)?(?:t\.me\/(?:s\/)?|@)?([A-Za-z][A-Za-z0-9_]{3,})\/?$/);
    if (!m) return { ok: false, reason: "invalid" };
    return { ok: true, handle: m[1] };
  }

  function cleanState(raw) {
    const d = createDefaultState();
    if (!isObj(raw)) return d;
    if (isObj(raw.fav)) {
      Object.keys(raw.fav).forEach((k) => {
        if (raw.fav[k] === true) d.fav[k] = true;
      });
    }
    if (isObj(raw.off)) {
      Object.keys(raw.off).forEach((k) => {
        if (raw.off[k] === true) d.off[k] = true;
      });
    }
    if (isObj(raw.tag)) {
      Object.keys(raw.tag).forEach((k) => {
        const v = raw.tag[k];
        if (Number.isInteger(v) && v >= 0 && v < TAGS.length) d.tag[k] = v;
      });
    }
    if (Array.isArray(raw.custom)) {
      d.custom = raw.custom
        .filter((c) => c && typeof c.n === "string" && c.n.trim() && validateSourceUrl(c.u))
        .map((c) => ({ n: c.n.trim(), u: c.u.trim() }));
    }
    if (Array.isArray(raw.tgc)) {
      d.tgc = raw.tgc
        .filter((c) => c && typeof c.n === "string" && c.n.trim() && typeof c.u === "string" && /^[A-Za-z][A-Za-z0-9_]{3,}$/.test(c.u.trim()))
        .map((c) => ({ n: c.n.trim(), u: c.u.trim() }));
    }
    if (Array.isArray(raw.hist)) {
      d.hist = raw.hist.filter((x) => typeof x === "string" && x.trim()).slice(0, 12);
    }
    if (Array.isArray(raw.list)) {
      const validStatuses = new Set(LIST_STATUSES.map((x) => x[0]));
      d.list = raw.list
        .filter((x) => x && typeof x.t === "string" && x.t.trim())
        .map((x) => ({
          t: x.t.trim(),
          s: validStatuses.has(x.s) ? x.s : "want",
          n: typeof x.n === "string" ? x.n : "",
          u: typeof x.u === "string" && (!x.u.trim() || isSafeHttpUrl(x.u.trim())) ? x.u.trim() : "",
        }));
    }
    if (["all", "exact", "isbn"].includes(raw.mode)) d.mode = raw.mode;
    if (["want", "reading", "read"].includes(raw.lt)) d.lt = raw.lt;
    return d;
  }

  function normArabic(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeDigits(s) {
    return String(s || "").replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => {
      const code = c.charCodeAt(0);
      return String(code >= 0x6f0 ? code - 0x6f0 : code - 0x660);
    });
  }

  function extractIsbnCandidate(s) {
    return normalizeDigits(s).replace(/[-\s]/g, "").toUpperCase();
  }

  function isIsbnFormat(digits) {
    return /^\d{9}[\dX]$|^\d{13}$/.test(digits);
  }

  function isValidIsbn(digits) {
    if (/^\d{13}$/.test(digits)) {
      const sum = digits.split("").reduce((acc, ch, i) => acc + Number(ch) * (i % 2 ? 3 : 1), 0);
      return sum % 10 === 0;
    }
    if (/^\d{9}[\dX]$/.test(digits)) {
      let sum = 0;
      for (let i = 0; i < 10; i++) {
        sum += (digits[i] === "X" ? 10 : Number(digits[i])) * (10 - i);
      }
      return sum % 11 === 0;
    }
    return false;
  }

  function isbn10to13(isbn10) {
    const clean = extractIsbnCandidate(isbn10);
    if (!/^\d{9}[\dX]$/.test(clean) || !isValidIsbn(clean)) return null;
    const core = "978" + clean.slice(0, 9);
    const sum = core.split("").reduce((acc, ch, i) => acc + Number(ch) * (i % 2 ? 3 : 1), 0);
    const check = (10 - (sum % 10)) % 10;
    return core + String(check);
  }

  function isbn13to10(isbn13) {
    const clean = extractIsbnCandidate(isbn13);
    if (!/^978\d{10}$/.test(clean) || !isValidIsbn(clean)) return null;
    const core = clean.slice(3, 12);
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += Number(core[i]) * (10 - i);
    }
    const rem = (11 - (sum % 11)) % 11;
    return core + (rem === 10 ? "X" : String(rem));
  }

  function buildFinalQuery(rawQuery, mode, extras) {
    const q = String(rawQuery || "").trim();
    if (!q) return "";
    const digits = extractIsbnCandidate(q);
    if (isIsbnFormat(digits)) return digits;
    const base = mode === "exact" ? '"' + q.replace(/"/g, "") + '"' : q;
    const au = (extras && extras.au ? extras.au : "").trim();
    const ed = (extras && extras.ed ? extras.ed : "").trim();
    const pb = (extras && extras.pb ? extras.pb : "").trim();
    return [base, au, ed ? "تحقيق " + ed : "", pb].filter(Boolean).join(" ");
  }

  function buildQueryVariants(rawQuery) {
    const q = String(rawQuery || "").trim();
    if (!q) return [];
    const digits = extractIsbnCandidate(q);
    if (isIsbnFormat(digits) && isValidIsbn(digits)) {
      const converted = digits.length === 10 ? isbn10to13(digits) : isbn13to10(digits);
      return converted ? [converted] : [];
    }
    const n = normArabic(q);
    const stripped = n
      .replace(/(^|\s)(تحميل|كتاب|pdf|download|free|مجانا|مجاناً|نسخة|مصورة|قراءة)(?=\s|$)/gi, "$1")
      .replace(/\s+/g, " ")
      .trim();
    const noAl = stripped.replace(/(^|\s)ال([\u0621-\u064A]{2,})/g, "$1$2").trim();
    const taaMarbuta = n.replace(/ة(?=\s|$)/g, "ه");
    const alifMaqsura = n.replace(/ى/g, "ي");
    return [n !== q ? n : null, stripped, noAl, taaMarbuta, alifMaqsura].filter(
      (x, i, arr) => x && x !== q && arr.indexOf(x) === i
    );
  }

  function getAllSources(state) {
    const tgCustom = (state.tgc || []).map((c, i) => ({
      id: "t" + i,
      g: "قنواتي على تيليجرام",
      n: c.n,
      u: "https://t.me/s/" + c.u + "?q={q}",
      d: "داخل القناة",
      tc: true,
    }));
    const custom = (state.custom || []).map((c, i) => ({
      id: "c" + i,
      g: "مصادري",
      n: c.n,
      u: c.u,
      d: "خاص",
      c: true,
    }));
    return tgCustom.concat(DEFAULT_SOURCES, custom);
  }

  function groupSources(sources, favMap) {
    const buckets = new Map();
    sources.forEach((src) => {
      const isFav = Boolean(favMap && favMap[src.id]);
      const groupName = isFav ? "⭐ المفضلة" : src.g;
      if (!buckets.has(groupName)) buckets.set(groupName, []);
      buckets.get(groupName).push(Object.assign({}, src, { displayGroup: groupName, isFav }));
    });
    const ordered = [];
    GROUP_ORDER.forEach((g) => {
      if (buckets.has(g)) {
        ordered.push({ name: g, items: buckets.get(g) });
        buckets.delete(g);
      }
    });
    buckets.forEach((items, name) => {
      ordered.push({ name, items });
    });
    return ordered;
  }

  function reindexAfterDelete(mapObj, prefix, deletedIndex) {
    const re = new RegExp("^" + prefix + "(\\d+)$");
    const next = {};
    Object.keys(mapObj || {}).forEach((k) => {
      const m = k.match(re);
      if (!m) {
        next[k] = mapObj[k];
        return;
      }
      const j = Number(m[1]);
      if (j === deletedIndex) return;
      next[j > deletedIndex ? prefix + (j - 1) : k] = mapObj[k];
    });
    return next;
  }

  function isTelegramSource(src) {
    return Boolean(src && (src.tc || src.tgBuiltIn || String(src.u || "").includes("//t.me/s/")));
  }

  function getTelegramHandleFromSource(src) {
    if (!src || typeof src.u !== "string") return null;
    if (!isTelegramSource(src)) return null;
    const m = src.u.match(/https?:\/\/t\.me\/(?:s\/)?([A-Za-z][A-Za-z0-9_]{3,})(?:[/?#]|$)/);
    return m ? m[1] : null;
  }

  function buildTelegramLinks(handle, query) {
    const cleanHandle = String(handle || "").replace(/^@/, "").trim();
    const encodedHandle = encodeURIComponent(cleanHandle);
    const q = String(query || "").trim();
    const encodedQ = encodeURIComponent(q);
    return {
      web: q
        ? "https://t.me/s/" + encodedHandle + "?q=" + encodedQ
        : "https://t.me/s/" + encodedHandle,
      app: "tg://resolve?domain=" + encodedHandle,
      google: q
        ? "https://www.google.com/search?q=site%3At.me%2F" + encodedHandle + "+" + encodedQ
        : "https://www.google.com/search?q=site%3At.me%2F" + encodedHandle,
    };
  }

  return {
    GROUP_ORDER,
    DEFAULT_SOURCES,
    DEFAULT_TAGS,
    TAGS,
    MODES,
    LIST_STATUSES,
    createDefaultState,
    isSafeHttpUrl,
    validateSourceUrl,
    parseTelegramHandle,
    cleanState,
    normArabic,
    normalizeDigits,
    extractIsbnCandidate,
    isIsbnFormat,
    isValidIsbn,
    isbn10to13,
    isbn13to10,
    buildFinalQuery,
    buildQueryVariants,
    getAllSources,
    groupSources,
    reindexAfterDelete,
    isTelegramSource,
    getTelegramHandleFromSource,
    buildTelegramLinks,
  };
});
