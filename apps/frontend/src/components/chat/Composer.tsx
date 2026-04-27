"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icons";

const COMMANDS = [
  "swap", "send", "stake", "alert", "dca",
  "sniper", "analyze", "audit", "research", "limit", "bridge",
];

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  disabled?: boolean;
}

/**
 * Composer + command picker (горизонтальная лента @команд).
 */
export function Composer({ value, onChange, onSubmit, disabled }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Авторесайз
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 100) + "px";
  }, [value]);

  const send = () => {
    const v = value.trim();
    if (!v || disabled) return;
    onSubmit(v);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const insertCmd = (cmd: string) => {
    const tag = `@${cmd} `;
    const cleaned = value.replace(/^@\w+\s*/, "");
    onChange(tag + cleaned);
    ref.current?.focus();
  };

  const togglePlus = () => {
    if (!value.startsWith("@")) {
      onChange("@" + value);
    }
    ref.current?.focus();
  };

  const isEmpty = !value.trim();
  const activeCmd = value.match(/^@(\w+)/)?.[1];

  return (
    <>
      {/* Command picker */}
      <div className="cmds">
        {COMMANDS.map((c) => (
          <button
            key={c}
            type="button"
            className={`cmd ${activeCmd === c ? "active" : ""}`}
            onClick={() => insertCmd(c)}
            tabIndex={-1}
          >
            @{c}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="composer-wrap">
        <div className="composer">
          <button
            type="button"
            className="composer-plus"
            onClick={togglePlus}
            title="Команды"
            aria-label="Команды"
          >
            <Icon name="plus" size={14} />
          </button>
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKey}
            placeholder="Опиши действие · или начни с @"
            rows={1}
            disabled={disabled}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button
            type="button"
            className={`send-btn ${isEmpty ? "empty" : ""}`}
            onClick={send}
            disabled={isEmpty || disabled}
            aria-label="Отправить"
          >
            <Icon name="arrow-up" size={14} />
          </button>
        </div>
      </div>
    </>
  );
}
