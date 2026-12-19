import React from "react";
import { standings } from "./standings";

// Table of the campaign: 1 point per win, 0 for a loss.
const StandingsSection = ({ members, games, names, userId }) => {
  const rows = standings(members, games, names);
  // Equal points share a place (1, 1, 3).
  const place = rows.map((r, i) => (i && r.points === rows[i - 1].points ? null : i + 1));
  place.forEach((p, i) => {
    if (p === null) place[i] = place[i - 1];
  });
  return (
    <section className="hub-card" aria-label="Tabela kampanii">
      <div className="hub-card-head">
        <h3>Tabela kampanii</h3>
        <span className="hub-muted">Wygrana 1 pkt · porażka 0 pkt</span>
      </div>
      <div className="roster-stats-scroll">
        <table className="roster-stats hub-standings">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col" className="hub-standings-name">Gracz</th>
              <th scope="col" title="Rozegrane">M</th>
              <th scope="col" title="Wygrane">W</th>
              <th scope="col" title="Porażki">P</th>
              <th scope="col" title="Remisy">R</th>
              <th scope="col" title="Punkty">Pkt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.uid} className={r.uid === userId ? "is-me" : undefined}>
                <td>{place[i]}</td>
                <td className="hub-standings-name">{r.name}</td>
                <td>{r.played}</td>
                <td>{r.wins}</td>
                <td>{r.losses}</td>
                <td>{r.draws}</td>
                <td><strong>{r.points}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default StandingsSection;
