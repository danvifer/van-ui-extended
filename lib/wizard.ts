import van, { ChildDom, State } from "vanjs-core";
import { safeCssValue } from "./cssValue.js";
const { div, button, span } = van.tags;
const { circle, path, svg } = van.tags("http://www.w3.org/2000/svg")

export type Step = {
  name: string
  element: ChildDom | readonly ChildDom[]
  stepValid: State<boolean>
  preAction?: () => void | Promise<void>
  postAction?: () => void | Promise<void>
}

/** CSS color value: hex or rgb()/rgba() functional notation. */
export type CssColorValue = `#${string}` | `rgb(${string})` | `rgba(${string})`

export interface WizardProps {
  readonly steps: Step[]
  readonly title: string
  closed: State<boolean>
  readonly closeWizard: () => void
  readonly prevLabel?: string
  readonly nextLabel?: string
  readonly createLabel?: string
  readonly loadingLabel?: string
  /**
   * Button background, any CSS color (`"#0369a1"`, `"oklch(0.5 0.13 242)"`). Sets
   * `--vx-wizard-btn-bg` on the overlay. Anything the browser does not parse as a color
   * logs a warning and keeps the default (sky-700).
   */
  readonly primaryColor?: string
  /** Button background on hover, any CSS color. Sets `--vx-wizard-btn-hover-bg`; default sky-900. */
  readonly secondaryColor?: string
  readonly backgroundColor?: CssColorValue
  /** Classes of the panel. Replaces the default `vx-wizard__panel`. */
  readonly modalClass?: string
  readonly customPrimaryButtonStyle?: string
  readonly customSecondaryButtonStyle?: string
}

/**
 * Inline declaration of a color token, or "" when the prop was not passed or is not a CSS
 * color: the stylesheet then falls back to its default instead of painting transparent
 * buttons. Without `CSS` (jsdom, SSR) the value cannot be checked and is trusted.
 */
const colorDeclaration = (property: string, prop: string, value: string | undefined): string => {
  if (value === undefined) return ""
  const safe = safeCssValue("color", value)
  if (safe === null) {
    console.warn(`WizardComponent: ${prop} "${value}" is not a CSS color; using the default.`)
    return ""
  }
  return `${property}: ${safe};`
}

// One overlay per `closed` state: a caller that builds the wizard again on every open
// replaces the previous overlay instead of stacking hidden copies in <body>.
const overlays = new WeakMap<State<boolean>, HTMLElement>()
let wizardSeq = 0

export const WizardComponent = (
  {
    steps,
    title,
    closeWizard,
    closed,
    prevLabel = "prev",
    nextLabel = "next",
    createLabel = "Create",
    loadingLabel = "Loading",
    primaryColor,
    secondaryColor,
    backgroundColor,
    modalClass = "vx-wizard__panel",
    customPrimaryButtonStyle = "",
    customSecondaryButtonStyle = "cursor: pointer;",
  }: WizardProps,
  ..._children: readonly ChildDom[]
): HTMLElement => {
  const loading = van.state(false)
  const colorTokens =
    colorDeclaration("--vx-wizard-btn-bg", "primaryColor", primaryColor) +
    colorDeclaration("--vx-wizard-btn-hover-bg", "secondaryColor", secondaryColor)
  const titleId = `wizard-title-${++wizardSeq}`
  const primaryButtonClass = "vx-wizard__btn vx-wizard__btn--primary"
  const secondaryButtonClass = "vx-wizard__btn"

  /**
   * Runs the leaving step's postAction, then the entering step's preAction. Resolves to
   * false when one of them throws: the error is logged and the wizard stays where it is.
   */
  async function executeActions(
    preAction?: () => void | Promise<void>,
    postAction?: () => void | Promise<void>,
  ): Promise<boolean> {
    if (!preAction && !postAction) return true
    loading.val = true
    try {
      await postAction?.()
      await preAction?.()
      return true
    } catch (err) {
      console.error("WizardComponent: step action failed", err)
      return false
    } finally {
      loading.val = false
    }
  }

  const step = van.state(0)

  const prevButton = van.derive(() =>
    step.val > 0
      ? button(
          {
            class: secondaryButtonClass,
            type: "submit",
            style: customSecondaryButtonStyle,
            onclick: () => step.val--,
          },
          prevLabel,
        )
      : "",
  )

  const nextButton = van.derive(() =>
    step.val < steps.length - 1
      ? button(
          {
            class: primaryButtonClass,
            type: "submit",
            style: customPrimaryButtonStyle,
            disabled: () => loading.val || !steps[step.val].stepValid.val,
            onclick: async () => {
              const from = step.rawVal
              const ok = await executeActions(steps[from + 1].preAction, steps[from].postAction)
              if (ok && step.rawVal === from) step.val = from + 1
            },
          },
          nextLabel,
        )
      : "",
  )

  const saveButton = van.derive(() =>
    step.val === steps.length - 1
      ? button(
          {
            class: primaryButtonClass,
            style: customPrimaryButtonStyle,
            disabled: () => loading.val || !steps[step.val].stepValid.val,
            onclick: async () => {
              if (!(await executeActions(undefined, steps[step.rawVal].postAction))) return
              closed.val = true
              closeWizard()
            },
          },
          span({ hidden: () => !loading.val },
            svg(
              { class: "vx-wizard__spinner", viewBox: "0 0 24 24" },
              circle({
                class: "vx-wizard__spinner-track",
                cx: "12",
                cy: "12",
                r: "10",
                stroke: "white",
                "stroke-width": "4",
              }),
              path({
                class: "vx-wizard__spinner-arc",
                fill: "white",
                d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z",
              }),
            ),
            loadingLabel,
          ),
          span({ hidden: () => loading.val }, createLabel),
        )
      : null,
  )

  const stepsInfo: ChildDom[] = []
  const currentStep = van.derive(() => steps[step.val].element)

  steps.forEach((val, index) => {
    stepsInfo.push(() =>
      div(
        { class: `vx-wizard__step${index === step.val ? " vx-wizard__step--active" : ""}` },
        span(
          {
            class: `vx-wizard__step-num${index !== step.val ? " vx-wizard__step-num--inactive" : ""}`,
            style:
              "width:28px; height: 28px;border: thin solid; border-width: medium;border-radius: 50%;flex: none;align-items: center;justify-content: center;line-height: normal;overflow: hidden;position: relative;text-align: center;vertical-align: middle;border-color: rgb(101, 139, 138)",
          },
          index + 1,
        ),
        val.name,
      ),
    )
  })

  const overlay = div(
    {
      class: "vx-wizard",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": titleId,
      style: () => (closed.val ? "display:none;" : "") + colorTokens,
      onclick: (e: MouseEvent) => {
        if (e.target === e.currentTarget) {
          closed.val = true
          closeWizard()
        }
      },
    },
    div(
      {
        class: modalClass,
        style: colorDeclaration("background-color", "backgroundColor", backgroundColor),
      },
      div(
        { class: "vx-wizard__header" },
        button({
          class: "vx-wizard__close og ogiconclose",
          type: "button",
          "aria-label": "Close",
          onclick: () => {
            closed.val = true
            closeWizard()
          },
        }),
        span({ class: "vx-wizard__title", id: titleId }, title),
      ),
      div(
        {
          class: "vx-wizard__grid",
          style: "border-top: 1px solid oklch(.372 .044 257.287);",
        },
        div(
          {
            class: "vx-wizard__steps",
            style: "border-right: 1px solid oklch(.372 .044 257.287);",
          },
          stepsInfo,
        ),
        () =>
          div(
            { class: "vx-wizard__content" },
            currentStep.val,
            div({ class: "vx-wizard__actions" }, () =>
              span(prevButton.val, nextButton.val, saveButton.val),
            ),
          ),
      ),
    ),
  )

  overlays.get(closed)?.remove()
  overlays.set(closed, overlay)
  van.add(document.body, overlay)
  return overlay
}
