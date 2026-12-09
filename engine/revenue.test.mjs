import assert from "node:assert/strict";
import test from "node:test";
import { invoke } from "../index.mjs";

const ctx = { logger() {} };

test("a period diagnosis separates cash, pipeline, direct costs and funnel rates", () => {
  const result = invoke("revenue.diagnose", {
    period: "2026-12",
    collected: 4000,
    invoiced: 2000,
    contracted: 6000,
    pipeline: 12000,
    cashTarget: 10000,
    directCashCosts: 1200,
    stages: [
      { name: "inquiries", count: 100 },
      { name: "qualified", count: 40 },
      { name: "sales", count: 8 },
    ],
  }, ctx);
  assert.ok(result.ok, result.message);
  assert.equal(result.data.cashAfterDirectCosts, 2800);
  assert.equal(result.data.cashTargetGap, 6000);
  assert.equal(result.data.evidence.pipeline, 12000);
  assert.deepEqual(result.data.conversions.map(({ rate }) => rate), [0.4, 0.2]);
  assert.match(result.data.warnings.join(" "), /same cohort/);
});

test("a diagnosis keeps unknowns unknown and rejects invalid counts", () => {
  const result = invoke("revenue.diagnose", {
    period: "this month", stages: [{ name: "inquiries", count: 0 }, { name: "sales", count: 2 }],
  }, ctx);
  assert.ok(result.ok, result.message);
  assert.equal(result.data.cashAfterDirectCosts, null);
  assert.equal(result.data.cashTargetGap, null);
  assert.equal(result.data.conversions[0].rate, null);
  assert.equal(result.data.conversions[0].comparable, false);
  assert.match(result.data.warnings.join(" "), /later stage/);
  const mismatched = invoke("revenue.diagnose", { period: "month", stages: [
    { name: "inquiries", count: 3 }, { name: "sales", count: 4 },
  ] }, ctx);
  assert.equal(mismatched.data.conversions[0].rate, null);
  assert.equal(invoke("revenue.diagnose", { period: "month", collected: -1 }, ctx).ok, false);
  assert.equal(invoke("revenue.diagnose", { period: "month", stages: [{ name: "calls", count: 1.5 }] }, ctx).ok, false);
});
