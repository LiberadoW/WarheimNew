import React, { useState } from "react";
import * as R from "./rules";

// "Zwolnij": a hero or a henchman leaves the company during recruitment.
// Whole units (a hero, a group) or one model of a group; equipment goes to the stash.
export default function Dismissal({ post, update }) {
  const [id, setId] = useState("");
  const [model, setModel] = useState("all");
  const [role, setRole] = useState("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const units = post.units.filter((u) => u.type !== "Najemne Ostrze");
  const unit = units.find((u) => u.uniqueId === id);
  if (!units.length) return null;
  const count = unit ? R.modelCount(unit) : 0;
  const group = count > 1;
  const single = group && model !== "all";
  const roles = unit && single ? R.commandRoles(unit) : [];
  const needsRole = single && roles.length > 1;
  const reset = () => {
    setId("");
    setModel("all");
    setRole("");
    setNote("");
    setConfirm(false);
  };
  const target = unit ? (single ? `${R.label(unit)} #${Number(model) + 1}` : R.label(unit)) : "";
  return (
    <details className="campaign-card campaign-dismissal">
      <summary>Zwolnij bohatera lub stronnika</summary>
      <p className="campaign-muted">
        Możesz zwolnić dowolny model w sekwencji po potyczce (s. 410). Ekwipunek zwolnionego modelu zostaje w
        skarbcu kompanii.
      </p>
      <label>
        Kogo zwolnić
        <select
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setModel("all");
            setRole("");
            setConfirm(false);
          }}
        >
          <option value="">Wybierz</option>
          {units.map((u) => (
            <option key={u.uniqueId} value={u.uniqueId}>
              {R.label(u)} · {u.type}
              {R.modelCount(u) > 1 ? ` · ${R.modelCount(u)} modeli` : ""}
            </option>
          ))}
        </select>
      </label>
      {group && (
        <label>
          Zakres
          <select
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              setRole("");
              setConfirm(false);
            }}
          >
            <option value="all">Cała grupa</option>
            {Array.from({ length: count }, (_, i) => (
              <option key={i} value={i}>
                Model #{i + 1}
                {unit.campaignModelStatus?.[i]?.dead ? " (poległy)" : unit.campaignModelStatus?.[i]?.captured ? " (pojmany)" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {needsRole && (
        <label>
          Który to model
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Wybierz</option>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
      {unit && (
        <>
          <label>
            Notatka (opcjonalnie)
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {!confirm ? (
            <button type="button" className="button button-secondary" disabled={needsRole && !role} onClick={() => setConfirm(true)}>
              Zwolnij: {target}
            </button>
          ) : (
            <div className="campaign-row">
              <span>Zwolnić {target}? Ekwipunek trafi do skarbca.</span>
              <button
                type="button"
                className="button"
                onClick={() => {
                  update((p) => {
                    if (single) {
                      const left = R.removeGroupModel(p, id, Number(model), role || null);
                      R.storeDeadEquipment(p, unit, 1, "ekwipunek zwolnionego do skarbca");
                      R.log(p, "dismissal", `${target}${left ? ` (${left.toLowerCase()})` : ""} opuszcza grupę, ekwipunek zostaje w skarbcu.${note ? ` ${note}` : ""}`);
                    } else R.dismissUnit(p, id, note);
                  });
                  reset();
                }}
              >
                Tak, zwolnij
              </button>
              <button type="button" className="button button-ghost" onClick={() => setConfirm(false)}>
                Anuluj
              </button>
            </div>
          )}
        </>
      )}
    </details>
  );
}
