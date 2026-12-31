import test from "node:test";
import assert from "node:assert/strict";
import {
  bucketStart,
  lagosDay,
  periodKey,
  reportOptions,
  reportPeriod,
} from "../lib/commerce/report-period.ts";
import { dailyIdentity, visitSource } from "../lib/commerce/visitor.ts";
import { visitSummary } from "../lib/commerce/visit-summary.ts";
import { dashboard } from "../lib/commerce/insights.ts";

const now = Date.parse("2026-12-31T22:59:59Z");
test("Lagos reporting includes today, calendar months and every quarter through 20 years", () => {
  assert.equal(lagosDay(now + 1000), "2027-01-01");
  assert.equal(reportOptions.length, 86);
  for (let n = 3; n <= 240; n += 3) assert.equal(periodKey(n + "m"), n + "m");
  for (const value of [
    "241m",
    "243m",
    "0",
    "-1",
    "24000",
    "3m+1",
    "15months",
    ["7"],
  ])
    assert.equal(periodKey(value), "14");
  assert.equal(reportPeriod("1", now).start, "2026-12-31");
  assert.equal(reportPeriod("7", now).start, "2026-12-25");
  assert.equal(reportPeriod("1m", now).days, 31);
  assert.equal(reportPeriod("1m", Date.parse("2024-02-29")).days, 29);
  assert.equal(reportPeriod("1m", Date.parse("2025-02-28")).days, 28);
  assert.equal(
    reportPeriod("1m", Date.parse("2024-03-30")).start,
    "2024-02-29",
  );
  assert.equal(reportPeriod("15m", now).start, "2025-10-01");
  assert.equal(reportPeriod("15m", now).label, "Last 1 year 3 months");
  const span = reportPeriod("240m", now);
  assert.equal(span.start, "2007-01-01");
  assert.equal(span.days, 7305);
  const summary = visitSummary(span);
  const result = summary.result(
    dashboard(
      { orders: [], catalogue: [], visits: [], interest: [] },
      now,
      span.days,
    ).daily,
  );
  assert.equal(result.trend.length, 20);
  assert.equal(result.trend.at(-1)?.day, span.start);
  assert.equal(result.trend[0].end, span.end);
  const month = reportPeriod("9m", now);
  assert.equal(bucketStart(month.start, month), month.start);
  assert.equal(bucketStart("2026-12-31", month), "2026-12-28");
});
test("same day uses the same random key, a later day retains only a date", () => {
  const id = () => crypto.randomUUID();
  const a = dailyIdentity(null, "2026-12-03", id);
  const b = dailyIdentity(a.value, "2026-12-03", id);
  assert.deepEqual(a, b);
  const c = dailyIdentity(b.value, "2026-12-31", id);
  assert.equal(c.previousDay, "2026-12-03");
  assert.equal(c.value.includes(a.visitor), false);
  assert.equal(
    dailyIdentity(c.value, "2026-12-31", id).previousDay,
    c.previousDay,
  );
  assert.equal(
    dailyIdentity("2026-02-31.invalid.", "2026-12-31", id).previousDay,
    null,
  );
});
test("visitors count once per range and bucket. Older daily visits are preserved separately", () => {
  const range = reportPeriod("7", now);
  const summary = visitSummary(range);
  const sample = { views: 1, clicks: 2, measured: true };
  summary.add({ ...sample, day: "2026-12-23", guest: true });
  summary.add({
    ...sample,
    day: "2026-12-25",
    previousDay: "2026-12-23",
    guest: true,
    channel: "ChatGPT",
  });
  summary.add({
    ...sample,
    day: "2026-12-30",
    previousDay: "2026-12-25",
    signedIn: true,
  });
  summary.add({
    ...sample,
    day: "2026-12-30",
    signedIn: true,
    channel: "Google",
  });
  summary.add({ ...sample, day: "2026-12-31" });
  summary.add({ ...sample, day: "2026-12-31", measured: false });
  const report = dashboard(
    { visits: summary.visits, interest: [], orders: [], catalogue: [] },
    now,
    7,
  );
  assert.equal(report.totals.visitors, 5);
  const out = summary.result(report.daily);
  assert.deepEqual(out.current, {
    unique: 3,
    signedIn: 1,
    guests: 1,
    unknown: 1,
    legacy: 1,
  });
  assert.equal(out.previous.unique, 1);
  assert.equal(out.trend[1].signedIn, 2);
  assert.equal(out.daily[0].visitors, 2);
  assert.equal(out.channels.length, 3);
  assert.equal(out.firstMeasured, "2026-12-25");
  assert.doesNotMatch(JSON.stringify(out), /previousDay|_id/);
});
test("only known source labels reach the report", () => {
  const site = "https://www.adiressence.store/";
  assert.equal(visitSource(site + "?utm_source=chatgpt.com", ""), "ChatGPT");
  assert.equal(visitSource(site, "https://gemini.google.com/app"), "Gemini");
  assert.equal(
    visitSource(site, "https://www.google.com.ng/search?q=a"),
    "Google",
  );
  assert.equal(visitSource(site, "https://notgoogle.com/"), "Other referral");
  assert.equal(
    visitSource(site + "?utm_source=unknown_identifier", site),
    "Direct or unknown",
  );
  assert.equal(visitSource(site, ""), "Direct or unknown");
});
