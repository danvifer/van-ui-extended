import { describe, it, expect, beforeEach } from "vitest"
import van from "vanjs-core"
import { TimePickerComponent } from "./timePicker.js"

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("TimePickerComponent", () => {
  beforeEach(() => document.body.replaceChildren())

  it("shows external changes to its value and writes user changes back", async () => {
    const value = van.state("2026-01-01")
    const root = TimePickerComponent("start", "Start", "", value)
    document.body.append(root)
    const input = root.querySelector("input")!
    expect(input.value).toBe("2026-01-01")

    value.val = "2026-02-02"
    await tick()
    expect(input.value).toBe("2026-02-02")

    input.value = "2026-03-03"
    input.dispatchEvent(new Event("change"))
    expect(value.val).toBe("2026-03-03")
  })

  it("labels its input, also when two pickers share a name", () => {
    const a = TimePickerComponent("d", "A", "", van.state(""))
    const b = TimePickerComponent("d", "B", "", van.state(""))
    document.body.append(a, b)
    for (const root of [a, b]) {
      const forId = root.querySelector("label")!.htmlFor
      expect(root.querySelector("input")!.id).toBe(forId)
    }
    expect(a.querySelector("input")!.id).not.toBe(b.querySelector("input")!.id)
  })

  it("does not subscribe a derive it is built in", async () => {
    const value = van.state("")
    let builds = 0
    const host = van.tags.div(() => {
      builds++
      return TimePickerComponent("x", "X", "", value)
    })
    document.body.append(host)
    value.val = "2026-05-05"
    await tick()
    expect(builds).toBe(1)
  })
})
