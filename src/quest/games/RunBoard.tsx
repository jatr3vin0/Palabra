import { useState } from "react";
import { family, player, selectPlayer, type Summary } from "./caravan";
const names = [...family, "Guide I", "Guide II", "Guide III"];
export function RunBoard({
  summary: s,
  win,
  gap,
  replay,
  leave,
  gameName,
}: {
  summary: Summary;
  win: boolean;
  gap: string;
  replay: (remix: boolean) => void;
  leave: () => void;
  gameName: (id: string) => string;
}) {
  const [slot, setSlot] = useState(player);
  const road = s.road;
  const visible = s.board.filter(
    (b, i) =>
      b.slot === s.slot ||
      (i < s.board.length - 1 &&
        i >= Math.max(0, s.rank - 2) &&
        i <= Math.max(0, s.rank + 1)),
  );
  const next = s.above,
    personal = s.personal;
  return (
    <div
      data-en="true"
      data-run-board=""
      style={{
        color: "#f2fbff",
        background: "#101c37",
        borderRadius: 26,
        padding: 20,
        fontSize: 23,
        lineHeight: 1.34,
        textAlign: "left",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          color: "#88e4e6",
          fontWeight: 800,
        }}
      >
        <span>
          LEVEL {s.level} · {s.remix ? "REMIX" : "LOCAL"} · {family[s.slot]}
        </span>
        <span>
          {personal
            ? s.rank === s.board.length - 1
              ? "Personal best"
              : "#" + (s.rank + 1)
            : "First clear ahead"}
        </span>
      </div>
      <strong style={{ fontSize: 34, color: s.record ? "#ffda73" : "white" }}>
        {!win
          ? "¡Casi! · " + gap
          : s.record
            ? s.old
              ? "New record!"
              : "First record!"
            : "¡Misión cumplida!"}
      </strong>
      <div>
        {s.mark.points} pts · {s.mark.time}s · Best {personal?.points ?? "—"} ·
        Fastest {personal ? personal.fastest + "s" : "—"}
      </div>
      <div style={{ color: "#ffe69a", marginTop: 5 }}>
        {next && personal
          ? "Pass " +
            names[next.slot] +
            " with " +
            (next.points - personal.points + 1) +
            " more points"
          : personal
            ? "Lead the pack · aim for " + (personal.points + 1)
            : "Complete this stage to enter the board"}
      </div>
      <div style={{ margin: "10px 0", color: "#a2f4d9" }}>
        {s.mark.badge} {s.mark.word} · {s.mark.gold} gold · Best chain ×{s.high}{" "}
        {s.helped > 0 ? "· Guided " + s.helped : ""}
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button
          data-next-run=""
          style={{
            background: "#ffd16d",
            color: "#121f37",
            fontWeight: 900,
            padding: 19,
            borderRadius: 18,
            flex: 1,
            fontSize: 28,
          }}
          onClick={() => replay(win || s.remix)}
        >
          {win
            ? s.remix
              ? "Beat your remix time"
              : "Remix · faster waves"
            : "Retry level " + s.level}
        </button>
        <button
          style={{ padding: 18, background: "#2f4366", borderRadius: 18 }}
          onClick={leave}
        >
          Exit
        </button>
      </div>
      <details
        data-passport=""
        style={{
          background: "#173553",
          padding: 14,
          borderRadius: 18,
          marginTop: 12,
        }}
      >
        <summary
          style={{ cursor: "pointer", color: "#ffdd89", fontWeight: 800 }}
        >
          {road.cards.length} cards · +{road.earned} mi · {road.remaining} mi to{" "}
          {road.next}
          <div
            style={{
              height: 9,
              marginTop: 9,
              background: "#39526b",
              borderRadius: 8,
            }}
          >
            <div
              style={{
                height: "100%",
                borderRadius: 8,
                background: "#64e5c5",
                width: (120 - road.remaining) / 1.2 + "%",
              }}
            />
          </div>
          <div style={{ fontSize: 20, color: "#b0eede", marginTop: 7 }}>
            Open {family[s.slot]}’s album · {road.untilCache} clean plays to a
            cache
          </div>
        </summary>
        <div style={{ marginTop: 14 }}>
          {road.miles} miles · {road.stage} stops · {road.bridges} bridges
          <div>Today ×2 miles · {road.today.map(gameName).join(" · ")}</div>
          <p style={{ margin: "10px 0", color: "#a5fff0" }}>
            Use a card without help in a different game for the first time to
            earn 5 miles and slow the action for 5 seconds.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2,minmax(0,1fr))",
              gap: 8,
              maxHeight: 340,
              overflowY: "auto",
              touchAction: "pan-y",
            }}
          >
            {road.cards
              .slice()
              .reverse()
              .map((card, i) => (
                <div
                  key={i}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: card.travelled ? "#79501e" : "#10213a",
                    overflowWrap: "anywhere",
                  }}
                >
                  <strong>{card.es}</strong>
                  <div>{card.en}</div>
                  <small style={{ color: "#b7ffed" }}>
                    {card.travelled
                      ? "★ Bridge"
                      : "From " + gameName(card.first)}{" "}
                    · ×{card.visits}
                  </small>
                </div>
              ))}
            <div
              style={{
                border: "2px dashed #7794ab",
                padding: 12,
                borderRadius: 12,
              }}
            >
              Next card · ?
            </div>
          </div>
        </div>
      </details>
      <div style={{ margin: "12px 0 4px", color: "#a4c7df", fontSize: 20 }}>
        Nearby runners · Guides are computer targets
      </div>
      {visible.map((b) => (
        <div
          key={b.slot}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            padding: "4px 9px",
            background: b.slot === s.slot ? "#265566" : "#192946",
            borderRadius: 10,
            marginBottom: 4,
          }}
        >
          <strong style={{ width: 110 }}>{names[b.slot]}</strong>
          <span style={{ color: "#ffd56f", width: 88 }}>
            {"★".repeat(b.stars)}
          </span>
          <span
            style={{
              flex: 1,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {b.word} {b.gold ? "✦" + b.gold : b.badge}
          </span>
          <span>
            {b.points} · {b.time}s
          </span>
        </div>
      ))}
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginTop: 10,
        }}
      >
        Next runner
        <select
          aria-label="Next runner"
          style={{
            background: "#344a6e",
            color: "white",
            padding: 12,
            borderRadius: 12,
          }}
          value={slot}
          onChange={(e) => {
            selectPlayer(+e.target.value);
            setSlot(+e.target.value);
          }}
        >
          {family.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <button
          style={{ marginLeft: "auto", padding: 12 }}
          onClick={() => replay(false)}
        >
          Replay level
        </button>
      </label>
    </div>
  );
}
