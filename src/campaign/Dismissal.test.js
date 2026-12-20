import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import Dismissal from "./Dismissal";
import * as R from "./rules";

afterEach(cleanup);

const hero = { uniqueId: "h", unitName: "Herszt", type: "Bohater", selectedNumber: 1, rules: [], optionalEquipment: ["Miecz"], equipmentList: { Miecz: [10, 1] } };
const gang = { uniqueId: "g", unitName: "Zbir", type: "Stronnik", selectedNumber: 3, cost: 20, totalCost: 60, rules: [], optionalEquipment: ["Topór"], equipmentList: { Topór: [5, 1] }, campaignModelStatus: [{}, {}, {}] };

function setup() {
  let post = { units: [hero, gang], journal: [], inventory: [], advances: [{ id: "a", unitId: "h", resolved: false, rolls: [] }] };
  const update = (fn) => { const n = R.clone(post); fn(n); post = n; view.rerender(card()); };
  const card = () => <Dismissal post={post} update={update} />;
  const view = render(card());
  return () => post;
}

test("a hero can be released from recruitment, after confirming", () => {
  const get = setup();
  fireEvent.change(screen.getByLabelText("Kogo zwolnić"), { target: { value: "h" } });
  fireEvent.click(screen.getByRole("button", { name: /^Zwolnij:/ }));
  expect(get().units).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Tak, zwolnij" }));
  expect(get().units.map((u) => u.uniqueId)).toEqual(["g"]);
  expect(get().advances[0]).toMatchObject({ resolved: true, description: "Postać opuściła kompanię" });
  expect(get().journal.at(-1).text).toMatch(/Herszt opuszcza kompanię/);
  expect(get().inventory.map((i) => [i.name, i.quantity])).toEqual([["Miecz", 1]]);
});

test("one henchman leaves a group, or the whole group goes", () => {
  const get = setup();
  fireEvent.change(screen.getByLabelText("Kogo zwolnić"), { target: { value: "g" } });
  fireEvent.change(screen.getByLabelText("Zakres"), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: /^Zwolnij:/ }));
  fireEvent.click(screen.getByRole("button", { name: "Tak, zwolnij" }));
  expect(R.modelCount(get().units.find((u) => u.uniqueId === "g"))).toBe(2);
  expect(get().inventory.map((i) => [i.name, i.quantity])).toEqual([["Topór", 1]]);
  fireEvent.change(screen.getByLabelText("Kogo zwolnić"), { target: { value: "g" } });
  fireEvent.click(screen.getByRole("button", { name: /^Zwolnij:/ }));
  fireEvent.click(screen.getByRole("button", { name: "Tak, zwolnij" }));
  expect(get().units.map((u) => u.uniqueId)).toEqual(["h"]);
  // the released model's axe plus the two remaining models' axes
  expect(get().inventory.map((i) => [i.name, i.quantity])).toEqual([["Topór", 3]]);
});
