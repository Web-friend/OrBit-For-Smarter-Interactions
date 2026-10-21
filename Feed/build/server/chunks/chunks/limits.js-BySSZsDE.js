//#region src/lib/limits.ts
/**
* Shared length limits for user-supplied text.
*
* The browser forms enforce these with `maxlength`, but the attribute is a
* convenience, not a guarantee — a request can be crafted without it. The
* server action re-checks every limit, so the constants live in one place
* that both sides import.
*/
var MAX_DESCRIPTION_LENGTH = 2e3;
var MAX_MESSAGE_LENGTH = 2e3;

export { MAX_MESSAGE_LENGTH as M, MAX_DESCRIPTION_LENGTH as a };
//# sourceMappingURL=limits.js-BySSZsDE.js.map
