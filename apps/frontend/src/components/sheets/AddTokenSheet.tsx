"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const POPULAR = ["TON", "USDT", "NOT", "stTON", "DOGS", "HMSTR", "CATI", "MAJOR", "BMTON"];

export function AddTokenSheet({ open }: { open: boolean }) {
  const { state, dispatch } = useStore();
  const [input, setInput] = useState("");

  const close = () => {
    dispatch({ type: "close-sheet" });
    setTimeout(() => setInput(""), 420);
  };

  const add = (token: string) => {
    const t = token.trim().toUpperCase();
    if (!t) return;
    if (state.settings.allowlist.includes(t)) {
      haptic("warning");
      dispatch({ type: "show-toast", toast: { title: "Токен уже в списке" } });
      return;
    }
    haptic("success");
    dispatch({ type: "add-token", token: t });
    dispatch({ type: "show-toast", toast: { title: "Добавлено в allowlist", detail: t } });
    close();
  };

  const filtered = POPULAR.filter(
    (t) => !state.settings.allowlist.includes(t) && t.includes(input.toUpperCase())
  );

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Добавить токен"
      footer={
        <>
          <button className="btn-secondary" onClick={close}>Отмена</button>
          <button className="btn-primary" onClick={() => add(input)} disabled={!input.trim()}>
            Добавить
          </button>
        </>
      }
    >
      <div className="field">
        <label className="field-label">Тикер или адрес контракта</label>
        <div className="field-input">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="TON, USDT или EQ..."
            autoFocus
            autoCapitalize="characters"
          />
        </div>
        <div className="field-help">Только токены из этого списка можно торговать в режиме Auto.</div>
      </div>

      {filtered.length > 0 && (
        <>
          <div className="field-label" style={{ marginTop: 18 }}>Популярные</div>
          <div className="allowlist-row">
            {filtered.map((t) => (
              <span
                key={t}
                className="allow-chip add"
                onClick={() => add(t)}
              >
                + {t}
              </span>
            ))}
          </div>
        </>
      )}
    </BottomSheet>
  );
}
