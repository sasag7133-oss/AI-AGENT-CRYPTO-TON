"use client";

import { Icon } from "@/components/Icons";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/telegram";

export function ActivityScreen({ active }: { active: boolean }) {
  const { state, dispatch } = useStore();

  const openDetails = (entry: typeof state.activity[number]) => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "activity-detail", entry } });
  };

  return (
    <section className={`screen ${active ? "screen-active" : ""}`} data-screen="activity">
      <div className="scroll">
        <div className="autom-head">
          <div>
            <div className="muted small" style={{ fontSize: 10.5, letterSpacing: ".07em", textTransform: "uppercase" }}>
              Last 7 days
            </div>
            <h3>Activity</h3>
          </div>
          <button
            className="qchip"
            style={{ padding: "7px 12px", borderRadius: 10, fontSize: 11.5, fontWeight: 500 }}
            onClick={() => haptic("light")}
          >Export</button>
        </div>

        <div className="iridescent digest">
          <div className="lit-glow" />
          <h4>Weekend digest</h4>
          <div className="muted small">Что делал агент пока ты спал · 21:00 → 09:00</div>
          <div className="digest-grid">
            <div><b>+$48.20</b><span>net PnL</span></div>
            <div><b>{state.activity.filter((e) => e.variant === "buy").length}</b><span>транзакций</span></div>
            <div><b>0</b><span>ошибок</span></div>
          </div>
        </div>

        <div className="glass section">
          <div className="section-head">
            <b>Лента действий</b>
            <span className="muted small">live</span>
          </div>

          {state.activity.map((item) => (
            <button
              key={item.id}
              className="activity-row"
              style={{ width: "100%", appearance: "none", border: "none", background: "transparent", textAlign: "left", cursor: "pointer" }}
              onClick={() => openDetails(item)}
            >
              <span className={`act-ic ${item.variant === "buy" ? "act-buy" : item.variant === "pause" ? "act-pause" : ""}`}>
                <Icon name={item.icon} size={14} />
              </span>
              <div className="act-body">
                <b>{item.title}</b>
                <span>{item.desc}</span>
              </div>
              <span className="act-time">{item.time}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
