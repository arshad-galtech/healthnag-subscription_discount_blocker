/**
  * @typedef {import("../generated/api").CartInput} RunInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
  */

/**
  * @param {RunInput} input
  * @returns {CartLinesDiscountsGenerateRunResult}
  */
export function cartLinesDiscountsGenerateRun(input) {
  const lines = input.cart.lines;

  if (!lines.length) return { operations: [] };

  const hasSubscriptions = lines.some((line) => line.sellingPlanAllocation !== null);
  const hasOneTimeItems = lines.some((line) => line.sellingPlanAllocation === null);

  if (!hasSubscriptions) return { operations: [] };

  // Mixed cart — let discount apply normally to all items
  if (hasOneTimeItems) return { operations: [] };

  // Subscription-only cart — block all rejectable codes
  const rejectableCodes = input.enteredDiscountCodes.filter((dc) => dc.rejectable);

  if (!rejectableCodes.length) return { operations: [] };

  return {
    operations: [{
      enteredDiscountCodesReject: {
        codes: rejectableCodes.map((dc) => ({ code: dc.code })),
        message: 'Discount codes cannot be applied to orders containing only subscription items.',
      },
    }],
  };
}
