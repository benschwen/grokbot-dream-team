/**
 * Summarize the numbers provided for one comparable period.
 * Amounts are evidence supplied by the caller, not inferred revenue.
 */
export function diagnoseRevenue(input) {
  const amounts = ["collected", "invoiced", "contracted", "pipeline", "cashTarget", "directCashCosts"];
  for (const field of amounts) {
    if (input[field] !== undefined && input[field] < 0) {
      throw new Error(`${field} must be nonnegative.`);
    }
  }
  const stages = input.stages || [];
  const names = new Set();
  for (const stage of stages) {
    if (stage.count < 0 || !Number.isInteger(stage.count)) throw new Error("Stage counts must be nonnegative integers.");
    if (names.has(stage.name.toLowerCase())) throw new Error("Stage names must be unique.");
    names.add(stage.name.toLowerCase());
  }

  const conversions = stages.slice(1).map((stage, index) => {
    const previous = stages[index];
    return {
      from: previous.name,
      to: stage.name,
      numerator: stage.count,
      denominator: previous.count,
      rate: previous.count > 0 && stage.count <= previous.count ? stage.count / previous.count : null,
      comparable: stage.count <= previous.count && previous.count > 0,
    };
  });
  const warnings = [];
  if (conversions.some((item) => item.numerator > item.denominator)) {
    warnings.push("A later stage exceeds the preceding stage. Check cohort and period definitions before interpreting its rate.");
  }
  if (input.collected === undefined) warnings.push("Cash collected was not supplied.");
  if (input.directCashCosts !== undefined && input.collected === undefined) {
    warnings.push("Direct costs cannot be compared with an unknown collected amount.");
  }
  if (stages.length) {
    warnings.push("Stage conversion assumes the counts follow the same cohort. Verify that assumption.");
  }
  const cashAfterDirectCosts = input.collected !== undefined && input.directCashCosts !== undefined
    ? input.collected - input.directCashCosts : null;
  const gap = input.cashTarget !== undefined && input.collected !== undefined
    ? Math.max(0, input.cashTarget - input.collected) : null;

  return {
    period: input.period,
    currency: input.currency || "USD",
    evidence: Object.fromEntries(amounts.filter((field) => input[field] !== undefined).map((field) => [field, input[field]])),
    cashAfterDirectCosts,
    cashTargetGap: gap,
    stages,
    conversions,
    warnings,
  };
}
