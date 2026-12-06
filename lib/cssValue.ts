/**
 * A prop value made safe to interpolate into an inline style declaration of `property`,
 * or null. `;`, `{`, `}` would end the declaration and let the value inject others
 * (`"red; background: url(//tracker)"`), so they are rejected everywhere; where the browser
 * offers `CSS.supports`, anything it does not parse for `property` is rejected too. Without
 * `CSS` (jsdom, SSR) only the structural check applies.
 */
export const safeCssValue = (property: string, value: unknown): string | null => {
  if (typeof value !== "string" && typeof value !== "number") return null
  const v = String(value).trim()
  if (v === "" || /[;{}]/.test(v)) return null
  if (typeof CSS !== "undefined" && CSS.supports?.(property, v) === false) return null
  return v
}
