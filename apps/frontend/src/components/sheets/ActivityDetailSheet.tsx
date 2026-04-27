"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { Icon } from "@/components/Icons";
import { useStore, type ActivityEntry } from "@/lib/store";
import { haptic } from "@/lib/telegram";

export function ActivityDetailSheet({ entry, open }: { entry: ActivityEntry | null; open: boolean }) {
  const { dispatch } = useStore();
  if (!entry) return null;

  const close = () => dispatch({ type: "close-sheet" });

  const explorer = entry.hash ? `https://tonviewer.com/transaction/${entry.hash}` : null;

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Детали действия"
      footer={
        entry.hash ? (
          <>
            <button
              className="btn-secondary"
              onClick={() => {
                haptic("light");
                navigator.clipboard?.writeText(entry.hash!);
                dispatch({ type: "show-toast", toast: { title: "Хеш скопирован" } });
              }}
            >
              <Icon name="copy" size={12} /> Копировать hash
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                haptic("light");
                if (explorer) window.open(explorer, "_blank");
              }}
            >
              Открыть в Tonviewer
            </button>
          </>
        ) : (
          <button className="btn-secondary" onClick={close}>Закрыть</button>
        )
      }
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <span className={`act-ic ${entry.variant === "buy" ? "act-buy" : entry.variant === "pause" ? "act-pause" : ""}`} style={{ width: 40, height: 40 }}>
          <Icon name={entry.icon} size={18} />
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>{entry.title}</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{entry.time} · сегодня</div>
        </div>
        {entry.amount && (
          <span style={{ fontSize: 13, fontWeight: 500, fontVariantNumeric: "tabular-nums", color: entry.pnl?.includes("+") ? "#6FE2A8" : "var(--text-1)" }}>
            {entry.amount}
          </span>
        )}
      </div>

      <div className="detail-list">
        <div className="detail-row">
          <span>Действие</span>
          <b>{entry.title}</b>
        </div>
        <div className="detail-row">
          <span>Описание</span>
          <b style={{ fontSize: 12, color: "var(--text-2)", maxWidth: 240 }}>{entry.desc}</b>
        </div>
        {entry.pnl && (
          <div className="detail-row">
            <span>Результат</span>
            <b style={{ color: entry.pnl.includes("+") ? "#6FE2A8" : "var(--danger)" }}>{entry.pnl}</b>
          </div>
        )}
        <div className="detail-row">
          <span>Время</span>
          <b>{entry.time} · сегодня</b>
        </div>
        {entry.hash && (
          <div className="detail-row">
            <span>Hash</span>
            <b className="mono">{entry.hash}</b>
          </div>
        )}
      </div>

      {entry.variant === "pause" && (
        <div className="agent-insight" style={{ marginBottom: 14 }}>
          <Icon name="warn" size={14} />
          <div>
            <b>Почему пауза</b>
            <span>{entry.desc}. Агент защищает капитал — повторит когда условия улучшатся.</span>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
