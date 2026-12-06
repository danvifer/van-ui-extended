import { describe, it, expect, beforeEach } from "vitest"
import { watchConnection } from "./lifecycle.js"

/** MutationObserver callbacks and the initial check both run as microtasks. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("watchConnection", () => {
  beforeEach(() => document.body.replaceChildren())

  it("reports every connect and disconnect, not only the first removal", async () => {
    const el = document.createElement("div")
    const events: string[] = []
    watchConnection(el, {
      onConnect: () => events.push("connect"),
      onDisconnect: () => events.push("disconnect"),
    })
    await settle()
    expect(events).toEqual([])

    document.body.append(el)
    await settle()
    el.remove()
    await settle()
    document.body.append(el)
    await settle()
    expect(events).toEqual(["connect", "disconnect", "connect"])
  })

  it("fires onConnect for an element that is already in the document", async () => {
    const el = document.body.appendChild(document.createElement("div"))
    let connected = 0
    watchConnection(el, { onConnect: () => connected++ })
    await settle()
    expect(connected).toBe(1)
  })

  it("sees an element leave when an ancestor is removed", async () => {
    const parent = document.body.appendChild(document.createElement("section"))
    const el = parent.appendChild(document.createElement("div"))
    let disconnected = 0
    watchConnection(el, { onDisconnect: () => disconnected++ })
    await settle()
    parent.remove()
    await settle()
    expect(disconnected).toBe(1)
  })

  it("stops calling back once stopped", async () => {
    const el = document.createElement("div")
    let calls = 0
    const stop = watchConnection(el, { onConnect: () => calls++ })
    stop()
    document.body.append(el)
    await settle()
    expect(calls).toBe(0)
  })
})
