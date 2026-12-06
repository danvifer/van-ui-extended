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

describe("xTable / outside click after a re-attach", () => {
  beforeEach(() => document.body.replaceChildren());
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("still closes an open filter popover when the table was detached and attached again", async () => {
    const filterableCols: XColumn<Sensor>[] = sensorCols.map((c, i) =>
      i === 0 ? { ...c, columnFilter: "basic" } : c,
    );
    const host = document.body.appendChild(document.createElement("div"));
    van.add(host, xTable({ rows: van.state(sampleSensors), columns: filterableCols }));
    await settle();
    host.remove();
    await settle();
    document.body.append(host);
    await settle();

    host.querySelector<HTMLButtonElement>("thead th button")!.click();
    await settle();
    expect(host.querySelector('thead th input[type="text"]')).not.toBeNull();

    document.body.click();
    await settle();
    expect(host.querySelector('thead th input[type="text"]')).toBeNull();
  });
});
