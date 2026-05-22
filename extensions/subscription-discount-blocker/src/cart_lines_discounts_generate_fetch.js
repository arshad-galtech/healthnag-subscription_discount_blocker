/**
  * @typedef {import("../generated/api").FetchInput} FetchInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateFetchResult} CartLinesDiscountsGenerateFetchResult
  */

const LOOKUP_URL = 'https://discount-lookup.hnag-discount.workers.dev';

/**
  * @param {FetchInput} input
  * @returns {CartLinesDiscountsGenerateFetchResult}
  */
export function cartLinesDiscountsGenerateFetch(input) {
  const hasSubscriptions = input.cart.lines.some(
    (line) => line.sellingPlanAllocation !== null
  );
  const hasOneTimeItems = input.cart.lines.some(
    (line) => line.sellingPlanAllocation === null
  );
  const rejectableCodes = input.enteredDiscountCodes.filter((dc) => dc.rejectable);

  // Only fetch if mixed cart with rejectable codes
  if (!hasSubscriptions || !hasOneTimeItems || !rejectableCodes.length) {
    return { request: null };
  }

  return {
    request: {
      url: LOOKUP_URL,
      method: 'POST',
      jsonBody: { codes: rejectableCodes.map((dc) => dc.code) },
      headers: [],
      policy: { readTimeoutMs: 5000 },
    },
  };
}
