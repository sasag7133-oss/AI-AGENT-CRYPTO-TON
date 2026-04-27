"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { Icon } from "@/components/Icons";
import { useStore, type Automation } from "@/lib/store";
import { haptic } from "@/lib/telegram";

export function EditAutomationSheet({ automation, open }: { automation: Automation | null; open: boolean }) {
  const { dispatch } = useStore();
  if (!automation) return null;

  const close = () => dispatch({ type: "close-sheet" });

  const handleToggle = () => {
    haptic("selection");
    dispatch({ type: "toggle-automation", id: automation.id });
  };

  const handleDelete = () => {
    haptic("warning");
    dispatch({ type: "delete-automation", id: automation.id });
    dispatch({
      type: "show-toast",
      toast: { title: "Автоматизация удалена", detail: automation.title },
    });
    close();
  };

  const ageDays = Math.max(1, Math.floor((Date.now() - automation.createdAt) / 86400_000));

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={automation.title}
      footer={
        <>
          <button className="btn-primary" onClick={handleToggle}>
            {automation.enabled ? "⏸ Поставить на паузу" : "▶ Запустить"}
          </button>
          <button className="btn-danger" onClick={handleDelete}>
            Удалить автоматизацию
          </button>
        </>
      }
    >
      <div className="detail-list">
        <div className="detail-row">
          <span>Тип</span>
          <b>{TYPE_LABEL[automation.type]}</b>
        </div>
        <div className="detail-row">
          <span>Параметры</span>
          <b style={{ fontSize: 12, color: "var(--text-2)", maxWidth: 240 }}>{automation.desc}</b>
        </div>
        <div className="detail-row">
          <span>Статус</span>
          <b style={{ color: automation.enabled ? "#6FE2A8" : "var(--text-3)" }}>
            {automation.enabled ? "Активна" : "На паузе"}
          </b>
        </div>
        <div className="detail-row">
          <span>Работает</span>
          <b>{ageDays} {ageDays === 1 ? "день" : ageDays < 5 ? "дня" : "дней"}</b>
        </div>
        {automation.pnl && (
          <div className="detail-row">
            <span>PnL</span>
            <b style={{ color: automation.pnl.kind === "up" ? "#6FE2A8" : automation.pnl.kind === "down" ? "var(--danger)" : "var(--text-2)" }}>
              {automation.pnl.text}
            </b>
          </div>
        )}
      </div>

      {automation.type === "copy" && automation.pnl?.kind === "down" && (
        <div className="agent-insight" style={{ marginBottom: 14 }}>
          <Icon name="warn" size={14} />
          <div>
            <b>Агент рекомендует</b>
            <span>Трейдер 7 дней в минусе. Поставь на паузу или замени.</span>
          </div>
        </div>
      )}

      <button
        className="qchip"
        style={{ width: "100%", padding: "10px 0", borderRadius: 12, fontSize: 12, marginBottom: 8 }}
        onClick={() => { haptic("light"); }}
      >
        <Icon name="sliders" size={12} /> Изменить параметры
      </button>
    </BottomSheet>
  );
}

const TYPE_LABEL: Record<Automation["type"], string> = {
  dca:    "DCA · покупка по расписанию",
  sniper: "Sniper · новые пулы",
  copy:   "Copy · повтор за трейдером",
  alert:  "Alert · ценовое уведомление",
  limit:  "Limit · лимитный ордер",
};
