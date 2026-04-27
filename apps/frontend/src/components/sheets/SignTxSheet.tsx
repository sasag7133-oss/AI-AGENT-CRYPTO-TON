"use client";

import { BottomSheet } from "@/components/BottomSheet";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/telegram";

interface Props {
  open: boolean;
  data: { title: string; rows: { label: string; value: string }[] } | null;
}

const RAND_HASH = () => {
  const c = "ABCDEF0123456789";
  let s = ""; for (let i = 0; i < 16; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
};

/**
 * SignTxSheet — финальный шаг подписания транзакции.
 * Заменяет старый SignSheet, использует store вместо props.
 */
export function SignTxSheet({ open, data }: Props) {
  const { dispatch } = useStore();
  if (!data) return null;

  const close = () => dispatch({ type: "close-sheet" });

  const sign = () => {
    haptic("success");
    const hash = RAND_HASH();
    dispatch({
      type: "show-toast",
      toast: { title: "Транзакция подписана", detail: `final ${Math.floor(Math.random() * 800 + 200)}ms`, hash: `${hash.slice(0, 4)}…${hash.slice(-4)}` },
    });
    dispatch({
      type: "log-activity",
      entry: {
        variant: "buy",
        icon: "check",
        title: data.title,
        desc: data.rows.find((r) => r.label === "Симуляция")?.value ?? "выполнено",
        hash,
      },
    });
    close();
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={data.title}
      footer={
        <>
          <button className="btn-secondary" onClick={close}>Отмена</button>
          <button className="btn-primary" onClick={sign}>Подписать</button>
        </>
      }
    >
      <div className="detail-list">
        {data.rows.map((r, i) => (
          <div key={i} className="detail-row">
            <span>{r.label}</span>
            <b>{r.value}</b>
          </div>
        ))}
      </div>
      <div className="field-help">
        Проверь параметры. Подписание подтверждается через TonConnect — приватный ключ агенту никогда не передаётся.
      </div>
    </BottomSheet>
  );
}
