(function () {
  "use strict";

  const Core = window.BookCore;
  const STORAGE_KEY = "booksearch.v1";
  const THEME_KEY = "booksearch.theme";
  const $ = (id) => document.getElementById(id);

  function mk(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // State
  let S = Core.createDefaultState();
  try {
    S = Core.cleanState(JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"));
  } catch {}

  try {
    if (!localStorage.getItem("booksearch.seed1")) {
      const seedUrl = "https://www.facebook.com/share/p/1FNf3kpi6u/";
      if (!S.list.some((x) => x.u === seedUrl)) {
        S.list.push({
          t: "درة عمر بن الخطاب - مشهور بن حسن آل سلمان",
          s: "want",
          n: "رابط منشور على فيسبوك",
          u: seedUrl,
        });
      }
      localStorage.setItem("booksearch.seed1", "1");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    }
  } catch {}

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    } catch {}
  };

  const tagOf = (id) => (S.tag[id] !== undefined ? S.tag[id] : Core.DEFAULT_TAGS[id] || 0);

  let cur = "";
  let seen = {};
  let aiVars = [];
  let activeFilter = "";
  let srcFilterQuery = "";
  let listFilterQuery = "";
  let setFilterQuery = "";
  let toastTimer = 0;

  const FILTERS = [
    ["", "الكل", () => true],
    ["fav", "المفضلة", (s) => Boolean(S.fav[s.id])],
    ["u", "الموحّد", (s) => s.g.startsWith("بحث موحّد")],
    ["c", "قنواتي", (s) => s.g === "قنواتي على تيليجرام"],
    ["a", "عربية", (s) => s.g === "عربية"],
    ["w", "عالمية", (s) => s.g === "عالمية"],
    ["f", "مجاني", (s) => tagOf(s.id) === 1],
    ["custom", "مصادري", (s) => Boolean(s.c)],
  ];

  // Theme management
  const THEMES = ["system", "light", "dark"];
  const THEME_LABELS = { system: "تلقائي حسب النظام", light: "الوضع الفاتح", dark: "الوضع الداكن" };
  const THEME_ICONS = { system: "◐", light: "☀", dark: "☾" };

  let theme = "system";
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (THEMES.includes(savedTheme)) theme = savedTheme;
  } catch {}

  function applyTheme(t) {
    theme = t;
    if (t === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", t);
    }
    $("themeIcon").textContent = THEME_ICONS[t];
    $("themeBtn").title = "المظهر: " + THEME_LABELS[t];
    $("themeBtn").setAttribute("aria-label", "تبديل المظهر (" + THEME_LABELS[t] + ")");
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {}
  }

  $("themeBtn").onclick = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    applyTheme(next);
    showToast("المظهر: " + THEME_LABELS[next]);
  };
  applyTheme(theme);

  // Toast notifications (with optional Undo action)
  function showToast(msg, actionLabel, onAction, duration) {
    clearTimeout(toastTimer);
    $("toastMsg").textContent = msg;
    const act = $("toastAction");
    if (actionLabel && typeof onAction === "function") {
      act.textContent = actionLabel;
      act.classList.remove("hidden");
      act.onclick = () => {
        clearTimeout(toastTimer);
        $("toast").classList.add("hidden");
        onAction();
      };
    } else {
      act.classList.add("hidden");
      act.onclick = null;
    }
    $("toast").classList.remove("hidden");
    toastTimer = setTimeout(() => {
      $("toast").classList.add("hidden");
    }, duration || 3400);
  }

  // URL sync for shareable links
  function getExtras() {
    return {
      au: $("au").value.trim(),
      ed: $("ed").value.trim(),
      pb: $("pb").value.trim(),
    };
  }

  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      if (cur) url.searchParams.set("q", cur);
      else url.searchParams.delete("q");
      if (S.mode !== "all") url.searchParams.set("mode", S.mode);
      else url.searchParams.delete("mode");
      window.history.replaceState(null, "", url.toString());
    } catch {}
  }

  // Rendering: modes & filters
  function drawModes() {
    const m = $("modes");
    m.textContent = "";
    Core.MODES.forEach(([k, label]) => {
      const b = mk("button", "chip" + (S.mode === k ? " on" : ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(S.mode === k));
      b.onclick = () => {
        S.mode = k;
        seen = {};
        save();
        syncUrl();
        drawModes();
        draw();
      };
      m.appendChild(b);
    });
  }

  function drawFilters() {
    const m = $("flt");
    m.textContent = "";
    const enabled = Core.getAllSources(S).filter((s) => !S.off[s.id]);
    FILTERS.forEach(([k, label, pred]) => {
      const count = enabled.filter(pred).length;
      if (k !== "" && count === 0 && activeFilter !== k) return;
      const b = mk("button", "chip" + (activeFilter === k ? " on" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", String(activeFilter === k));
      const lbl = mk("span", "", label);
      const cnt = mk("span", "chip-count", String(count));
      b.append(lbl, cnt);
      b.onclick = () => {
        activeFilter = k;
        drawFilters();
        draw();
      };
      m.appendChild(b);
    });
  }

  function updateClearBtn() {
    $("clearQBtn").classList.toggle("hidden", !$("q").value.length);
  }

  function getVisibleSources() {
    const pred = (FILTERS.find((f) => f[0] === activeFilter) || FILTERS[0])[2];
    const normFilter = Core.normArabic(srcFilterQuery).toLowerCase();
    return Core.getAllSources(S).filter((s) => {
      if (S.off[s.id]) return false;
      if (!pred(s)) return false;
      if (!normFilter) return true;
      return (
        Core.normArabic(s.n).toLowerCase().includes(normFilter) ||
        Core.normArabic(s.g).toLowerCase().includes(normFilter) ||
        Core.normArabic(s.d).toLowerCase().includes(normFilter)
      );
    });
  }

  function draw() {
    const box = $("res");
    box.textContent = "";
    const q = cur ? Core.buildFinalQuery(cur, S.mode, getExtras()) : "";
    const hasExtras = Boolean(getExtras().au || getExtras().ed || getExtras().pb);
    const visible = getVisibleSources();
    const groups = Core.groupSources(visible, S.fav);

    if (!groups.length) {
      box.appendChild(mk("div", "empty-state", "لا توجد مصادر مطابقة لهذا التصنيف أو البحث."));
    }

    groups.forEach((group) => {
      const h = mk("h2", "group-heading");
      h.append(mk("span", "", group.name), mk("span", "chip-count", "(" + group.items.length + ")"));
      box.appendChild(h);

      const grid = mk("div", "group-grid");
      group.items.forEach((s) => {
        const isTg = Core.isTelegramSource(s);
        const tgHandle = isTg ? Core.getTelegramHandleFromSource(s) : null;
        const w = mk(
          "div",
          "src" + (q ? "" : " off") + (seen[s.id] ? " seen" : "") + (tgHandle ? " src-tg" : "")
        );
        w.dataset.id = s.id;
        if (isTg) w.dataset.tg = "1";

        const mainRow = mk("div", "src-main");
        const a = mk("a", "src-link");
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const searchPayload = isTg ? cur : q;
        a.href = q ? s.u.replace("{q}", encodeURIComponent(searchPayload)) : "#";
        if (!q) {
          a.setAttribute("aria-disabled", "true");
          a.tabIndex = -1;
        }
        const title = mk("span", "src-title", s.n);
        const labelMeta = isTg && hasExtras ? "بالعنوان فقط" : s.d;
        const meta = mk("span", "src-meta", labelMeta + (seen[s.id] ? " ✓" : " ↗"));
        a.append(title, meta);
        const markSeen = () => {
          if (!q) return;
          seen[s.id] = 1;
          w.classList.add("seen");
          meta.textContent = labelMeta + " ✓";
          updateProgress(visible);
        };
        a.onclick = markSeen;

        const tg = tagOf(s.id);
        const tagBtn = mk("button", "tag t" + tg, Core.TAGS[tg]);
        tagBtn.type = "button";
        tagBtn.title = "اضغط لتغيير الوسم";
        tagBtn.onclick = () => {
          S.tag[s.id] = (tg + 1) % Core.TAGS.length;
          save();
          drawFilters();
          draw();
        };

        const starBtn = mk("button", "star" + (S.fav[s.id] ? " on" : ""), S.fav[s.id] ? "★" : "☆");
        starBtn.type = "button";
        starBtn.title = S.fav[s.id] ? "إزالة من المفضلة" : "تثبيت في المفضلة";
        starBtn.setAttribute("aria-label", starBtn.title + ": " + s.n);
        starBtn.onclick = () => {
          if (S.fav[s.id]) delete S.fav[s.id];
          else S.fav[s.id] = true;
          save();
          drawFilters();
          draw();
        };

        mainRow.append(a, tagBtn, starBtn);
        w.appendChild(mainRow);

        if (tgHandle) {
          const tgLinks = Core.buildTelegramLinks(tgHandle, cur);
          const bar = mk("div", "src-tg-bar");

          const handleEl = mk("span", "tg-handle", "@" + tgHandle);
          handleEl.dir = "ltr";

          const actions = mk("div", "tg-actions");

          const appLink = mk("a", "tg-pill", "فتح بالتطبيق ↗");
          appLink.href = tgLinks.app;
          appLink.title = "فتح القناة مباشرة في تطبيق تيليجرام";

          const gLink = mk("a", "tg-pill", "بحث عبر قوقل ↗");
          gLink.target = "_blank";
          gLink.rel = "noopener noreferrer";
          gLink.href = q ? tgLinks.google : "#";
          gLink.title = "بحث احتياطي في Google داخل القناة عند تعذر معاينة الويب";
          if (!q) {
            gLink.setAttribute("aria-disabled", "true");
            gLink.tabIndex = -1;
          } else {
            gLink.onclick = markSeen;
          }

          actions.append(appLink, gLink);
          bar.append(handleEl, actions);
          w.appendChild(bar);
        }

        grid.appendChild(w);
      });
      box.appendChild(grid);
    });

    // Smart local query variants
    const varsBox = $("vars");
    varsBox.textContent = "";
    if (cur) {
      Core.buildQueryVariants(cur).forEach((v) => {
        const isConvertedIsbn = Core.isIsbnFormat(v);
        const c = mk("button", "chip", isConvertedIsbn ? "ISBN بديل: " + v : v);
        c.type = "button";
        c.onclick = () => {
          $("q").value = v;
          run();
        };
        varsBox.appendChild(c);
      });
    }
    aiVars.forEach((v) => {
      const c = mk("button", "chip", "✨ " + v);
      c.type = "button";
      c.onclick = () => {
        $("q").value = v;
        run();
      };
      varsBox.appendChild(c);
    });

    // Info bar & ISBN check
    const dg = Core.extractIsbnCandidate(cur);
    const isIsbn = Core.isIsbnFormat(dg);
    let infoMsg = "";
    if (cur) {
      if (isIsbn) {
        infoMsg = Core.isValidIsbn(dg)
          ? "رقم ISBN-" + dg.length + " صحيح ✓"
          : "⚠ رقم ISBN غير صحيح (تحقق من الرقم الأخير)";
      } else if (S.mode === "isbn") {
        infoMsg = "هذا ليس ISBN صالحاً (10 أو 13 خانة)، سيُبحث به كنص عادي.";
      } else if (q !== cur) {
        infoMsg = "صيغة البحث النهائية: " + q;
      }
    }
    $("infoText").textContent = infoMsg;
    updateProgress(visible);

    // Search history
    const histBox = $("hist");
    histBox.textContent = "";
    $("histSection").classList.toggle("hidden", !S.hist.length);
    S.hist.forEach((x) => {
      const c = mk("button", "chip", x);
      c.type = "button";
      c.onclick = () => {
        $("q").value = x;
        run();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      histBox.appendChild(c);
    });
  }

  function updateProgress(visibleSources) {
    const list = visibleSources || getVisibleSources();
    const openedCount = list.filter((s) => seen[s.id]).length;
    const showProgress = Boolean(cur && openedCount > 0);
    $("progressWrap").classList.toggle("hidden", !showProgress);
    if (showProgress) {
      $("progressText").textContent = openedCount + " / " + list.length + " مفتوح";
    }
    $("infoBar").classList.toggle("hidden", !$("infoText").textContent && !showProgress);
  }

  function run() {
    const q = $("q").value.trim();
    cur = q;
    seen = {};
    aiVars = [];
    updateClearBtn();
    if (q) {
      S.hist = [q].concat(S.hist.filter((x) => x !== q)).slice(0, 12);
      save();
    }
    syncUrl();
    drawFilters();
    draw();
  }

  // Events: search & actions
  $("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    run();
  });

  $("q").addEventListener("input", updateClearBtn);

  $("clearQBtn").onclick = () => {
    $("q").value = "";
    updateClearBtn();
    run();
    $("q").focus();
  };

  ["au", "ed", "pb"].forEach((id) =>
    $(id).addEventListener("input", () => {
      seen = {};
      draw();
    })
  );

  $("srcSearch").addEventListener("input", (e) => {
    srcFilterQuery = e.target.value;
    draw();
  });

  $("listSearch").addEventListener("input", (e) => {
    listFilterQuery = e.target.value;
    drawList();
  });

  $("resetSeenBtn").onclick = () => {
    seen = {};
    draw();
    showToast("تمت إعادة ضبط علامات المصادر المفتوحة");
  };

  $("clearHistBtn").onclick = () => {
    const backup = S.hist.slice();
    S.hist = [];
    save();
    draw();
    showToast("تم مسح سجل البحث", "تراجع", () => {
      S.hist = backup;
      save();
      draw();
    }, 5500);
  };

  $("nextBtn").onclick = () => {
    if (!cur) {
      showToast("اكتب عنوان الكتاب أولاً ثم اضغط بحث");
      $("q").focus();
      return;
    }
    const ws = [...document.querySelectorAll(".src:not(.off)")];
    const nx = ws.find((x) => !seen[x.dataset.id]);
    if (!nx) {
      showToast("فتحت كل المصادر الظاهرة لهذا البحث ✓");
      return;
    }
    const name = nx.querySelector(".src-title").textContent;
    const left = ws.filter((x) => !seen[x.dataset.id]).length - 1;
    nx.querySelector("a").click();
    showToast("فُتح: " + name + " — المتبقي " + left);
  };

  $("chnBtn").onclick = () => {
    if (!cur) {
      showToast("اكتب عنوان الكتاب أولاً ثم اضغط بحث");
      $("q").focus();
      return;
    }
    if (activeFilter !== "" && activeFilter !== "c") {
      activeFilter = "c";
      drawFilters();
      draw();
    }
    const ws = [...document.querySelectorAll(".src:not(.off)[data-tg='1']")];
    if (!ws.length) {
      showToast("لا توجد قنوات تيليجرام مفعّلة. أضف قناة من الإعدادات.");
      return;
    }
    const nx = ws.find((x) => !seen[x.dataset.id]);
    if (!nx) {
      showToast("فتحت كل القنوات لهذا البحث ✓");
      return;
    }
    const name = nx.querySelector(".src-title").textContent;
    const left = ws.filter((x) => !seen[x.dataset.id]).length - 1;
    nx.querySelector("a").click();
    showToast("فُتحت القناة: " + name + " — المتبقي " + left);
  };

  $("copyBtn").onclick = async () => {
    const q = $("q").value.trim() || cur;
    if (!q) {
      showToast("اكتب اسم كتاب لنسخ رابط البحث");
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("q", q);
    if (S.mode !== "all") url.searchParams.set("mode", S.mode);
    else url.searchParams.delete("mode");
    const text = url.toString();
    try {
      await navigator.clipboard.writeText(text);
      showToast("نُسخ رابط البحث المباشر ✓");
    } catch {
      showToast("تعذر النسخ التلقائي — يمكنك نسخ الرابط من شريط العنوان");
    }
  };

  // Live book metadata lookup (Open Library + Google Books)
  async function fetchBookMetadata() {
    const query = ($("q").value.trim() || cur).trim();
    if (!query) {
      showToast("اكتب عنوان الكتاب أو رقم ISBN أولاً");
      $("q").focus();
      return;
    }
    if (!cur) run();

    const section = $("metaSection");
    const status = $("metaStatus");
    const grid = $("metaGrid");
    section.classList.remove("hidden");
    status.textContent = "جارٍ البحث عن بيانات وأغلفة الكتاب من Google Books وOpen Library…";
    grid.textContent = "";

    const digits = Core.extractIsbnCandidate(query);
    const isIsbn = Core.isIsbnFormat(digits);
    const gbQuery = isIsbn ? "isbn:" + digits : query;
    const olUrl = isIsbn
      ? "https://openlibrary.org/search.json?isbn=" + encodeURIComponent(digits) + "&limit=4"
      : "https://openlibrary.org/search.json?q=" + encodeURIComponent(query) + "&limit=4";
    const gbUrl =
      "https://www.googleapis.com/books/v1/volumes?q=" +
      encodeURIComponent(gbQuery) +
      "&maxResults=4&printType=books";

    const [gbRes, olRes] = await Promise.allSettled([
      fetch(gbUrl).then((r) => (r.ok ? r.json() : null)),
      fetch(olUrl).then((r) => (r.ok ? r.json() : null)),
    ]);

    const cards = [];
    const seenKeys = new Set();

    if (gbRes.status === "fulfilled" && gbRes.value && Array.isArray(gbRes.value.items)) {
      gbRes.value.items.forEach((item) => {
        const info = item.volumeInfo || {};
        const title = info.title || "";
        if (!title) return;
        const author = Array.isArray(info.authors) ? info.authors.join("، ") : "";
        const key = Core.normArabic(title + " " + author).toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        const ids = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
        const isbn = (ids.find((x) => x.type === "ISBN_13") || ids[0] || {}).identifier || "";
        const rawThumb = info.imageLinks ? info.imageLinks.thumbnail || info.imageLinks.smallThumbnail : "";
        const cover = rawThumb ? rawThumb.replace(/^http:\/\//, "https://") : "";
        cards.push({
          title,
          author,
          year: info.publishedDate ? info.publishedDate.slice(0, 4) : "",
          publisher: info.publisher || "",
          isbn,
          cover,
          link: Core.isSafeHttpUrl(info.infoLink) ? info.infoLink : "",
          source: "Google Books",
        });
      });
    }

    if (olRes.status === "fulfilled" && olRes.value && Array.isArray(olRes.value.docs)) {
      olRes.value.docs.forEach((doc) => {
        const title = doc.title || "";
        if (!title) return;
        const author = Array.isArray(doc.author_name) ? doc.author_name.slice(0, 2).join("، ") : "";
        const key = Core.normArabic(title + " " + author).toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        const cover = doc.cover_i ? "https://covers.openlibrary.org/b/id/" + doc.cover_i + "-M.jpg" : "";
        const isbn = Array.isArray(doc.isbn) ? doc.isbn[0] || "" : "";
        cards.push({
          title,
          author,
          year: doc.first_publish_year ? String(doc.first_publish_year) : "",
          publisher: Array.isArray(doc.publisher) ? doc.publisher[0] || "" : "",
          isbn,
          cover,
          link: doc.key ? "https://openlibrary.org" + doc.key : "",
          source: "Open Library",
        });
      });
    }

    if (!cards.length) {
      const bothFailed = gbRes.status === "rejected" && olRes.status === "rejected";
      status.textContent = bothFailed
        ? "تعذر الاتصال بمصادر البيانات الآن (قد تكون غير متاحة مؤقتاً). لا تزال روابط البحث بالأسفل جاهزة."
        : "لم يُعثر على بطاقات مطابقة في الفهارس المفتوحة. جرّب صياغة أقصر أو ابحث عبر الروابط بالأسفل.";
      return;
    }

    status.textContent = "عُثر على " + cards.length + " نتائج مقترحة:";
    cards.forEach((card) => {
      const el = mk("article", "meta-card");
      if (card.cover) {
        const img = mk("img", "meta-cover");
        img.src = card.cover;
        img.alt = "غلاف " + card.title;
        img.loading = "lazy";
        img.onerror = () => {
          const ph = mk("div", "meta-cover-placeholder", card.title.charAt(0) || "ك");
          img.replaceWith(ph);
        };
        el.appendChild(img);
      } else {
        el.appendChild(mk("div", "meta-cover-placeholder", card.title.charAt(0) || "ك"));
      }

      const info = mk("div", "meta-info");
      info.appendChild(mk("div", "meta-title", card.title));
      if (card.author) info.appendChild(mk("div", "meta-author", card.author));
      const detailParts = [card.year, card.publisher, card.isbn ? "ISBN: " + card.isbn : "", card.source].filter(Boolean);
      if (detailParts.length) info.appendChild(mk("div", "meta-detail", detailParts.join(" · ")));

      const acts = mk("div", "meta-actions");
      const useBtn = mk("button", "btn", "بحث به");
      useBtn.type = "button";
      useBtn.onclick = () => {
        $("q").value = card.title;
        run();
      };
      const saveBtn = mk("button", "btn", "＋ لقائمتي");
      saveBtn.type = "button";
      saveBtn.onclick = () => {
        addToReadingList(card.title, [card.author, card.year, card.publisher].filter(Boolean).join(" — "), card.link);
      };
      acts.append(useBtn, saveBtn);
      if (card.link && Core.isSafeHttpUrl(card.link)) {
        const a = mk("a", "btn", "تفاصيل ↗");
        a.href = card.link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        acts.appendChild(a);
      }
      info.appendChild(acts);
      el.appendChild(info);
      grid.appendChild(el);
    });
  }

  $("metaBtn").onclick = fetchBookMetadata;
  $("closeMetaBtn").onclick = () => $("metaSection").classList.add("hidden");

  // Reading list
  function addToReadingList(title, note, url) {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      showToast("اكتب اسم الكتاب أولاً");
      return;
    }
    if (S.list.some((x) => Core.normArabic(x.t) === Core.normArabic(cleanTitle))) {
      showToast("الكتاب موجود مسبقاً في قائمتك");
      return;
    }
    S.list.unshift({
      t: cleanTitle,
      s: "want",
      n: note || "",
      u: url && Core.isSafeHttpUrl(url) ? url : "",
    });
    S.lt = "want";
    save();
    drawList();
    showToast("أُضيف إلى «أريد قراءته» ✓");
  }

  $("addBtn").onclick = () => addToReadingList($("q").value.trim(), "", "");

  function drawList() {
    const tabs = $("ltabs");
    tabs.textContent = "";
    Core.LIST_STATUSES.forEach(([k, label]) => {
      const count = S.list.filter((x) => (x.s || "want") === k).length;
      const b = mk("button", "chip" + (S.lt === k ? " on" : ""));
      b.type = "button";
      b.role = "tab";
      b.setAttribute("aria-selected", String(S.lt === k));
      b.append(mk("span", "", label), mk("span", "chip-count", String(count)));
      b.onclick = () => {
        S.lt = k;
        save();
        drawList();
      };
      tabs.appendChild(b);
    });

    $("listSearch").classList.toggle("hidden", S.list.length < 3);

    const box = $("list");
    box.textContent = "";
    const qNorm = Core.normArabic(listFilterQuery).toLowerCase();
    const items = S.list
      .map((x, idx) => [x, idx])
      .filter(([x]) => (x.s || "want") === S.lt)
      .filter(([x]) => {
        if (!qNorm) return true;
        return (
          Core.normArabic(x.t).toLowerCase().includes(qNorm) ||
          Core.normArabic(x.n || "").toLowerCase().includes(qNorm)
        );
      });

    if (!items.length) {
      const emptyMsg = qNorm
        ? "لا توجد كتب مطابقة في هذه القائمة."
        : "القائمة فارغة. ابحث عن كتاب ثم اضغط «＋ لقائمتي».";
      box.appendChild(mk("div", "empty-state", emptyMsg));
      return;
    }

    items.forEach(([x, idx]) => {
      const card = mk("div", "li");

      const titleInput = mk("input", "li-title-input");
      titleInput.type = "text";
      titleInput.dir = "auto";
      titleInput.value = x.t;
      titleInput.setAttribute("aria-label", "عنوان الكتاب");
      titleInput.onchange = () => {
        const next = titleInput.value.trim();
        if (!next) {
          titleInput.value = x.t;
          return;
        }
        x.t = next;
        save();
      };
      card.appendChild(titleInput);

      const fields = mk("div", "li-fields");
      const noteInput = mk("input");
      noteInput.type = "text";
      noteInput.dir = "auto";
      noteInput.placeholder = "ملاحظة (مؤلف، طبعة، رقم صفحة…)";
      noteInput.value = x.n || "";
      noteInput.onchange = () => {
        x.n = noteInput.value;
        save();
      };

      const urlInput = mk("input");
      urlInput.type = "text";
      urlInput.dir = "ltr";
      urlInput.placeholder = "رابط الكتاب (اختياري https://...)";
      urlInput.value = x.u || "";
      urlInput.onchange = () => {
        const val = urlInput.value.trim();
        if (val && !Core.isSafeHttpUrl(val)) {
          showToast("يجب أن يبدأ الرابط بـ http:// أو https://");
          urlInput.value = x.u || "";
          return;
        }
        x.u = val;
        save();
        drawList();
      };
      fields.append(noteInput, urlInput);
      card.appendChild(fields);

      const acts = mk("div", "li-actions");

      const searchBtn = mk("button", "btn", "🔍 بحث");
      searchBtn.type = "button";
      searchBtn.onclick = () => {
        $("q").value = x.t;
        run();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      acts.appendChild(searchBtn);

      if (x.u && Core.isSafeHttpUrl(x.u)) {
        const openA = mk("a", "btn", "فتح الرابط ↗");
        openA.href = x.u;
        openA.target = "_blank";
        openA.rel = "noopener noreferrer";
        acts.appendChild(openA);
      }

      const copyItemBtn = mk("button", "btn", "نسخ");
      copyItemBtn.type = "button";
      copyItemBtn.onclick = async () => {
        const text = [x.t, x.n, x.u].filter(Boolean).join(" — ");
        try {
          await navigator.clipboard.writeText(text);
          showToast("تم نسخ بيانات الكتاب ✓");
        } catch {
          showToast("تعذر النسخ التلقائي");
        }
      };
      acts.appendChild(copyItemBtn);

      const statusSel = mk("select", "li-status-select");
      statusSel.setAttribute("aria-label", "حالة القراءة");
      Core.LIST_STATUSES.forEach(([k, label]) => {
        const opt = mk("option", "", label);
        opt.value = k;
        if ((x.s || "want") === k) opt.selected = true;
        statusSel.appendChild(opt);
      });
      statusSel.onchange = () => {
        x.s = statusSel.value;
        save();
        drawList();
        showToast("نُقل إلى «" + Core.LIST_STATUSES.find((s) => s[0] === x.s)[1] + "»");
      };
      acts.appendChild(statusSel);

      const delBtn = mk("button", "btn btn-danger", "حذف");
      delBtn.type = "button";
      delBtn.onclick = () => {
        const removed = S.list.splice(idx, 1)[0];
        save();
        drawList();
        showToast("حُذف «" + removed.t + "»", "تراجع", () => {
          S.list.splice(Math.min(idx, S.list.length), 0, removed);
          save();
          drawList();
        }, 6000);
      };
      acts.appendChild(delBtn);

      card.appendChild(acts);
      box.appendChild(card);
    });
  }

  $("exportListBtn").onclick = () => {
    if (!S.list.length) {
      showToast("قائمة القراءة فارغة");
      return;
    }
    const lines = ["# قائمتي — باحث الكتب", ""];
    Core.LIST_STATUSES.forEach(([k, label]) => {
      const items = S.list.filter((x) => (x.s || "want") === k);
      if (!items.length) return;
      lines.push("## " + label + " (" + items.length + ")");
      items.forEach((x) => {
        lines.push("- " + x.t + (x.n ? " — " + x.n : "") + (x.u ? " (" + x.u + ")" : ""));
      });
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    downloadBlob(blob, "book-list.md");
    showToast("تم تنزيل قائمة القراءة (book-list.md) ✓");
  };

  function downloadBlob(blob, filename) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Settings dialog
  const dialog = $("settingsDialog");

  function drawSettings() {
    const t = $("tg");
    t.textContent = "";
    const normFilter = Core.normArabic(setFilterQuery).toLowerCase();
    const sources = Core.getAllSources(S).filter(
      (s) => !normFilter || Core.normArabic(s.n).toLowerCase().includes(normFilter) || Core.normArabic(s.g).toLowerCase().includes(normFilter)
    );
    const byGroup = new Map();
    sources.forEach((s) => {
      if (!byGroup.has(s.g)) byGroup.set(s.g, []);
      byGroup.get(s.g).push(s);
    });

    byGroup.forEach((items, groupName) => {
      const head = mk("div", "toggle-group-head");
      const allOn = items.every((s) => !S.off[s.id]);
      head.appendChild(mk("span", "", groupName + " (" + items.length + ")"));
      const toggleAll = mk("button", "link-btn", allOn ? "تعطيل القسم" : "تفعيل القسم");
      toggleAll.type = "button";
      toggleAll.onclick = () => {
        items.forEach((s) => {
          S.off[s.id] = allOn;
        });
        save();
        drawSettings();
        drawFilters();
        draw();
      };
      head.appendChild(toggleAll);
      t.appendChild(head);

      items.forEach((s) => {
        const row = mk("div", "toggle-row");
        const label = mk("label");
        const cb = mk("input");
        cb.type = "checkbox";
        cb.checked = !S.off[s.id];
        cb.onchange = () => {
          S.off[s.id] = !cb.checked;
          save();
          drawFilters();
          draw();
        };
        label.append(cb, mk("span", "", s.n));
        row.appendChild(label);

        if (s.c || s.tc) {
          const del = mk("button", "btn btn-danger", "حذف");
          del.type = "button";
          del.style.cssText = "padding:3px 9px;font-size:12px;box-shadow:none";
          del.onclick = () => {
            const p = s.id[0];
            const i = Number(s.id.slice(1));
            (s.tc ? S.tgc : S.custom).splice(i, 1);
            S.off = Core.reindexAfterDelete(S.off, p, i);
            S.tag = Core.reindexAfterDelete(S.tag, p, i);
            S.fav = Core.reindexAfterDelete(S.fav, p, i);
            save();
            drawSettings();
            drawFilters();
            draw();
            showToast("حُذف «" + s.n + "»");
          };
          row.appendChild(del);
        }
        t.appendChild(row);
      });
    });
  }

  $("gearBtn").onclick = () => {
    drawSettings();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  };

  $("closeSettingsBtn").onclick = () => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog && typeof dialog.close === "function") dialog.close();
  });

  $("setFilter").addEventListener("input", (e) => {
    setFilterQuery = e.target.value;
    drawSettings();
  });

  $("ca").onclick = () => {
    const n = $("cn").value.trim();
    const u = $("cu").value.trim();
    if (!n || !Core.validateSourceUrl(u)) {
      showToast("تأكد من الاسم، ومن أن الرابط يبدأ بـ http/https ويحتوي {q}");
      return;
    }
    S.custom.push({ n, u });
    save();
    $("cn").value = "";
    $("cu").value = "";
    drawSettings();
    drawFilters();
    draw();
    showToast("أُضيف المصدر «" + n + "» ✓");
  };

  $("ta").onclick = () => {
    const n = $("tn").value.trim();
    const parsed = Core.parseTelegramHandle($("tu").value);
    if (!parsed.ok) {
      showToast(
        parsed.reason === "private"
          ? "روابط الدعوة الخاصة لا يمكن البحث داخلها. استخدم معرّف القناة العام."
          : "اكتب اسماً للقناة، ومعرّفها مثل @name أو رابطها t.me/name"
      );
      return;
    }
    if (!n) {
      showToast("اكتب اسماً للقناة أولاً");
      return;
    }
    if (S.tgc.some((c) => c.u.toLowerCase() === parsed.handle.toLowerCase())) {
      showToast("القناة مضافة مسبقاً");
      return;
    }
    S.tgc.push({ n, u: parsed.handle });
    save();
    $("tn").value = "";
    $("tu").value = "";
    drawSettings();
    drawFilters();
    draw();
    showToast("أُضيفت قناة «" + n + "» ✓");
  };

  // Backup & Import
  $("exBtn").onclick = () => {
    $("bk").value = JSON.stringify(S, null, 2);
    showToast("عُرضت النسخة الاحتياطية في الصندوق");
  };

  $("dlBackupBtn").onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, "book-search-backup.json");
    showToast("تم تنزيل النسخة الاحتياطية ✓");
  };

  function importRawJson(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
      S = Core.cleanState(parsed);
      save();
      drawModes();
      drawSettings();
      drawFilters();
      draw();
      drawList();
      showToast("تم استيراد النسخة الاحتياطية ✓");
    } catch {
      showToast("ملف أو نص JSON غير صالح");
    }
  }

  $("imBtn").onclick = () => importRawJson($("bk").value);

  $("upBackupInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importRawJson(String(reader.result || ""));
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  });

  let resetTimer = 0;
  $("rsBtn").onclick = () => {
    const b = $("rsBtn");
    if (!resetTimer) {
      b.textContent = "اضغط للتأكيد";
      resetTimer = setTimeout(() => {
        resetTimer = 0;
        b.textContent = "إعادة ضبط";
      }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetTimer = 0;
    b.textContent = "إعادة ضبط";
    S = Core.createDefaultState();
    save();
    drawModes();
    drawSettings();
    drawFilters();
    draw();
    drawList();
    showToast("أُعيد ضبط الإعدادات إلى الوضع الافتراضي");
  };

  // Optional Claude AI hook (if ever opened inside Claude runtime)
  (async () => {
    try {
      if (!(window.claude && claude.use)) return;
      const sm = await claude.use("sample");
      if (!sm) return;
      const b = $("aiBtn");
      b.classList.remove("hidden");
      b.onclick = async () => {
        const q = $("q").value.trim();
        if (!q) {
          showToast("اكتب شيئاً أولاً");
          return;
        }
        showToast("جارٍ التحليل…");
        try {
          const r = await sm.json(
            "المستخدم يبحث عن كتاب بهذا النص: " +
              q +
              '\nصحّح الأخطاء الإملائية إن وجدت، واذكر العنوان الأرجح والمؤلف والعنوان بالإنجليزية إن وُجد. لا تخترع كتباً؛ إن لم تكن متأكداً اترك الحقل فارغاً. أجب بـ JSON فقط بهذا الشكل: {"title":"","author":"","english":"","note":""}'
          );
          if ($("q").value.trim() !== q) return;
          aiVars = [
            r.title && r.title + (r.author ? " " + r.author : ""),
            r.title,
            r.english,
            r.author,
          ].filter((x, i, a) => x && a.indexOf(x) === i);
          draw();
          showToast(r.note || "اختر اقتراحاً لتبحث به");
        } catch {
          showToast("تعذر الاقتراح الآن");
        }
      };
    } catch {}
  })();

  // Voice search (where supported)
  (() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const m = $("micBtn");
    m.classList.remove("hidden");
    let rec = null;
    let on = false;
    let got = false;
    m.onclick = () => {
      if (on && rec) {
        rec.stop();
        return;
      }
      showToast("جارٍ تشغيل الميكروفون…");
      try {
        rec = new SR();
        rec.lang = "ar-IQ";
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onstart = () => {
          on = true;
          got = false;
          m.textContent = "⏹";
          showToast("تكلّم الآن…");
        };
        rec.onresult = (e) => {
          got = true;
          $("q").value = e.results[0][0].transcript;
          run();
        };
        rec.onerror = (e) => {
          got = true;
          $("q").focus();
          showToast(
            e.error === "not-allowed" || e.error === "service-not-allowed"
              ? "الميكروفون غير مسموح في هذه الصفحة."
              : "تعذر التعرف على الصوت، حاول مرة أخرى"
          );
        };
        rec.onend = () => {
          on = false;
          m.textContent = "🎤";
          if (!got) showToast("لم يصل صوت. حاول مرة أخرى.");
        };
        rec.start();
      } catch {
        showToast("البحث الصوتي غير متاح هنا.");
      }
    };
  })();

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName) && !dialog.open) {
      e.preventDefault();
      $("q").focus();
    }
  });

  // Boot from URL parameters (?q=...&mode=...)
  try {
    const params = new URLSearchParams(window.location.search);
    const paramMode = params.get("mode");
    if (paramMode && ["all", "exact", "isbn"].includes(paramMode)) S.mode = paramMode;
    const paramQ = params.get("q");
    if (paramQ) {
      $("q").value = paramQ;
      cur = paramQ.trim();
    }
  } catch {}

  updateClearBtn();
  drawModes();
  drawFilters();
  drawList();
  draw();
})();
