import { diagnoseRevenue } from "../../engine/revenue.mjs";
import { array, number, object, register, string } from "../registry.mjs";

register({
  name: "revenue.diagnose",
  description: "Summarize a supplied revenue period and funnel, separating collected cash from prospects. cashTarget and directCashCosts refer to cash in the same period.",
  input: object({
    period: string,
    currency: string,
    collected: number,
    invoiced: number,
    contracted: number,
    pipeline: number,
    cashTarget: number,
    directCashCosts: number,
    stages: array(object({ name: string, count: number }, ["name", "count"])),
  }, ["period"]),
  output: { type: "object" },
  handler: diagnoseRevenue,
});
