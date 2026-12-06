import { describe, it, expect, beforeEach } from "vitest";
import van from "vanjs-core";
import type { XColumn } from "./xTable.types.js";
import { xTable } from "./xTable.js";

interface Sensor {
  readonly id: number;
  readonly sensor: string;
  readonly value: number;
}

const sensorCols: XColumn<Sensor>[] = [
  { key: "sensor", label: "Sensor", sortable: true },
  { key: "value", label: "Value", sortable: true, align: "right" },
];

const sampleSensors: Sensor[] = [
  { id: 1, sensor: "Temperatura", value: 23.5 },
  { id: 2, sensor: "Humedad", value: 61 },
];

describe("xTable / header cells", () => {
  beforeEach(() => document.body.replaceChildren());
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("hands the headerCell slot the current sort direction", async () => {
    van.add(
      document.body,
      xTable({
        rows: van.state(sampleSensors),
        columns: sensorCols,
        slots: {
          headerCell: ({ col, sort, sortDir }) =>
            van.tags.button({ class: "h", onclick: sort }, `${col.label}:${sortDir ?? "-"}`),
        },
      }),
    );
    const header = () => document.querySelector<HTMLButtonElement>("th .h")!;
    expect(header().textContent).toBe("Sensor:-");
    header().click();
    await settle();
    expect(header().textContent).toBe("Sensor:asc");
    header().click();
    await settle();
    expect(header().textContent).toBe("Sensor:desc");
  });

  it("does not subscribe a derive the table is built in", async () => {
    let builds = 0;
    const host = van.tags.div(() => {
      builds++;
      return xTable({
        rows: van.state(sampleSensors),
        columns: sensorCols,
        slots: { headerCell: ({ col, sort }) => van.tags.button({ class: "h", onclick: sort }, col.label) },
      }) as HTMLElement;
    });
    document.body.append(host);
    document.querySelector<HTMLButtonElement>("th .h")!.click();
    await settle();
    expect(builds).toBe(1);
  });

  it("sorts from the keyboard and announces the direction", async () => {
    van.add(document.body, xTable({ rows: van.state(sampleSensors), columns: sensorCols }));
    const sortable = document.querySelector<HTMLElement>(".vx-table__sort")!;
    const th = sortable.closest("th")!;
    expect(sortable.tabIndex).toBe(0);
    expect(th.getAttribute("aria-sort")).toBe("none");
    sortable.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    expect(th.getAttribute("aria-sort")).toBe("ascending");
  });

  it("drops a primaryColor that would inject other declarations", () => {
    const warn = console.warn;
    console.warn = () => undefined;
    van.add(
      document.body,
      xTable({ rows: van.state(sampleSensors), columns: sensorCols, primaryColor: "red; display: none" }),
    );
    console.warn = warn;
    expect(document.body.innerHTML).not.toContain("display: none");
  });
});
