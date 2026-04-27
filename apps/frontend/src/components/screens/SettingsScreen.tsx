"use client";

import { Icon } from "@/components/Icons";
import { useStore, type Settings } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const MODES: { id: Settings["mode"]; icon: "eye" | "chat" | "bolt"; title: string; sub: string }[] = [
  { id: "observer", icon: "eye",  title: "Observer", sub: "только смотрит" },
  { id: "suggest",  icon: "chat", title: "Suggest",  sub: "предлагает" },
  { id: "auto",     icon: "bolt", title: "Auto",     sub: "сам в лимитах" },
];

const LIMITS: { key: keyof Settings["limits"]; title: string; desc: string; format: (v: number) => string }[] = [
  { key: "daily",    title: "В день",                desc: "Максимум на все автоматизации",          format: (v) => `$${v}` },
  { key: "perTx",    title: "За транзакцию",         desc: "Максимум на одну операцию",              format: (v) => `$${v}` },
  { key: "slippage", title: "Slippage",              desc: "Максимально допустимое проскальзывание", format: (v) => `${v}%` },
  { key: "minLiq",   title: "Min ликвидность пула",  desc: "Не торгуем мелкие пулы",                 format: (v) => v >= 1000 ? `$${v / 1000}k` : `$${v}` },
];

export function SettingsScreen({ active }: { active: boolean }) {
  const { state, dispatch } = useStore();
  const { mode, limits, allowlist } = state.settings;

  const setMode = (m: Settings["mode"]) => {
    haptic("selection");
    dispatch({ type: "set-mode", mode: m });
  };

  const editLimit = (key: keyof Settings["limits"]) => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "edit-limit", key, current: limits[key] } });
  };

  const removeToken = (token: string) => {
    haptic("warning");
    dispatch({ type: "remove-token", token });
    dispatch({ type: "show-toast", toast: { title: "Удалено из allowlist", detail: token } });
  };

  const addToken = () => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "add-token" } });
  };

  const stopAll = () => {
    haptic("warning");
    state.automations.filter((a) => a.enabled).forEach((a) => {
      dispatch({ type: "toggle-automation", id: a.id });
    });
    dispatch({ type: "show-toast", toast: { title: "Все автоматизации остановлены" } });
  };

  return (
    <section className={`screen ${active ? "screen-active" : ""}`} data-screen="settings">
      <div className="scroll">
        <div className="settings-head">
          <div className="muted small" style={{ fontSize: 10.5, letterSpacing: ".07em", textTransform: "uppercase" }}>
            Agent settings
          </div>
          <h3>Autonomy</h3>
        </div>

        <div className="glass autonomy-card">
          <div className="section-head">
            <b>Режим</b>
            <span className="muted small">Сменить можно когда угодно</span>
          </div>
          <div className="autonomy-modes">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={`am-btn ${mode === m.id ? "on" : ""}`}
                onClick={() => setMode(m.id)}
              >
                <Icon name={m.icon} size={14} />
                <b>{m.title}</b>
                <span>{m.sub}</span>
              </button>
            ))}
          </div>
          <div className="autonomy-desc">
            {mode === "observer" && (<>В режиме <b>Observer</b> агент только наблюдает и не выполняет операций. Подходит для знакомства.</>)}
            {mode === "suggest"  && (<>В режиме <b>Suggest</b> агент находит возможности и предлагает их в чате. Каждое действие требует подтверждения.</>)}
            {mode === "auto"     && (<>В режиме <b>Auto</b> агент сам выполняет операции в рамках лимитов ниже. По любой подозрительной операции — спрашивает подтверждение.</>)}
          </div>
        </div>

        <div className="glass section">
          <div className="section-head">
            <b>Лимиты расходов</b>
          </div>
          {LIMITS.map((l) => (
            <div key={l.key} className="lim-row">
              <div className="lim-label">
                <b>{l.title}</b>
                <span>{l.desc}</span>
              </div>
              <button className="lim-val" onClick={() => editLimit(l.key)}>
                {l.format(limits[l.key])} <Icon name="arrow-right" size={12} />
              </button>
            </div>
          ))}
        </div>

        <div className="glass section">
          <div className="section-head">
            <b>Allowlist токенов</b>
            <span className="muted small">{allowlist.length} токенов · tap для удаления</span>
          </div>
          <div className="allowlist-row">
            {allowlist.map((t) => (
              <span
                key={t}
                className="allow-chip removable"
                onClick={() => removeToken(t)}
              >
                {t}
              </span>
            ))}
            <button className="allow-chip add" onClick={addToken}>
              + добавить
            </button>
          </div>
        </div>

        <button
          className="glass kill-row"
          style={{ width: "100%", appearance: "none", border: "0.5px solid var(--glass-border)", textAlign: "left", cursor: "pointer" }}
          onClick={stopAll}
        >
          <span className="kill-ic">
            <Icon name="power" size={14} />
          </span>
          <div>
            <b>Kill switch</b>
            <span>Остановить всё. Открытые позиции не трогает.</span>
          </div>
          <span className="health-cta" style={{ pointerEvents: "none" }}>Stop all</span>
        </button>
      </div>
    </section>
  );
}
