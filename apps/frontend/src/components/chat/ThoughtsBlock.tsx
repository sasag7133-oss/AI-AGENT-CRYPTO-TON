"use client";

import { useEffect, useState } from "react";

/**
 * ThoughtsBlock — chain-of-thought агента, анимированный построчно.
 * Когда steps приходят со статусом "active" — пульсируют. "done" — фиксируются с ✓.
 *
 * Если steps не переданы — показываем дефолтную последовательность для @swap.
 */

export interface Thought {
  label: string;
  status?: string;        // короткий результат (например "STON.fi v2")
  state: "pending" | "active" | "done";
}

const DEFAULT_STEPS: Thought[] = [
  { label: "Парсинг намерения",         status: "ок",   state: "done" },
  { label: "Поиск маршрута · агрегатор", status: "STON.fi v2", state: "done" },
  { label: "Аудит контракта",            status: "verified", state: "done" },
  { label: "Симуляция транзакции",       status: "ok", state: "done" },
  { label: "Сборка транзакции",          status: "готов",     state: "active" },
];

interface Props {
  steps?: Thought[];
  /** Анимировать поэтапное появление при первом рендере */
  animate?: boolean;
}

export function ThoughtsBlock({ steps = DEFAULT_STEPS, animate = true }: Props) {
  const [visible, setVisible] = useState(animate ? 0 : steps.length);

  useEffect(() => {
    if (!animate) return;
    setVisible(0);
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setVisible(i);
      if (i >= steps.length) clearInterval(id);
    }, 380);
    return () => clearInterval(id);
  }, [animate, steps.length]);

  const done = steps.filter((s) => s.state === "done").length;

  return (
    <div className="thoughts" aria-live="polite">
      <div className="th-head">
        <span className="th-label">Цепочка мыслей</span>
        <span className="th-prog">{done} / {steps.length}</span>
      </div>
      {steps.map((s, i) => (
        <div
          key={i}
          className={`thought-step ${s.state} ${i < visible ? "appear" : ""}`}
        >
          <span className="t-dot" />
          <span className="t-label">{s.label}</span>
          {s.status && (
            <span className={`t-status ${s.state === "done" ? "ok" : ""}`}>
              {s.status}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
