// Campaign standings: 1 point for a win, 0 for a loss. A draw is 0 points too
// (and is counted separately); byes and unfinished games do not count.
export const POINTS_FOR_WIN = 1;

export function standings(members = [], games = [], names = {}) {
  const rows = new Map(
    members.map((uid) => [uid, { uid, name: names[uid] || "Gracz", played: 0, wins: 0, losses: 0, draws: 0, points: 0 }]),
  );
  games
    .filter((g) => !g.bye && g.status === "done" && g.result?.winner)
    .forEach((g) => {
      const winner = g.result.winner;
      (g.players || []).forEach((uid) => {
        const row = rows.get(uid);
        if (!row) return; // a player who left the campaign
        row.played += 1;
        if (winner === "draw") row.draws += 1;
        else if (winner === uid) {
          row.wins += 1;
          row.points += POINTS_FOR_WIN;
        } else row.losses += 1;
      });
    });
  return [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      a.losses - b.losses ||
      a.name.localeCompare(b.name, "pl"),
  );
}
