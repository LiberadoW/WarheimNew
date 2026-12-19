import React from "react";
import { render, screen } from "@testing-library/react";
import { standings } from "./standings";
import StandingsSection from "./StandingsSection";

const names = { a: "Anna", b: "Bartek", c: "Celina" };
const done = (round, players, winner) => ({ round, players, status: "done", result: { winner } });
const games = [
  done(1, ["a", "b"], "a"),
  done(1, ["c"], undefined),
  { round: 1, players: ["c"], bye: true, status: "bye" },
  done(2, ["a", "c"], "c"),
  done(2, ["b", "x"], "draw"),
  { round: 3, players: ["a", "b"], status: "planned", result: null },
];

test("1 point per win, 0 per loss, draw or bye; unfinished games ignored", () => {
  const rows = standings(["a", "b", "c"], games, names);
  expect(rows.map((r) => [r.name, r.played, r.wins, r.losses, r.draws, r.points])).toEqual([
    ["Celina", 1, 1, 0, 0, 1],
    ["Anna", 2, 1, 1, 0, 1],
    ["Bartek", 2, 0, 1, 1, 0],
  ]);
});

test("players with no games are listed with zeros", () => {
  expect(standings(["a", "b"], [], names).map((r) => r.points)).toEqual([0, 0]);
});

test("equal points share a place", () => {
  render(<StandingsSection members={["a", "b", "c"]} games={games} names={names} userId="a" />);
  const places = screen.getAllByRole("row").slice(1).map((r) => r.cells[0].textContent);
  expect(places).toEqual(["1", "1", "3"]);
});
