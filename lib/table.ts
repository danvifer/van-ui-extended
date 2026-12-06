import van, { State, ChildDom } from "vanjs-core";
import { xButton } from "./xButton.js";

export interface FilterCheck {
  uuid: string;
  value: State<boolean>;
}

export interface FilterChoice {
  label: string;
  value: State<boolean>;
}

const {
  table,
  thead,
  tbody,
  th,
  tr,
  td,
  input,
  button,
  span,
  div,
  hr,
  b,
  label,
} = van.tags;
const { svg, path } = van.tags("http://www.w3.org/2000/svg");

/* ────────────────────────────────────────────────────────────────────────
 * Icons
 * ──────────────────────────────────────────────────────────────────────── */
// WHY: icons are factories, not module-level nodes. A DOM node has a single parent, so a shared
// icon moved out of every other table showing it, and building nodes at import time made the
// module throw without a DOM (issue #23). Same approach as xTable.icons.ts.
const descIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M3 4.5h14.25M3 9h9.75M3 13.5h9.75m4.5-4.5v12m0 0-3.75-3.75M17.25 21 21 17.25",
  }),
);

const ascIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M3 4.5h14.25M3 9h9.75M3 13.5h5.25m5.25-.75L17.25 9m0 0L21 12.75M17.25 9v12",
  }),
);

const filteredIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M6 13.5V3.75m0 9.75a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 3.75V16.5m12-3V3.75m0 9.75a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 3.75V16.5m-6-9V3.75m0 3.75a1.5 1.5 0 0 1 0 3m0-3a1.5 1.5 0 0 0 0 3m0 9.75V10.5",
  }),
);

const filterIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z",
  }),
);

const actionsIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M3.75 5.25h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5m-16.5 4.5h16.5",
  }),
);

const xIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon vx-legacy-table__icon--sm",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "M6 18 18 6M6 6l12 12",
  }),
);

const checkIcon = (): Element => svg(
  {
    xmlns: "http://www.w3.org/2000/svg",
    fill: "none",
    viewBox: "0 0 24 24",
    "stroke-width": "1.5",
    stroke: "currentColor",
    class: "vx-legacy-table__icon vx-legacy-table__icon--sm",
  },
  path({
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    d: "m4.5 12.75 6 6 9-13.5",
  }),
);

/* ────────────────────────────────────────────────────────────────────────
 * Public types
 * ──────────────────────────────────────────────────────────────────────── */

export type FilterKind = "basic" | "checks" | "complex" | "select" | string;

/**
 * Structural shape for items in `Column.filterValues`. Reads depend on
 * `Column.filter`:
 *   - `"checks"` → renders `item.uuid` as the label, applies as uuid[]
 *   - `"complex"` → renders `item.label` as the label, applies as label[]
 *
 * `value` is typed as `State<any>` because consumers in the wild use both
 * `State<boolean>` (primitive) and `State<Boolean>` (wrapper); State is
 * invariant on T so the two are not assignable to each other. Keeping it
 * permissive avoids forcing every caller to cast.
 */
export interface FilterValueItem {
  readonly value: State<any>;
  readonly uuid?: string;
  readonly label?: string;
}

/** Kept as the historical name for the array of filter items. */
export type FilterValues = FilterValueItem[];

export interface Column {
  readonly key: string;
  readonly label: string | State<string> | ChildDom;
  readonly order?: boolean;
  readonly filter?: FilterKind;
  readonly filterValues?: State<any>;
  /** Classes of this column's body cells. Replaces the default `vx-legacy-table__td`. */
  readonly tdClass?: string;
  filterModal?: State<boolean>;
}

export interface ActionItem<T = Record<string, unknown>> {
  readonly label?: string | State<string>;
  readonly icon?: string | ChildDom | ((item: T) => ChildDom);
  readonly func: (item: T) => void;
  readonly condition?: (item: T) => boolean;
  readonly disable?: (item: T) => boolean;
}

export interface Pagination {
  readonly page?: State<number>;
  readonly pages?: State<number>;
  readonly elements?: State<number>;
  readonly firstFunc?: () => void;
  readonly prevFunc?: () => void;
  readonly nextFunc?: () => void;
  readonly lastFunc?: () => void;
  readonly selectFunc?: (value: string) => void;
  readonly firstLabel?: string;
  readonly prevLabel?: string;
  readonly nextLabel?: string;
  readonly lastLabel?: string;
  readonly pageLabel?: string;
  readonly paginationLabel?: string;
  readonly elementsLabel?: string;
}

export interface TableProps<
  T extends Record<string, any> = Record<string, any>,
> {
  readonly columns?: Column[];
  readonly data?: State<T[]>;
  readonly addMultiSelect?: boolean;
  readonly actionsColumn?: ActionItem<T>[];
  readonly pagination?: Pagination;
  readonly RowFormatterClass?: (item: T) => string;
  readonly condensed?: boolean;
  readonly actionsLabel?: string;
  /** Classes of the wrapper `<div>`. Replaces the default `vx-legacy-table`. */
  readonly tableClass?: string;
  /** Classes of the `<thead>`. Replaces the default `vx-legacy-table__head`. */
  readonly theadClass?: string;
  /** Classes of the `<tbody>`. Replaces the default `vx-legacy-table__body`. */
  readonly tbodyClass?: string;
  readonly filterLabel?: string;
  readonly clearLabel?: string;
  readonly applyLabel?: string;
  readonly filterDescriptionLabel?: string;
  /** Classes of every body row, before `RowFormatterClass`. Replaces the default `vx-legacy-table__row`. */
  readonly tbodyhoverClass?: string;
  readonly noDataLabel?: string;
  readonly filters?: Record<string, unknown>;
  readonly funcOrder?: (col: string, dir: string) => void;
  readonly funcFilter?: (filters: Record<string, unknown>) => void;
}

/* ────────────────────────────────────────────────────────────────────────
 * TableComponent
 *
 * Outside-click detection walks up from `e.target` with `closest()` rather
 * than calling `document.getElementById(id).contains(e.target)`. The
 * previous approach was racy when VanJS re-rendered the th/button while
 * the click event was still bubbling: `getElementById` could return a
 * freshly-mounted button while `e.target` still pointed at the now-
 * detached original, so `contains` returned `false` and the filter modal
 * was closed in the same tick that the trigger opened it. `closest` walks
 * up from `e.target` itself, so it is robust to that race.
 * ──────────────────────────────────────────────────────────────────────── */

export const TableComponent = <
  T extends Record<string, any> = Record<string, any>,
>({
  columns = [],
  data = van.state([] as T[]),
  addMultiSelect = false,
  actionsColumn = [],
  pagination = { page: van.state(1) },
  RowFormatterClass = () => "",
  condensed = false,
  actionsLabel = "actions",
  tableClass = "vx-legacy-table",
  theadClass = "vx-legacy-table__head",
  tbodyClass = "vx-legacy-table__body",
  filterLabel = "Filter",
  clearLabel = "Clear",
  applyLabel = "Apply",
  filterDescriptionLabel = "Use the controls below to filter the data",
  tbodyhoverClass = "vx-legacy-table__row",
  noDataLabel = "No data",
  filters = {},
  funcOrder = () => {},
  funcFilter = () => {},
}: TableProps<T>) => {
  // Side-effect preserved from the original implementation; harmless but
  // kept to avoid behavioural drift across versions.
  document.activeElement instanceof HTMLElement;

  let rows = "100";
  const editRows = van.state(false);
  const orderCol = van.state("");
  const orderBy = van.state("");

  window.addEventListener("click", function (e: MouseEvent) {
    const target = e.target as Element | null;
    const closestId = (id: string): Element | null =>
      target && typeof target.closest === "function"
        ? target.closest(`[id="${id}"]`)
        : null;

    data.val.forEach((item: any, index: number) => {
      if (!closestId("select-father-" + index)) {
        if (item.actions) item.actions.val = false;
      }
    });

    columns.forEach((item, index) => {
      if (
        !closestId("filter-father-" + index) &&
        !closestId("filter-" + index)
      ) {
        if (item.filterModal) item.filterModal.val = false;
      }
    });
  });

  return [
    () =>
      div(
        { id: "", class: tableClass },
        table(
          { id: "", class: "vx-legacy-table__table" },
          thead(
            { class: theadClass },
            tr(
              { class: "" },
              addMultiSelect
                ? th(
                    {
                      class: condensed
                        ? "vx-legacy-table__th vx-legacy-table__th--condensed"
                        : "vx-legacy-table__th",
                    },
                    input({
                      class: "vx-legacy-table__checkbox",
                      type: "checkbox",
                    }),
                  )
                : null,
              ...columns.map((col, index) => {
                col.filterModal = van.state(false);
                const filterValue = van.state("");
                filterValue.val = (filters as any)[col.key] || "";

                return () =>
                  th(
                    {
                      class: condensed
                        ? "vx-legacy-table__th vx-legacy-table__th--condensed"
                        : "vx-legacy-table__th",
                    },
                    col.order
                      ? span(
                          {
                            class: "vx-legacy-table__sort",
                            onclick: () => {
                              if (orderCol.val === col.key) {
                                orderBy.val =
                                  orderBy.val === "asc" ? "desc" : "";
                                orderCol.val =
                                  orderBy.val === "" ? "" : orderCol.val;
                              } else {
                                orderCol.val = col.key;
                                orderBy.val = "asc";
                              }
                              funcOrder(orderCol.val, orderBy.val);
                            },
                          },
                          col.label as ChildDom,
                          span(
                            { class: "vx-legacy-table__sort-icon" },
                            orderCol.val === col.key
                              ? orderBy.val === "asc"
                                ? ascIcon()
                                : descIcon()
                              : null,
                          ),
                        )
                      : (col.label as ChildDom),
                    col.filter
                      ? xButton({
                          id: "filter-father-" + index,
                          className:
                            ((filters as any)[col.key]
                              ? "vx-legacy-table__filter-btn--active "
                              : "") + "vx-legacy-table__filter-btn",
                          icon: (filters as any)[col.key]
                            ? filteredIcon()
                            : filterIcon(),
                          onClick: () => {
                            if (!col.filterModal)
                              col.filterModal = van.state(false);
                            col.filterModal.val = !col.filterModal.val;
                          },
                        })
                      : null,
                    col.filterModal && col.filterModal.val
                      ? div(
                          {
                            id: "filter-" + index,
                            class:
                              (col.filter === "select" ? "" : "") +
                              "vx-legacy-table__popover",
                          },
                          span({ class: "vx-legacy-table__popover-title" }, filterLabel),
                          div(
                            { class: "vx-legacy-table__popover-desc" },
                            filterDescriptionLabel,
                          ),
                          col.filter === "basic"
                            ? input({
                                class: "vx-legacy-table__input",
                                type: "text",
                                placeholder: col.label as string,
                                value: filterValue,
                                oninput: (e: Event) => {
                                  filterValue.val = (
                                    e.target as HTMLInputElement
                                  ).value;
                                },
                              })
                            : col.filter === "checks" &&
                                col.filterValues &&
                                col.filterValues.val
                              ? (col.filterValues.val as FilterCheck[]).map(
                                  (uuid) =>
                                    label(
                                      {
                                        class: "vx-legacy-table__check-row",
                                      },
                                      input({
                                        type: "checkbox",
                                        name: "checked-demo",
                                        checked: () => uuid.value.val,
                                        class: "vx-legacy-table__check",
                                        oninput: () => {
                                          uuid.value.val = !uuid.value.val;
                                        },
                                      }),
                                      span(
                                        {
                                          class: "vx-legacy-table__check-label",
                                        },
                                        uuid.uuid,
                                      ),
                                    ),
                                )
                              : col.filter === "complex" &&
                                  col.filterValues &&
                                  col.filterValues.val
                                ? (col.filterValues.val as FilterChoice[]).map(
                                    (val) =>
                                      label(
                                        {
                                          class: "vx-legacy-table__check-row",
                                        },
                                        input({
                                          type: "checkbox",
                                          name: "checked-demo",
                                          checked: () => val.value.val,
                                          class: "vx-legacy-table__check",
                                          oninput: () => {
                                            val.value.val = !val.value.val;
                                          },
                                        }),
                                        span(
                                          {
                                            class: "vx-legacy-table__check-label",
                                          },
                                          val.label,
                                        ),
                                      ),
                                  )
                                : null,
                          div(
                            { class: "" },
                            col.filter === "basic"
                              ? xButton({
                                  className: "vx-legacy-table__popover-btn",
                                  icon: xIcon(),
                                  label: clearLabel,
                                  onClick: () => {
                                    filterValue.val = "";
                                    (filters as any)[col.key] = filterValue.val;
                                    funcFilter(filters);
                                  },
                                })
                              : null,
                            xButton({
                              className: "vx-legacy-table__popover-btn",
                              icon: checkIcon(),
                              label: applyLabel,
                              onClick: () => {
                                if (col.filterModal)
                                  col.filterModal.val = false;
                                if (col.filter === "basic") {
                                  (filters as any)[col.key] = filterValue.val;
                                } else if (
                                  col.filter === "complex" &&
                                  col.filterValues
                                ) {
                                  (filters as any)[col.key] = (
                                    col.filterValues.val as FilterChoice[]
                                  )
                                    .filter((v) => v.value.val)
                                    .map((v) => v.label);
                                } else if (col.filterValues) {
                                  (filters as any)[col.key] = (
                                    col.filterValues.val as FilterCheck[]
                                  )
                                    .filter((v) => v.value.val)
                                    .map((v) => v.uuid);
                                }
                                funcFilter(filters);
                              },
                            }),
                          ),
                        )
                      : null,
                  );
              }),
              actionsColumn.length > 0
                ? th(
                    {
                      class: condensed
                        ? "vx-legacy-table__th vx-legacy-table__th--condensed"
                        : "vx-legacy-table__th",
                    },
                    actionsLabel,
                  )
                : null,
            ),
          ),
          tbody(
            { class: tbodyClass },
            ...data.val.map((item: any, index: number) => {
              item.actions = van.state(false);
              return tr(
                {
                  class: tbodyhoverClass + " " + RowFormatterClass(item as T),
                },
                addMultiSelect
                  ? td(
                      {
                        class: "vx-legacy-table__select-cell",
                      },
                      input({
                        class: "vx-legacy-table__checkbox",
                        type: "checkbox",
                      }),
                    )
                  : null,
                ...columns.map((col) =>
                  td(
                    {
                      class: col.tdClass || "vx-legacy-table__td",
                    },
                    item[col.key],
                  ),
                ),
                actionsColumn.length > 0
                  ? () =>
                      td(
                        {
                          class: "vx-legacy-table__td",
                        },
                        !item.noActions
                          ? actionsColumn.length > 4
                            ? div(
                                {
                                  class: "vx-legacy-table__menu-wrap",
                                },
                                xButton({
                                  id: "select-father-" + index,
                                  className: "vx-legacy-table__menu-btn",
                                  icon: actionsIcon(),
                                  onClick: () =>
                                    (item.actions.val = !item.actions.val),
                                }),
                                item.actions && item.actions.val
                                  ? div(
                                      {
                                        id: "",
                                        class: "vx-legacy-table__menu",
                                      },
                                      ...actionsColumn.map((action) =>
                                        (action.condition &&
                                          action.condition(item as T)) ||
                                        !action.condition
                                          ? div(
                                              {
                                                class: action.disable?.(item as T)
                                                  ? "vx-legacy-table__menu-item vx-legacy-table__menu-item--disabled"
                                                  : "vx-legacy-table__menu-item",
                                                "aria-disabled": action.disable?.(item as T) ? "true" : "false",
                                                onclick: () => {
                                                  if (action.disable?.(item as T)) return;
                                                  action.func(item as T);
                                                  item.actions.val =
                                                    !item.actions.val;
                                                },
                                              },
                                              typeof action.icon === "function"
                                                ? (action.icon as any)(
                                                    item as T,
                                                  )
                                                : action.icon instanceof Node
                                                  ? action.icon.cloneNode(true)
                                                  : "",
                                              action.label as ChildDom,
                                            )
                                          : null,
                                      ),
                                    )
                                  : null,
                              )
                            : div(
                                {
                                  class: "vx-legacy-table__inline-actions",
                                },
                                ...actionsColumn.map((action) =>
                                  (action.condition &&
                                    action.condition(item as T)) ||
                                  !action.condition
                                    ? button(
                                        {
                                          class: "vx-legacy-table__action",
                                          disabled: () =>
                                            action.disable
                                              ? action.disable(item as T)
                                              : false,
                                          onclick: () => {
                                            action.func(item as T);
                                          },
                                        },
                                        typeof action.icon === "function"
                                          ? (action.icon as any)(item as T)
                                          : action.icon instanceof Node
                                            ? action.icon.cloneNode(true)
                                            : typeof action.icon === "string"
                                              ? span({ class: action.icon })
                                              : "",
                                        span(
                                          { class: "vx-legacy-table__action-label" },
                                          action.label as ChildDom,
                                        ),
                                      )
                                    : null,
                                ),
                              )
                          : null,
                      )
                  : null,
              );
            }),
            data.val.length === 0
              ? tr(
                  td(
                    {
                      colSpan: "12",
                      class: "vx-legacy-table__empty",
                    },
                    noDataLabel,
                  ),
                )
              : null,
          ),
        ),
      ),
    hr({ class: "vx-legacy-table__rule" }),
    () =>
      pagination.selectFunc
        ? div(
            {
              class: "vx-legacy-table__pager",
            },
            button(
              {
                class: "vx-legacy-table__pager-btn",
                disabled: pagination.page?.val === 1,
                onclick: () => {
                  pagination.firstFunc?.();
                  if (pagination.page) pagination.page.val = 1;
                },
              },
              "<< ",
              pagination?.firstLabel,
            ),
            button(
              {
                class: "vx-legacy-table__pager-btn",
                disabled: pagination.page?.val === 1,
                onclick: () => {
                  pagination.prevFunc?.();
                  if (pagination.page) pagination.page.val--;
                },
              },
              "< ",
              pagination?.prevLabel,
            ),
            div(
              { class: "vx-legacy-table__pager-label" },
              (pagination?.pageLabel ?? "") + " ",
              b(
                data.val.length > 0 ? (pagination.page?.val ?? 0) : 0,
                "-",
                pagination?.pages?.val?.toString() ?? "",
              ),
            ),
            button(
              {
                class: "vx-legacy-table__pager-btn",
                disabled: pagination.page?.val === pagination.pages?.val,
                onclick: () => {
                  pagination.nextFunc?.();
                  if (pagination.page) pagination.page.val++;
                },
              },
              pagination?.nextLabel,
              " >",
            ),
            button(
              {
                class: "vx-legacy-table__pager-btn",
                disabled: pagination.page?.val === pagination.pages?.val,
                onclick: () => {
                  pagination.lastFunc?.();
                  if (pagination.page)
                    pagination.page.val = pagination?.pages?.val || 1;
                },
              },
              pagination?.lastLabel,
              " >>",
            ),
            span(
              { class: "vx-legacy-table__pager-rows" },
              div(
                { class: "" },
                !editRows.val
                  ? [
                      button(
                        {
                          class: "vx-legacy-table__pager-btn",
                          onclick: () => {
                            editRows.val = true;
                          },
                        },
                        "Edit",
                      ),
                      label(rows),
                    ]
                  : [
                      input({
                        // No rule of its own: the class opts it into base.css's reset,
                        // which Tailwind's preflight used to give it.
                        class: "vx-legacy-table__pager-input",
                        type: "number",
                        value: rows,
                        oninput: (e: Event) =>
                          (rows = (e.target as HTMLInputElement).value),
                      }),
                      button(
                        {
                          class: "vx-legacy-table__pager-btn",
                          onclick: () => {
                            editRows.val = false;
                            pagination?.selectFunc?.(rows);
                          },
                        },
                        "Save",
                      ),
                    ],
                span({ class: "vx-legacy-table__pager-suffix" }, pagination?.paginationLabel),
              ),
            ),
            span(
              { class: "vx-legacy-table__pager-count" },
              pagination?.elements?.val?.toString() ?? "",
              " ",
              pagination?.elementsLabel,
            ),
          )
        : null,
  ];
};
