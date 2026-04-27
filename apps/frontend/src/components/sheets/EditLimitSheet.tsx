"use client";

import { useState, useEffect } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { useStore, type Settings } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const META: Record<keyof Settings["limits"], { title: string; help: string; prefix: string; suffix: string; presets: number[] }> = {
  daily:    { title: "Дневной лимит",      help: "Максимум долларов на все автоматизации за 24ч. По исчерпанию — пауза до завтра.", prefix: "$", suffix: "USDT", presets: [50, 100, 200, 500] },
  perTx:    { title: "Лимит на транзакцию", help: "Максимум на одну операцию агента. Защищает от больших ошибок.",                  prefix: "$", suffix: "USDT", presets: [10, 50, 100, 200] },
  slippage: { title: "Slippage",            help: "Максимально допустимое проскальзывание цены. На волатильных токенах поднимай.",  prefix: "",  suffix: "%",   presets: [0.5, 1, 2, 5] },
  minLiq:   { title: "Min ликвидность пула", help: "Не торгуем мелкие пулы — выше риск манипуляций.",                                prefix: "$", suffix: "",   presets: [10_000, 50_000, 100_000, 250_000] },
};

interface Props {
  open: boolean;
  limitKey: keyof Settings["limits"] | null;
  current: number | null;
}

export function EditLimitSheet({ open, limitKey, current }: Props) {
  const { dispatch } = useStore();
  const [value, setValue] = useState("");

  useEffect(() => {
    if (open && current !== null) {
      setValue(String(current));
    }
  }, [open, current]);

  if (!limitKey) return null;
  const meta = META[limitKey];

  const close = () => dispatch({ type: "close-sheet" });

  const save = () => {
    const num = parseFloat(value.replace(",", "."));
    if (isNaN(num) || num <= 0) {
      haptic("error");
      return;
    }
    haptic("success");
    dispatch({ type: "set-limit", key: limitKey, value: num });
    dispatch({ type: "show-toast", toast: { title: "Лимит обновлён", detail: `${meta.title}: ${meta.prefix}${num.toLocaleString("en-US")}${meta.suffix}` } });
    close();
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={meta.title}
      footer={
        <>
          <button className="btn-secondary" onClick={close}>Отмена</button>
          <button className="btn-primary" onClick={save}>Сохранить</button>
        </>
      }
    >
      <div className="field">
        <div className="field-input">
          {meta.prefix && <span className="prefix">{meta.prefix}</span>}
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="decimal"
            autoFocus
            step={limitKey === "slippage" ? "0.1" : "1"}
          />
          {meta.suffix && <span className="suffix">{meta.suffix}</span>}
        </div>
        <div className="field-help">{meta.help}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 12 }}>
        {meta.presets.map((p) => (
          <button
            key={p}
            className={`segmented-btn ${parseFloat(value) === p ? "on" : ""}`}
            style={{ padding: "10px 0", background: parseFloat(value) === p ? undefined : "rgba(255,255,255,0.03)" }}
            onClick={() => { haptic("selection"); setValue(String(p)); }}
          >
            {meta.prefix}{p >= 1000 ? `${p / 1000}k` : p}{meta.suffix}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
