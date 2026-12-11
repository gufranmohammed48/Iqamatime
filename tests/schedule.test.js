// Unit tests for the schedule engine (schedule.js).
// Run with: npm test   (uses Node's built-in test runner, no extra packages)

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");

// schedule.js is a plain browser script (no exports), so load it into its own context
const ctx = vm.createContext({ console, Intl, Date, Math });
vm.runInContext(fs.readFileSync(path.join(ROOT, "schedule.js"), "utf8"), ctx, { filename: "schedule.js" });
const S = vm.runInContext(
  "({ nthSunday, parseTime, pointKey, ruleMatches, sunsetMinutes, adhanTimes, minutesFor, iqamahForMasjid, PRAYER_KEYS })",
  ctx
);

const loadMasjid = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "masjids", `${id}.json`), "utf8"));
const MASJID_LIST = JSON.parse(fs.readFileSync(path.join(ROOT, "masjids", "index.json"), "utf8"));
const hm = (h, m) => h * 60 + m;

function* everyDay(year) {
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    yield [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  }
}

test("parseTime handles 12-hour and 24-hour times", () => {
  assert.equal(S.parseTime("6:35 AM"), hm(6, 35));
  assert.equal(S.parseTime("1:30 PM"), hm(13, 30));
  assert.equal(S.parseTime("12:00 PM"), hm(12, 0));
  assert.equal(S.parseTime("12:15 AM"), hm(0, 15));
  assert.equal(S.parseTime("13:30"), hm(13, 30));
  assert.equal(S.parseTime(" 7:05 pm "), hm(19, 5));
});

test("parseTime rejects bad input", () => {
  assert.throws(() => S.parseTime("7 PM"));
  assert.throws(() => S.parseTime("seven"));
  assert.throws(() => S.parseTime(""));
});

test("nthSunday finds the US daylight saving dates", () => {
  // DST starts the 2nd Sunday of March and ends the 1st Sunday of November
  assert.equal(S.nthSunday(2026, 2, 2), 8);
  assert.equal(S.nthSunday(2026, 10, 1), 1);
  assert.equal(S.nthSunday(2027, 2, 2), 14);
  assert.equal(S.nthSunday(2027, 10, 1), 7);
  assert.equal(S.nthSunday(2028, 2, 2), 12);
  assert.equal(S.nthSunday(2028, 10, 1), 5);
});

test("pointKey reads fixed dates and Nth-Sunday dates", () => {
  assert.equal(S.pointKey("03-05", 2026), 305);
  assert.equal(S.pointKey("03-sun2", 2026), 308);
  assert.equal(S.pointKey("11-sun1", 2027), 1107);
  assert.throws(() => S.pointKey("March 5", 2026));
});

test("ruleMatches: from/to/since are inclusive, until is exclusive", () => {
  const r = { from: "03-06", to: "03-10", until: "03-sun2" }; // 2026: Mar 8
  assert.equal(S.ruleMatches(r, 2026, 306), true);
  assert.equal(S.ruleMatches(r, 2026, 307), true);
  assert.equal(S.ruleMatches(r, 2026, 308), false);
  const s = { from: "03-06", to: "03-10", since: "03-sun2" };
  assert.equal(S.ruleMatches(s, 2026, 308), true);
  assert.equal(S.ruleMatches(s, 2026, 310), true);
  assert.equal(S.ruleMatches(s, 2026, 311), false);
});

test("IMOF Fajr jumps one hour on the daylight saving days", () => {
  const imof = loadMasjid("imof-davie");
  // 2026: DST starts Sun Mar 8, ends Sun Nov 1
  assert.equal(S.minutesFor(imof, "fajr", 2026, 3, 7), hm(5, 45));
  assert.equal(S.minutesFor(imof, "fajr", 2026, 3, 8), hm(6, 45));
  assert.equal(S.minutesFor(imof, "fajr", 2026, 10, 31), hm(6, 40));
  assert.equal(S.minutesFor(imof, "fajr", 2026, 11, 1), hm(5, 40));
  // 2027: DST ends Sun Nov 7, so Nov 6 is still on daylight time
  assert.equal(S.minutesFor(imof, "fajr", 2027, 11, 6), hm(6, 40));
  assert.equal(S.minutesFor(imof, "fajr", 2027, 11, 7), hm(5, 40));
});

test("sunset in Davie is close to published values", () => {
  const k = loadMasjid("khaleel-davie");
  // Published sunsets for Davie, FL: about 8:15 PM on Jun 21, about 5:36 PM on Dec 21
  assert.ok(Math.abs(S.sunsetMinutes(k, 2026, 6, 21) - hm(20, 15)) <= 3);
  assert.ok(Math.abs(S.sunsetMinutes(k, 2026, 12, 21) - hm(17, 36)) <= 3);
});

test("calculated adhan times are in order every day", () => {
  const k = loadMasjid("khaleel-davie");
  for (const [y, m, d] of everyDay(2026)) {
    const a = S.adhanTimes(k, y, m, d);
    const seq = [a.fajr, a.sunrise, a.zuhr, a.asr, a.maghrib, a.isha];
    for (let i = 1; i < seq.length; i++) {
      assert.ok(seq[i] > seq[i - 1], `adhan order broken on ${y}-${m}-${d}: ${JSON.stringify(a)}`);
    }
  }
});

test("Masjid e Khaleel: Maghrib is 5 minutes after sunset", () => {
  const k = loadMasjid("khaleel-davie");
  for (const [m, d] of [[1, 15], [6, 21], [11, 1], [12, 21]]) {
    assert.equal(S.minutesFor(k, "maghrib", 2026, m, d), S.sunsetMinutes(k, 2026, m, d) + 5);
  }
});

test("minAfterAdhan: iqamah is never earlier than the adhan allows", () => {
  const k = loadMasjid("khaleel-davie");
  for (const [y, m, d] of everyDay(2026)) {
    const a = S.adhanTimes(k, y, m, d);
    for (const p of ["fajr", "zuhr", "asr", "isha"]) {
      const rule = k.schedule[p];
      if (!rule.minAfterAdhan) continue;
      const t = S.minutesFor(k, p, y, m, d);
      assert.ok(t >= a[p] + rule.minAfterAdhan, `${p} too early on ${y}-${m}-${d}`);
      if (rule.round) assert.equal(t % rule.round, 0, `${p} not rounded on ${y}-${m}-${d}`);
    }
  }
});

test("Friday flag and Jumu'ah time", () => {
  const imof = loadMasjid("imof-davie");
  const fri = S.iqamahForMasjid(imof, 2026, 12, 11);
  assert.equal(fri.isFriday, true);
  assert.equal(fri.jumuah, S.parseTime(imof.jumuah));
  assert.equal(S.iqamahForMasjid(imof, 2026, 12, 12).isFriday, false);
});

for (const { id } of MASJID_LIST) {
  test(`${id}: every day of 2026-2028 has five iqamah times in order`, () => {
    const masjid = loadMasjid(id);
    for (const year of [2026, 2027, 2028]) {
      for (const [y, m, d] of everyDay(year)) {
        const t = S.iqamahForMasjid(masjid, y, m, d);
        const seq = S.PRAYER_KEYS.map((k) => t[k]);
        for (const v of seq) {
          assert.ok(Number.isInteger(v) && v >= 0 && v < 24 * 60, `${id} bad time on ${y}-${m}-${d}: ${v}`);
        }
        for (let i = 1; i < seq.length; i++) {
          assert.ok(seq[i] > seq[i - 1], `${id} out of order on ${y}-${m}-${d}: ${JSON.stringify(t)}`);
        }
      }
    }
  });
}
