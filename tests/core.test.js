"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../core.js");

test("normalizes Arabic diacritics, hamza, and whitespace", () => {
  assert.equal(Core.normArabic("إِحْيَاءُ   عُلُومِ الدِّينِ"), "احياء علوم الدين");
  assert.equal(Core.normArabic("أَلْفُ لَيْلَةٍ"), "الف ليلة");
});

test("validates and converts ISBN-10 and ISBN-13 including Arabic-Indic digits", () => {
  assert.equal(Core.extractIsbnCandidate("٩٧٨-٠-٣٠٦-٤٠٦١٥-٧"), "9780306406157");
  assert.equal(Core.isValidIsbn("9780306406157"), true);
  assert.equal(Core.isValidIsbn("9780306406158"), false);
  assert.equal(Core.isValidIsbn("0306406152"), true);
  assert.equal(Core.isbn10to13("0-306-40615-2"), "9780306406157");
  assert.equal(Core.isbn13to10("978-0-306-40615-7"), "0306406152");
  assert.equal(Core.isbn10to13("1234567890"), null);
});

test("builds query variants including stripped noise words and ISBN conversion", () => {
  const vars = Core.buildQueryVariants("تحميل كتاب المقدمة pdf");
  assert.ok(vars.includes("المقدمة"));
  assert.ok(vars.includes("مقدمة") || vars.includes("المقدمه"));

  const isbnVars = Core.buildQueryVariants("0306406152");
  assert.deepEqual(isbnVars, ["9780306406157"]);
});

test("builds final query for all, exact, isbn, and advanced fields", () => {
  assert.equal(Core.buildFinalQuery("البداية والنهاية", "exact", { au: "ابن كثير" }), '"البداية والنهاية" ابن كثير');
  assert.equal(
    Core.buildFinalQuery("زاد المعاد", "all", { ed: "الأرنؤوط", pb: "الرسالة" }),
    "زاد المعاد تحقيق الأرنؤوط الرسالة"
  );
  assert.equal(Core.buildFinalQuery("978-0-306-40615-7", "all", { au: "ignored" }), "9780306406157");
});

test("parses public Telegram handles and rejects private invite links", () => {
  assert.deepEqual(Core.parseTelegramHandle("@Al_eilm"), { ok: true, handle: "Al_eilm" });
  assert.deepEqual(Core.parseTelegramHandle("https://t.me/s/torathelhanabila?q=fiqh"), {
    ok: true,
    handle: "torathelhanabila",
  });
  assert.deepEqual(Core.parseTelegramHandle("https://t.me/+abc123"), { ok: false, reason: "private" });
  assert.deepEqual(Core.parseTelegramHandle("https://t.me/joinchat/xyz"), { ok: false, reason: "private" });
  assert.deepEqual(Core.parseTelegramHandle("ab"), { ok: false, reason: "invalid" });
});

test("validates custom source URLs consistently and rejects unsafe schemes", () => {
  assert.equal(Core.validateSourceUrl("https://example.com/search?q={q}"), true);
  assert.equal(Core.validateSourceUrl("http://example.com/search?q={q}"), true);
  assert.equal(Core.validateSourceUrl("javascript:alert('{q}')"), false);
  assert.equal(Core.validateSourceUrl("https://example.com/no-placeholder"), false);
});

test("groups sources without splitting duplicate headings and pins favorites first", () => {
  const all = Core.getAllSources(Core.createDefaultState());
  const grouped = Core.groupSources(all, { sha: true });
  const names = grouped.map((g) => g.name);
  assert.equal(names[0], "⭐ المفضلة");
  assert.equal(names.filter((n) => n === "عربية").length, 1);
  assert.equal(grouped[0].items[0].id, "sha");
});

test("cleanState sanitizes invalid values and preserves reading status", () => {
  const cleaned = Core.cleanState({
    fav: { sha: true, bad: "yes" },
    off: { web: true },
    tag: { wqf: 1, bad: 99 },
    custom: [
      { n: "Good", u: "https://example.com?q={q}" },
      { n: "Bad", u: "javascript:alert('{q}')" },
    ],
    tgc: [{ n: "MyChan", u: "valid_channel" }, { n: "Bad", u: "a" }],
    list: [
      { t: "مقدمة ابن خلدون", s: "reading", n: "ملاحظة", u: "https://example.com" },
      { t: "Unsafe URL", s: "unknown", u: "javascript:void(0)" },
    ],
    mode: "exact",
    lt: "reading",
  });
  assert.deepEqual(cleaned.fav, { sha: true });
  assert.deepEqual(cleaned.tag, { wqf: 1 });
  assert.equal(cleaned.custom.length, 1);
  assert.equal(cleaned.tgc.length, 1);
  assert.equal(cleaned.list[0].s, "reading");
  assert.equal(cleaned.list[1].s, "want");
  assert.equal(cleaned.list[1].u, "");
  assert.equal(cleaned.mode, "exact");
  assert.equal(cleaned.lt, "reading");
});

test("reindexAfterDelete shifts subsequent indices without touching other prefixes", () => {
  const updated = Core.reindexAfterDelete({ c0: true, c1: true, c2: true, t1: true, sha: true }, "c", 1);
  assert.deepEqual(updated, { c0: true, c1: true, t1: true, sha: true });
  const updatedTag = Core.reindexAfterDelete({ c0: 1, c2: 3, t0: 2 }, "c", 0);
  assert.deepEqual(updatedTag, { c1: 3, t0: 2 });
});

test("extracts public Telegram handle and builds web, app, and Google fallback links", () => {
  assert.equal(
    Core.getTelegramHandleFromSource({ id: "tth", tgBuiltIn: true, u: "https://t.me/s/torathelhanabila?q={q}" }),
    "torathelhanabila"
  );
  assert.equal(
    Core.getTelegramHandleFromSource({ id: "t0", tc: true, u: "https://t.me/s/Al_eilm?q={q}" }),
    "Al_eilm"
  );
  assert.equal(
    Core.getTelegramHandleFromSource({ id: "tg", u: "https://www.google.com/search?q=site:t.me+{q}" }),
    null
  );
  assert.equal(
    Core.getTelegramHandleFromSource({ id: "sha", u: "https://www.google.com/search?q=site:shamela.ws+{q}" }),
    null
  );

  const links = Core.buildTelegramLinks("@Al_eilm", "زاد المعاد");
  assert.equal(links.app, "tg://resolve?domain=Al_eilm");
  assert.equal(links.web, "https://t.me/s/Al_eilm?q=" + encodeURIComponent("زاد المعاد"));
  assert.equal(
    links.google,
    "https://www.google.com/search?q=site%3At.me%2FAl_eilm+" + encodeURIComponent("زاد المعاد")
  );
});
