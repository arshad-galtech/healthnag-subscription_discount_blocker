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

  const subscriptionLineIds = lines
    .filter((line) => line.sellingPlanAllocation !== null)
    .map((line) => line.id);

  const oneTimeLineIds = lines
    .filter((line) => line.sellingPlanAllocation === null)
    .map((line) => line.id);

  const hasSubscriptions = subscriptionLineIds.length > 0;
  const hasOneTimeItems = oneTimeLineIds.length > 0;

  if (!hasSubscriptions) return { operations: [] };

  const rejectableCodes = input.enteredDiscountCodes.filter((dc) => dc.rejectable);

  if (!rejectableCodes.length) return { operations: [] };

  // Subscription-only cart: block all codes
  if (!hasOneTimeItems) {
    return {
      operations: [{
        enteredDiscountCodesReject: {
          codes: rejectableCodes.map((dc) => ({ code: dc.code })),
          message: 'Discount codes cannot be applied to orders containing only subscription items.',
        },
      }],
    };
  }

  // Mixed cart: apply discount only to one-time lines using synced metafield rules
  const codeRules = JSON.parse(input.shop?.metafield?.value ?? '{}');
  const operations = [];

  for (const dc of rejectableCodes) {
    const rule = codeRules[dc.code.toUpperCase()];

    if (!rule) {
      // Code not in synced rules — let it apply normally to all items
      continue;
    }

    operations.push({
      enteredDiscountCodesReject: {
        codes: [{ code: dc.code }],
        message: 'Discounts apply to non-subscription items only.',
      },
    });

    if (rule.type === 'percentage') {
      operations.push({
        productDiscountsAdd: {
          candidates: [{
            associatedDiscountCode: { code: dc.code },
            message: 'Discount applied to non-subscription items.',
            targets: oneTimeLineIds.map((id) => ({ cartLine: { id } })),
            value: { percentage: { value: String(rule.value) } },
          }],
          selectionStrategy: 'FIRST',
        },
      });
    } else if (rule.type === 'fixed') {
      operations.push({
        productDiscountsAdd: {
          candidates: [{
            associatedDiscountCode: { code: dc.code },
            message: 'Discount applied to non-subscription items.',
            targets: oneTimeLineIds.map((id) => ({ cartLine: { id } })),
            value: { fixedAmount: { amount: String(rule.value) } },
          }],
          selectionStrategy: 'FIRST',
        },
      });
    }
  }

  return { operations };
}
