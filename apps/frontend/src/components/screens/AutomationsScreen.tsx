"use client";

import { Icon } from "@/components/Icons";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/telegram";

export function AutomationsScreen({ active }: { active: boolean }) {
  const { state, dispatch } = useStore();
  const enabledCount = state.automations.filter((i) => i.enabled).length;

  const toggle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    haptic("selection");
    dispatch({ type: "toggle-automation", id });
  };

  const openEdit = (automation: typeof state.automations[number]) => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "edit-automation", automation } });
  };

  const openCreate = () => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "create-automation" } });
  };

  return (
    <section className={`screen ${active ? "screen-active" : ""}`} data-screen="automations">
      <div className="scroll">
        <div className="autom-head">
          <div>
            <div className="muted small" style={{ fontSize: 10.5, letterSpacing: ".07em", textTransform: "uppercase" }}>
              Active · {enabledCount} / {state.automations.length}
            </div>
            <h3>Автоматизации</h3>
          </div>
          <button className="fab" onClick={openCreate}>
            <Icon name="plus" size={14} />
            Создать
          </button>
        </div>

        {/* Builder if-then preview (статичный демо) */}
        <div className="iridescent builder">
          <div className="lit-glow" />
          <div className="section-head">
            <b>Конструктор</b>
            <span className="muted small">If-then без кода</span>
          </div>

          <div className="b-step condition">
            <span className="b-tag">IF</span>
            <b>TON</b>
            <span className="b-pill">&lt; $3.20</span>
            <span style={{ marginLeft: "auto" }} className="muted small">price</span>
          </div>
          <div className="b-and">AND</div>
          <div className="b-step condition">
            <span className="b-tag">IF</span>
            <b>24h vol</b>
            <span className="b-pill">&gt; $200M</span>
          </div>
          <div className="b-and">THEN</div>
          <div className="b-step">
            <span className="b-tag">DO</span>
            <b>Buy TON</b>
            <span className="b-pill">$50</span>
            <span style={{ marginLeft: "auto" }} className="muted small">STON.fi</span>
          </div>

          <div className="b-preview">
            Сейчас: TON $3.45 · vol $214M.<br />
            Условие <b>не выполнено</b>. Агент будет ждать пока цена опустится ниже $3.20.
          </div>
        </div>

        {state.automations.map((a) => (
          <div
            key={a.id}
            className="glass autom"
            style={{ cursor: "pointer" }}
            onClick={() => openEdit(a)}
          >
            <div className="autom-icon">
              <Icon name={a.icon} size={18} />
            </div>
            <div className="autom-body">
              <div className="autom-title">{a.title}</div>
              <div className="muted small">{a.desc}</div>
              {a.progress !== undefined && (
                <div className="progress" style={{ width: "100%" }}>
                  <span style={{ width: `${a.progress}%` }} />
                </div>
              )}
              {a.pnl && <span className={`pnl-pill ${a.pnl.kind}`}>{a.pnl.text}</span>}
            </div>
            <label className="switch" onClick={(e) => e.stopPropagation()}>
              <input type="checkbox" checked={a.enabled} onChange={(e) => toggle(a.id, e as unknown as React.MouseEvent)} />
              <span />
            </label>
          </div>
        ))}

        {state.automations.length === 0 && (
          <div className="glass" style={{ padding: "32px 18px", textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 6, fontWeight: 500 }}>
              Пока нет автоматизаций
            </div>
            <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 16, lineHeight: 1.5 }}>
              Создай первую — DCA, Sniper или Alert. Агент будет работать в фоне в твоих лимитах.
            </div>
            <button className="btn-primary" style={{ height: 40, padding: "0 20px", display: "inline-flex", alignItems: "center", gap: 6 }} onClick={openCreate}>
              <Icon name="plus" size={12} /> Создать первую
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
