import van, { ChildDom } from "vanjs-core"

const { div, input, ul, li, button, span, label } = van.tags
const { path, svg } = van.tags("http://www.w3.org/2000/svg")

// WHY: icons are factories, not module-level nodes. A shared node can only be mounted once, so
// the clear icon vanished from every other select, and building nodes at import time made the
// module throw without a DOM (issue #23).
const chevronDownIcon = (): Element => svg(
  {
    fill: "none",
    viewBox: "0 0 24 24",
    strokeWidth: "1.5",
    stroke: "currentColor",
    class: "vx-select__chevron",
  },
  path({
    strokeLinecap: "round",
    strokeLinejoin: "round",
    d: "m19.5 8.25-7.5 7.5-7.5-7.5",
  })
)

const chevronUpIcon = (): Element => svg(
  {
    fill: "none",
    viewBox: "0 0 24 24",
    strokeWidth: "1.5",
    stroke: "currentColor",
    class: "vx-select__chevron",
  },
  path({
    strokeLinecap: "round",
    strokeLinejoin: "round",
    d: "m4.5 15.75 7.5-7.5 7.5 7.5",
  })
)

const xMarkIcon = (): Element => svg(
  {
    fill: "none",
    viewBox: "0 0 24 24",
    strokeWidth: "1.8",
    stroke: "currentColor",
    class: "vx-select__clear-icon",
  },
  path({
    strokeLinecap: "round",
    strokeLinejoin: "round",
    d: "M6 18 18 6M6 6l12 12",
  })
)

export interface XSelectProps {
  readonly searchable?: boolean
  readonly placeholder?: string
  readonly search_ph?: string
  readonly search_autofocus?: boolean
  readonly iconDown?: string | ChildDom
  readonly iconDownClass?: string
  readonly iconCollapse?: string | ChildDom
  readonly iconCollapseClass?: string
  readonly disabled?: boolean
  /**
   * Reports a selection change with the option's `value` (else its `text`, else its `data`).
   * Single mode: called with each option picked. Multiple mode: called once per option that
   * enters or leaves the selection — by click, Enter, Backspace or the clear button alike —
   * without saying which way it went, so a consumer mirroring the selection toggles the value.
   */
  readonly onSelected?: (value: any) => void
  readonly multiple?: boolean
  readonly clearable?: boolean
  /** Classes of the `<input>`. Replaces the default `vx-select__control`; pass `"vx-select__control extra"` to extend it. A non-searchable select adds the fixed `vx-select__control--readonly`. */
  readonly className?: string
  /** Classes of the option list, which is portaled to `<body>`. Replaces the default `vx-select__list`, the one that makes it `position: fixed`. */
  readonly listClass?: string
  readonly optionClass?: string
  /** Added to the active option, after `optionClassName`. Replaces the default `vx-select__option--active`. */
  readonly optionActiveClass?: string
  /** Classes of the "No results" row. Replaces the default `vx-select__empty`. */
  readonly noResultsClass?: string
  /** Classes of the chevron toggle button. Replaces the default `vx-select__toggle`. */
  readonly iconButtonClass?: string
  /** Classes of the clear button of a clearable multiple select. Replaces the default `vx-select__clear`. */
  readonly clearButtonClass?: string
  /** Classes of the label wrapping each checkbox option (multiple mode). Replaces the default `vx-select__check-label`. */
  readonly checkboxLabelClass?: string
  /** Classes of each option's checkbox (multiple mode). Replaces the default `vx-select__checkbox`. */
  readonly checkboxInputClass?: string
  /** Classes of every option. Replaces the default `vx-select__option`. */
  readonly optionClassName?: string
  /** Added to disabled options (the others get the fixed `vx-select__option--enabled`). Replaces the default `vx-select__option--disabled`. */
  readonly optionDisabledClass?: string
  /** Added to the selected options. */
  readonly optionSelectedClass?: string
}

export interface XOptionProps {
  readonly disabled?: boolean
  readonly selected?: boolean
  readonly data: ChildDom
  readonly value?: any
  readonly text?: string
}

export const xOption = ({
  disabled = false,
  selected = false,
  data,
  value,
  text,
}: XOptionProps) => ({
  __xOption: true as const,
  props: {
    disabled,
    selected,
    data,
    value,
    text,
  } satisfies XOptionProps,
})

const asChildDom = (value: string | ChildDom): ChildDom => {
  if (typeof value === "string") return span(value)
  return value instanceof Node ? (value.cloneNode(true) as ChildDom) : value
}

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()

export const xSelect = (
  {
    searchable = false,
    placeholder = "",
    search_ph = "Search...",
    search_autofocus = false,

    iconDown = chevronDownIcon(),
    iconDownClass = "",
    iconCollapse = chevronUpIcon(),
    iconCollapseClass = "",

    disabled = false,
    onSelected,
    multiple = false,
    clearable = false,

    className = "vx-select__control",

    listClass = "vx-select__list",

    optionClass = "",
    optionActiveClass = "vx-select__option--active",
    noResultsClass = "vx-select__empty",

    iconButtonClass = "vx-select__toggle",

    clearButtonClass = "vx-select__clear",

    checkboxLabelClass = "vx-select__check-label",

    checkboxInputClass = "vx-select__checkbox",
    optionClassName = "vx-select__option",
    optionDisabledClass = "vx-select__option--disabled",
    optionSelectedClass = "",
  }: XSelectProps,
  ...options: Array<ReturnType<typeof xOption>>
) => {
  const optionItems = options.map((o) => o.props)

  const selectedIndexes = van.state<number[]>([])
  const defaultSelectedIndexes = optionItems
    .map((opt, idx) => (opt.selected ? idx : -1))
    .filter((idx) => idx >= 0)

  // Use `.rawVal` here (not `.val`): this read runs at construction time, which
  // may happen inside a caller's reactive binding (e.g. `() => open ? … : xSelect(…)`).
  // Reading `.val` would leak `selectedIndexes` into that binding's dependency set,
  // causing the caller's whole subtree to rebuild whenever the selection changes.
  if (!selectedIndexes.rawVal.length && defaultSelectedIndexes.length) {
    selectedIndexes.val = defaultSelectedIndexes
  }

  const isDropdownOpen = van.state(false)
  const searchQuery = van.state("")
  const activeFilteredIndex = van.state<number>(-1)

  const listboxId = `xsel-list-${Math.random().toString(36).slice(2)}`
  const inputId = `xsel-in-${Math.random().toString(36).slice(2)}`
  const optionDomId = (realIndex: number) => `${listboxId}-opt-${realIndex}`
  const checkboxDomId = (realIndex: number) => `${listboxId}-cb-${realIndex}`

  const isIndexSelected = (index: number) => selectedIndexes.val.includes(index)

  const getOptionText = (index: number) => {
    const opt = optionItems[index]
    if (opt.text) return opt.text
    if (typeof opt.data === "string") return opt.data
    return ""
  }

  /** What `onSelected` reports for an option. */
  const optionValue = (index: number) => {
    const opt = optionItems[index]
    return opt.value ?? opt.text ?? opt.data
  }

  // Options never change after construction, and the search filter runs several times per
  // keystroke: normalize their texts once.
  const searchTexts = searchable
    ? optionItems.map((_, i) => normalizeText(getOptionText(i)))
    : []

  const getSingleSelectedLabel = () =>
    selectedIndexes.val.length ? getOptionText(selectedIndexes.val[0]) : ""

  const getSelectedSummary = () =>
    selectedIndexes.val.map(getOptionText).filter(Boolean).join(", ")

  const getMultiPrefix = () => {
    const summary = getSelectedSummary()
    return summary ? `${summary} ` : ""
  }

  const getFilteredRealIndexes = () => {
    const query = normalizeText(searchQuery.val)
    const baseIndexes = optionItems.map((_, i) => i)
    if (!searchable || !query) return baseIndexes
    // Exact matches first: Enter takes the first entry, so typing a whole option must not pick
    // a longer one listed earlier that merely contains it ("cwe-20" landing on CWE-200).
    const exact: number[] = []
    const partial: number[] = []
    for (const i of baseIndexes) {
      if (searchTexts[i] === query) exact.push(i)
      else if (searchTexts[i].includes(query)) partial.push(i)
    }
    return [...exact, ...partial]
  }

  const positionDropdown = () => {
    const rect = inputEl.getBoundingClientRect()
    listboxEl.style.top = `${rect.bottom + 8}px`
    listboxEl.style.left = `${rect.left}px`
    listboxEl.style.width = `${rect.width}px`
  }

  const openDropdown = () => {
    if (disabled) return
    isDropdownOpen.val = true
    const filtered = getFilteredRealIndexes()
    activeFilteredIndex.val = filtered.length ? 0 : -1

    if (searchable && search_autofocus) {
      queueMicrotask(() => {
        inputEl.focus()
        if (!multiple) inputEl.select()
        else {
          const len = inputEl.value.length
          inputEl.setSelectionRange(len, len)
        }
      })
    }
  }

  const closeDropdown = () => {
    isDropdownOpen.val = false
    //searchQuery.val = ""
    activeFilteredIndex.val = -1
    inputEl.value = multiple ? getSelectedSummary() : getSingleSelectedLabel()
  }

  const scrollActiveOptionIntoView = () => {
    const filtered = getFilteredRealIndexes()
    if (
      activeFilteredIndex.val < 0 ||
      activeFilteredIndex.val >= filtered.length
    )
      return
    const realIndex = filtered[activeFilteredIndex.val]
    const optionEl = listboxEl.querySelector<HTMLElement>(
      `#${optionDomId(realIndex)}`
    )
    optionEl?.scrollIntoView({ block: "nearest" })
  }

  const moveActive = (delta: number) => {
    const filtered = getFilteredRealIndexes()
    if (!filtered.length) {
      activeFilteredIndex.val = -1
      return
    }
    const next =
      activeFilteredIndex.val < 0
        ? 0
        : (activeFilteredIndex.val + delta + filtered.length) % filtered.length
    activeFilteredIndex.val = next
    queueMicrotask(scrollActiveOptionIntoView)
  }

  const clearSelection = () => {
    const removed = selectedIndexes.val
    selectedIndexes.val = []
    // Reported like clicks, one call per option: a consumer mirroring the selection through
    // `onSelected` would otherwise keep filtering by values the trigger no longer shows.
    removed.forEach((i) => onSelected?.(optionValue(i)))
    searchQuery.val = ""
    inputEl.value = ""
    queueMicrotask(() => inputEl.focus())
  }

  const removeLastSelected = () => {
    const selected = selectedIndexes.val
    if (!selected.length) return
    selectedIndexes.val = selected.slice(0, -1)
    // Same reason as clearSelection.
    onSelected?.(optionValue(selected[selected.length - 1]))

    if (isDropdownOpen.val && searchable && multiple) {
      queueMicrotask(() => {
        const len = inputEl.value.length
        inputEl.setSelectionRange(len, len)
      })
    }
  }

  const toggleByRealIndex = (realIndex: number) => {
    if (optionItems[realIndex].disabled) return

    onSelected?.(optionValue(realIndex))
    if (searchable) {
      searchQuery.val = optionItems[realIndex].text || ""
    }
    if (!multiple) {
      selectedIndexes.val = [realIndex]
      inputEl.value = getOptionText(realIndex)
      closeDropdown()
      return
    }

    if (isIndexSelected(realIndex)) {
      selectedIndexes.val = selectedIndexes.val.filter((i) => i !== realIndex)
    } else {
      selectedIndexes.val = [...selectedIndexes.val, realIndex]
    }

    if (searchable) {
      searchQuery.val = ""
      queueMicrotask(() => {
        inputEl.focus()
        const len = inputEl.value.length
        inputEl.setSelectionRange(len, len)
      })
    } else {
      inputEl.value = getSelectedSummary()
      queueMicrotask(() => inputEl.focus())
    }
  }

  const selectActiveOption = () => {
    const filtered = getFilteredRealIndexes()
    if (!filtered.length) return
    const idx = activeFilteredIndex.val < 0 ? 0 : activeFilteredIndex.val
    toggleByRealIndex(filtered[idx])
  }

  const listboxEl = ul({
    id: listboxId,
    role: "listbox",
    "aria-label": placeholder || "Select options",
    ...(multiple ? { "aria-multiselectable": "true" } : {}),
    tabIndex: -1,
    class: listClass,
  })

  const renderListbox = () => {
    const filtered = getFilteredRealIndexes()

    if (filtered.length === 0) activeFilteredIndex.val = -1
    else if (activeFilteredIndex.val >= filtered.length)
      activeFilteredIndex.val = filtered.length - 1
    else if (activeFilteredIndex.val === -1) activeFilteredIndex.val = 0

    if (!filtered.length) {
      listboxEl.replaceChildren(li({ class: noResultsClass }, "No results"))
      return
    }

    listboxEl.replaceChildren(
      ...filtered.map((realIndex, filteredIndex) => {
        const opt = optionItems[realIndex]
        const disabledOption = !!opt.disabled
        const activeOption = filteredIndex === activeFilteredIndex.val
        const selectedOption = isIndexSelected(realIndex)

        const activeStyle = activeOption ? optionActiveClass : ""
        const selectedStyle = selectedOption ? optionSelectedClass : ""
        const disabledStyle = disabledOption ? optionDisabledClass : "vx-select__option--enabled"

        const optionClassFinal = [
          optionClassName,
          activeStyle,
          selectedStyle,
          disabledStyle
        ]
          .join(" ")
          .trim()

        if (!multiple) {
          return li(
            {
              id: optionDomId(realIndex),
              role: "option",
              "aria-disabled": disabledOption ? "true" : "false",
              "aria-selected": selectedOption ? "true" : "false",
              class: optionClassFinal,
              onclick: () => toggleByRealIndex(realIndex),
              onmouseenter: () => (activeFilteredIndex.val = filteredIndex),
            },
            opt.data
          )
        }

        const id = checkboxDomId(realIndex)

        const cb = input({
          id,
          type: "checkbox",
          class: checkboxInputClass,
          checked: selectedOption,
          disabled: disabledOption,
          tabIndex: -1,
          onchange: (e: Event) => {
            e.stopPropagation()
            toggleByRealIndex(realIndex)
          },
        })

        const content = label(
          { class: checkboxLabelClass, for: id },
          cb,
          opt.data
        )

        return li(
          {
            id: optionDomId(realIndex),
            role: "option",
            "aria-disabled": disabledOption ? "true" : "false",
            "aria-selected": selectedOption ? "true" : "false",
            class: optionClassFinal,
            onmouseenter: () => (activeFilteredIndex.val = filteredIndex),
            onclick: (e: MouseEvent) => {
              const t = e.target
              if (t instanceof HTMLElement && t.closest("label")) return
              toggleByRealIndex(realIndex)
            },
          },
          content
        )
      })
    )
  }

  const toggleButtonEl = button(
    {
      type: "button",
      class: iconButtonClass,
      onclick: (e: MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        isDropdownOpen.val ? closeDropdown() : openDropdown()
      },
      "aria-label": "Toggle menu",
    },
    span({ class: iconDownClass }, asChildDom(iconDown)),
    span({ class: iconCollapseClass }, asChildDom(iconCollapse))
  )

  const clearButtonEl =
    multiple && clearable
      ? button(
          {
            type: "button",
            class: clearButtonClass,
            onclick: (e: MouseEvent) => {
              e.preventDefault()
              e.stopPropagation()
              clearSelection()
            },
            "aria-label": "Clear selection",
          },
          xMarkIcon()
        )
      : null
  const readOnly = !searchable ? "vx-select__control--readonly " : ""
  const inputEl = input({
    id: inputId,
    type: "text",
    disabled,
    class: readOnly + className,
    placeholder: searchable ? search_ph : placeholder,
    // Initial value computed from `.rawVal` (non-tracking): the reactive `van.derive`
    // below keeps `inputEl.value` in sync afterwards. Reading `.val` here would leak
    // `selectedIndexes` into a caller's enclosing binding (see note above).
    value: multiple
      ? selectedIndexes.rawVal.map(getOptionText).filter(Boolean).join(", ")
      : selectedIndexes.rawVal.length
        ? getOptionText(selectedIndexes.rawVal[0])
        : "",
    readOnly: !searchable,
    role: "combobox",
    "aria-controls": listboxId,
    "aria-autocomplete": searchable ? "list" : "none",
    "aria-label": placeholder || "Select",
    title: placeholder || "Select",

    onfocus: () => openDropdown(),
    onclick: () => openDropdown(),

    onkeydown: (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDropdown()
        e.preventDefault()
        return
      }

      if (e.key === "ArrowDown") {
        if (!isDropdownOpen.val) openDropdown()
        moveActive(+1)
        e.preventDefault()
        return
      }

      if (e.key === "ArrowUp") {
        if (!isDropdownOpen.val) openDropdown()
        moveActive(-1)
        e.preventDefault()
        return
      }

      if (e.key === "Enter" || (e.key === " " && !searchable)) {
        if (!isDropdownOpen.val) openDropdown()
        else selectActiveOption()
        e.preventDefault()
        return
      }

      if (multiple && e.key === "Backspace") {
        const el = e.target as HTMLInputElement
        const v = el.value ?? ""

        const hasQuery = searchable && searchQuery.val.trim().length > 0
        if (hasQuery) return

        const start = el.selectionStart ?? 0
        const end = el.selectionEnd ?? 0
        const hasSelection = start !== end
        const caretAtEnd = start === v.length && end === v.length

        if (!hasSelection && caretAtEnd && selectedIndexes.val.length > 0) {
          removeLastSelected()
          e.preventDefault()
          return
        }
      }
    },

    oninput: (e: InputEvent) => {
      if (!searchable) return
      const full = (e.target as HTMLInputElement).value

      if (multiple && isDropdownOpen.val) {
        const prefix = getMultiPrefix()
        searchQuery.val = full.startsWith(prefix)
          ? full.slice(prefix.length)
          : full
      } else {
        searchQuery.val = full
      }

      isDropdownOpen.val = true
      activeFilteredIndex.val = 0
      renderListbox()
    },
  }) as HTMLInputElement

  const rootEl = div(
    { class: "vx-select" },
    div({ class: "vx-select__field" }, inputEl, clearButtonEl, toggleButtonEl)
  )

  // The listbox lives in <body> (to escape overflow: hidden ancestors) and the global
  // listeners exist only while it is open, so an instance that is dropped leaves nothing
  // behind once closed.
  let teardownOpen: (() => void) | null = null

  const onDocumentPointerDown = (e: PointerEvent) => {
    const targetNode = e.target
    if (!(targetNode instanceof Node)) return
    if (rootEl.contains(targetNode) || listboxEl.contains(targetNode)) return
    closeDropdown()
  }
  const onViewportChange = () => positionDropdown()

  const attachOpen = () => {
    if (teardownOpen) return
    document.body.appendChild(listboxEl)
    document.addEventListener("pointerdown", onDocumentPointerDown, true)
    window.addEventListener("scroll", onViewportChange, true)
    window.addEventListener("resize", onViewportChange)
    // WHY: if a parent re-render detaches this instance while it is open, no event will
    // ever close it and the listbox would float over the page forever.
    let frame = 0
    const watchConnected = () => {
      if (!rootEl.isConnected) return closeDropdown()
      frame = requestAnimationFrame(watchConnected)
    }
    frame = requestAnimationFrame(watchConnected)
    teardownOpen = () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("pointerdown", onDocumentPointerDown, true)
      window.removeEventListener("scroll", onViewportChange, true)
      window.removeEventListener("resize", onViewportChange)
      listboxEl.remove()
      teardownOpen = null
    }
  }

  const syncUi = () => {
    if (isDropdownOpen.val) attachOpen()
    else teardownOpen?.()
    listboxEl.style.display = isDropdownOpen.val ? "block" : "none"
    if (isDropdownOpen.val) positionDropdown()

    const down = toggleButtonEl.children[0] as HTMLElement
    const up = toggleButtonEl.children[1] as HTMLElement
    down.style.display = isDropdownOpen.val ? "none" : "block"
    up.style.display = isDropdownOpen.val ? "block" : "none"

    if (clearButtonEl) {
      const hasSelection = selectedIndexes.val.length > 0
      ;(clearButtonEl as HTMLButtonElement).style.display = hasSelection
        ? "inline-flex"
        : "none"
    }

    if (!isDropdownOpen.val) {
      inputEl.value = multiple ? getSelectedSummary() : getSingleSelectedLabel()
    } else {
      if (searchable) {
        if (multiple) inputEl.value = getMultiPrefix() + searchQuery.val
        else inputEl.value = searchQuery.val
      } else {
        inputEl.value = multiple
          ? getSelectedSummary()
          : getSingleSelectedLabel()
      }
    }

    inputEl.setAttribute("aria-expanded", isDropdownOpen.val ? "true" : "false")

    const filtered = getFilteredRealIndexes()
    const activeId =
      activeFilteredIndex.val >= 0 && activeFilteredIndex.val < filtered.length
        ? optionDomId(filtered[activeFilteredIndex.val])
        : ""
    inputEl.setAttribute("aria-activedescendant", activeId)

    if (isDropdownOpen.val && searchable && multiple) {
      queueMicrotask(() => {
        const len = inputEl.value.length
        inputEl.setSelectionRange(len, len)
      })
    }
  }

  van.derive(() => {
    void isDropdownOpen.val
    void searchQuery.val
    void selectedIndexes.val
    void activeFilteredIndex.val
    syncUi()
    renderListbox()
    return 0
  })

  // NOTE: the initial render is performed by the `van.derive` above, which VanJS
  // runs once immediately on creation with its own isolated dependency scope.
  // We must NOT call `renderListbox()`/`syncUi()` directly here: at construction
  // time `curDeps` may belong to a caller's enclosing reactive binding, so these
  // reads of `isDropdownOpen`/`searchQuery`/`selectedIndexes`/`activeFilteredIndex`
  // would leak into that binding — flipping the dropdown open would then rebuild
  // the caller's whole subtree and destroy this instance before it can open.

  return rootEl
}
