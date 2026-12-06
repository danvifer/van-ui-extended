/// <reference types="vite/client" />
import { describe, it, expect, vi } from "vitest"
import { EditorView } from "codemirror"
import { forEachDiagnostic } from "@codemirror/lint"
import { xCodeMirror } from "./xCodeMirror.js"
// Read as text rather than through node:fs, which would need @types/node.
import source from "./xCodeMirror.ts?raw"

// jsdom has no layout, and CodeMirror's measure phase calls into Range
// geometry. Stub it so the editor mounts without flooding stderr.
Range.prototype.getClientRects = () =>
  Object.assign([], { item: () => null }) as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()

describe("xCodeMirror lazy heavy deps", () => {
  // prettier and the eslint browser bundle are ~1.5MB each. A static import of
  // either one makes them part of every consumer chunk that touches the barrel,
  // which is what this whole component was fixed for.
  it.each(["prettier", "eslint-linter-browserify", "globals"])(
    "never imports %s statically",
    (pkg) => {
      const statics = [
        ...source.matchAll(/^import\s[^\n]*?from\s+"([^"]+)"/gm),
      ].map((m) => m[1])
      expect(statics.filter((s) => s === pkg || s.startsWith(`${pkg}/`))).toEqual(
        [],
      )
    },
  )

  it("loads prettier on the first format() and reformats the document", async () => {
    const editor = xCodeMirror({ value: "const   a=1", language: "javascript" })
    document.body.append(editor)

    expect(editor.getValue()).toBe("const   a=1")
    await editor.format()
    expect(editor.getValue()).toBe("const a = 1;\n")

    editor.destroy()
  })

  it("loads eslint on the first lint pass and reports diagnostics", async () => {
    const editor = xCodeMirror({ value: "", language: "javascript" })
    document.body.append(editor)
    // The view is built on connect, one microtask after the append.
    await Promise.resolve()
    const view = EditorView.findFromDOM(editor)!

    // A doc change is what schedules the lint pass, which is what pulls eslint.
    view.dispatch({ changes: { from: 0, insert: "var x = ;" } })

    await vi.waitFor(
      () => {
        let found = 0
        forEachDiagnostic(view.state, () => found++)
        expect(found).toBeGreaterThan(0)
      },
      { timeout: 5000, interval: 100 },
    )

    editor.destroy()
  })
})
describe("xCodeMirror detached and attached again", () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

  it("keeps its text across a detach, takes edits while detached, and shows them on return", async () => {
    const editor = xCodeMirror({ value: "step one", language: "markdown" })
    expect(editor.getValue()).toBe("step one")

    document.body.append(editor)
    await settle()
    expect(EditorView.findFromDOM(editor)).not.toBeNull()

    editor.remove()
    await settle()
    expect(editor.querySelector(".cm-editor")).toBeNull()
    editor.setValue("edited while away")

    document.body.append(editor)
    await settle()
    const view = EditorView.findFromDOM(editor)!
    expect(view.state.doc.toString()).toBe("edited while away")
    expect(editor.querySelectorAll(".cm-editor").length).toBe(1)

    editor.destroy()
  })

  it("starts empty when value is null", () => {
    const editor = xCodeMirror({ value: null, language: "markdown" })
    expect(editor.getValue()).toBe("")
  })
})
