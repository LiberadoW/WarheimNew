import React, { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import * as R from "./rules";
import Recruitment from "./Recruitment";
import { commandRoleProblem, legacyJoins, undoLegacyJoin } from "./recruiting";

const army = { name: "Kompania testowa", maxModels: 15, heroes: {
  Zelota: { type: "Stronnik", cost: 20, number: 99, rules: ["Chorążowie & sygnaliści"] },
} };

function selectBannerGroup() {
  fireEvent.change(screen.getByLabelText("Model bandy"), { target: { value: "Zelota" } });
  fireEvent.change(screen.getByLabelText("Przydział stronnika"), { target: { value: "Chorąży" } });
  fireEvent.change(screen.getByLabelText("Źródło / zasada dostępności"), { target: { value: "Profil testowy" } });
}

const zelota = (roles, extra = {}) => ({
  uniqueId: roles.join("") || "plain", unitName: "Zelota", type: "Stronnik", number: roles.length ? 2 : 99,
  selectedNumber: roles.length || 1, cost: 20, totalCost: 20 + 20 * roles.length, exp: 0, rules: [],
  startingEquipment: ["Sztylet"], optionalEquipment: [...roles], equipmentList: { Sztylet: [2, 0] },
  campaignModelStatus: Array.from({ length: roles.length || 1 }, () => ({})), stats: { Początkowa: [4, 3, 3, 3, 3, 1, 3, 1, 7] },
  ...extra,
});

test("a banner bearer's group takes only a musician, and the other way round", () => {
  expect(R.joiningRole(zelota(["Chorąży"]))).toBe("Sygnalista");
  expect(R.joiningRole(zelota(["Sygnalista"]))).toBe("Chorąży");
  expect(R.joiningRole(zelota(["Chorąży", "Sygnalista"]))).toBe("full");
  expect(R.joiningRole(zelota([]))).toBeNull();
  const g = zelota(["Chorąży"]);
  expect(R.addGroupModel(g)).toBe("Sygnalista");
  expect(g.optionalEquipment).toEqual(["Chorąży", "Sygnalista"]);
  expect(g.selectedNumber).toBe(2);
  expect(g.totalCost).toBe(20 * 2 + 40);
  expect(() => R.addGroupModel(g)).toThrow(/pełna/);
});

test("groups merge only banner bearer with musician", () => {
  const plain = zelota([]);
  const banner = zelota(["Chorąży"]);
  const horn = zelota(["Sygnalista"]);
  expect(R.mergeProblem(banner, plain)).toMatch(/tylko sygnalista/);
  expect(R.mergeProblem(banner, zelota(["Chorąży"], { uniqueId: "b2" }))).toMatch(/tylko sygnalista/);
  expect(R.mergeProblem(banner, horn)).toBeNull();
  const post = { units: [banner, horn], journal: [], injuries: {} };
  R.mergeGroups(post, banner.uniqueId, horn.uniqueId);
  expect(post.units).toHaveLength(1);
  expect(banner.optionalEquipment).toEqual(["Chorąży", "Sygnalista"]);
  expect(banner.totalCost).toBe(80);
});

test("the recruit joining the banner bearer becomes the musician for +20 zk", () => {
  let latest;
  function Harness() {
    const [p, setP] = useState({ units: [zelota(["Chorąży"])], armyRules: [], treasury: 100, recruitBudget: 5, recruitBudgetLocked: true, journal: [], rollDrafts: {} });
    latest = p;
    const update = (fn) => setP((cur) => { const c = JSON.parse(JSON.stringify(cur)); fn(c); return c; });
    return <Recruitment post={p} update={update} army={army} />;
  }
  render(<Harness />);
  selectBannerGroup();
  expect(screen.getByText(/rekrut dołącza jako/i)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Dołącz rekruta" }));
  expect(latest.treasury).toBe(100 - 40);
  expect(latest.units[0].optionalEquipment).toEqual(["Chorąży", "Sygnalista"]);
  expect(latest.journal.find((entry) => entry.type === "recruitment").text).toMatch(/dołącza jako sygnalista/);
});

test("a joined recruit can be undone: gold, PD pool and the role come back", () => {
  let latest;
  function Harness() {
    const [p, setP] = useState({ units: [zelota(["Chorąży"], { exp: 2 })], armyRules: [], treasury: 100, recruitBudget: 5, recruitBudgetLocked: true, journal: [], rollDrafts: {} });
    latest = p;
    const update = (fn) => setP((cur) => { const c = JSON.parse(JSON.stringify(cur)); fn(c); return c; });
    return <Recruitment post={p} update={update} army={army} />;
  }
  render(<Harness />);
  selectBannerGroup();
  fireEvent.click(screen.getByRole("button", { name: "Dołącz rekruta" }));
  expect(latest.treasury).toBe(100 - 44); // 20 + 2 PD × 2 + 20 for the role
  expect(latest.recruitBudget).toBe(3);
  fireEvent.click(screen.getByRole("button", { name: "Cofnij" }));
  expect(latest.treasury).toBe(100);
  expect(latest.recruitBudget).toBe(5);
  expect(latest.units[0]).toMatchObject({ selectedNumber: 1, optionalEquipment: ["Chorąży"], totalCost: 40 });
  expect(latest.experiencedJoins).toEqual([]);
});

test("a recruit joined before joins were recorded is undone from the journal", () => {
  const g = zelota([], { selectedNumber: 2, campaignModelStatus: [{}, {}], totalCost: 40, exp: 1 });
  const p = { units: [g], treasury: 10, recruitBudget: 2, journal: [{ id: "j1", type: "recruitment", text: "Doświadczony Zelota: 27 zk, 1 PD puli." }] };
  expect(legacyJoins(p)).toEqual([{ id: "j1", legacy: true, name: "Zelota", role: null, cost: 27, exp: 1 }]);
  undoLegacyJoin(p, "j1");
  expect(p.treasury).toBe(37);
  expect(p.recruitBudget).toBe(3);
  expect(g.selectedNumber).toBe(1);
  expect(g.campaignModelStatus).toEqual([{}]);
  expect(legacyJoins(p)).toEqual([]);
});

test("a fallen banner bearer frees the role for a new recruit", () => {
  const recruit = zelota([], { rules: ["Chorążowie & sygnaliści"] });
  // Model #1 is the banner bearer, model #2 the musician.
  const group = zelota(["Chorąży", "Sygnalista"], {
    rules: ["Chorążowie & sygnaliści"],
    campaignModelStatus: [{ dead: true }, {}],
  });
  expect(R.heldRoles(group)).toEqual(["Sygnalista"]);
  expect(R.joiningRole(group)).toBe("Chorąży");
  expect(commandRoleProblem({ units: [group] }, recruit, "Chorąży")).toBeNull();
  expect(commandRoleProblem({ units: [group] }, recruit, "Sygnalista")).toMatch(/ma już sygnalistę/);
  // Closing the sequence drops the dead model's role with him.
  expect(R.withoutDeadRoles(group)).toEqual(["Sygnalista"]);
  // A lone banner bearer who died blocks nothing.
  const alone = zelota(["Chorąży"], { campaignModelStatus: [{ dead: true }] });
  expect(commandRoleProblem({ units: [alone] }, recruit, "Chorąży")).toBeNull();
});

test("an older roster with both roles on one survivor can release the fallen one", () => {
  const recruit = zelota([], { rules: ["Chorążowie & sygnaliści"] });
  const survivor = zelota(["Chorąży", "Sygnalista"], { selectedNumber: 1, campaignModelStatus: [{}] });
  expect(R.unclearRoles(survivor)).toBe(true);
  expect(commandRoleProblem({ units: [survivor] }, recruit, "Chorąży")).toMatch(/Korekty postaci/);
  R.releaseRole(survivor, "Chorąży");
  expect(survivor.optionalEquipment).toEqual(["Sygnalista"]);
  expect(commandRoleProblem({ units: [survivor] }, recruit, "Chorąży")).toBeNull();
});

test("merging a new banner bearer into the musician's group keeps only living roles", () => {
  const group = zelota(["Chorąży", "Sygnalista"], { campaignModelStatus: [{ dead: true }, {}] });
  const banner = zelota(["Chorąży"], { uniqueId: "new" });
  expect(R.mergeProblem(group, banner)).toBeNull();
  const post = { units: [group, banner], journal: [], injuries: {} };
  R.mergeGroups(post, group.uniqueId, banner.uniqueId);
  expect(group.optionalEquipment).toEqual(["Sygnalista", "Chorąży"]);
  expect(group.selectedNumber).toBe(2);
});
