import { describe, it, expect } from "vitest"
import { safeCssValue } from "./cssValue.js"

describe("safeCssValue", () => {
  it("keeps ordinary values", () => {
    expect(safeCssValue("color", " #0369a1 ")).toBe("#0369a1")
    expect(safeCssValue("width", 320)).toBe("320")
    expect(safeCssValue("width", "50%")).toBe("50%")
  })

  it("rejects values that would escape the declaration", () => {
    expect(safeCssValue("color", "red; background: url(//x)")).toBeNull()
    expect(safeCssValue("color", "red} body {display:none")).toBeNull()
  })

  it("rejects empty and non-scalar values", () => {
    expect(safeCssValue("color", "  ")).toBeNull()
    expect(safeCssValue("color", undefined)).toBeNull()
    expect(safeCssValue("color", { toString: () => "red" })).toBeNull()
  })
})
