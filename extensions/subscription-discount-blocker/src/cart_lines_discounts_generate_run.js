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

  if (!lines.length) {
    return { operations: [] };
  }

  const subscriptionLineIds = lines
    .filter((line) => line.sellingPlanAllocation !== null)
    .map((line) => line.id);

  const hasSubscriptions = subscriptionLineIds.length > 0;
  const hasOneTimeItems = subscriptionLineIds.length < lines.length;

  // Cart is all one-time items — do not interfere
  if (!hasSubscriptions) {
    return { operations: [] };
  }

  const operations = [];

  // Reject any entered discount codes whenever subscriptions are present
  if (input.enteredDiscountCodes.length > 0) {
    operations.push({
      enteredDiscountCodesReject: {
        rejectedCodes: input.enteredDiscountCodes.map((dc) => ({
          code: dc.code,
          reason: 'Discount codes cannot be applied to orders containing subscription items.',
        })),
      },
    });
  }

  // Mixed cart: explicitly apply a 0% order discount that excludes subscription lines,
  // which blocks any automatic order-level discount from touching subscription items.
  if (hasOneTimeItems) {
    operations.push({
      orderDiscountsAdd: {
        candidates: [
          {
            message: 'Discounts do not apply to subscription items.',
            targets: [
              {
                orderSubtotal: {
                  excludedCartLineIds: subscriptionLineIds,
                },
              },
            ],
            value: {
              percentage: {
                value: 0,
              },
            },
          },
        ],
        selectionStrategy: 'FIRST',
      },
    });
  }

  // Subscription-only cart: return operations (possibly just code rejection above).
  // No productDiscountsAdd / orderDiscountsAdd means no automatic discounts are applied.
  return { operations };
}