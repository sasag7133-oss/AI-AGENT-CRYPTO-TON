"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Composer } from "@/components/chat/Composer";
import { ResultCard } from "@/components/chat/ResultCard";
import { ThoughtsBlock } from "@/components/chat/ThoughtsBlock";
import { ReceiptLine } from "@/components/chat/ReceiptLine";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const WELCOME = `Привет. Я **Zenith** — твой AI-агент в TON.

Опиши намерение или начни с @команды:
• «купи TON на $50»
• «@swap 50 USDT в TON»
• «@audit EQBfBWT…»`;

const PROACTIVE_TIPS = [
  "**Agent insight.** TON пробил MA50 на 24h vol +12%. Ускорить DCA до $25/день? Напиши @dca TON 25 daily.",
  "**Wallet Health.** У тебя 2 активных approval контрактам. Команда @audit revoke поможет вернуть контроль.",
];

interface ResultPayload {
  kind: string;
  fromToken?: string; toToken?: string;
  amountIn?: string; amountOut?: string;
  to?: string; amount?: string; token?: string;
  fee?: string; total?: string;
  slippage?: string; route?: string;
}

function buildSheetData(r: ResultPayload): { title: string; rows: { label: string; value: string }[] } | null {
  switch (r.kind) {
    case "swap":
      return {
        title: "Подтверди swap",
        rows: [
          { label: "Маршрут",   value: `${r.route ?? "STON.fi"} · verified` },
          { label: "Метод",     value: "swap_jetton_to_jetton" },
          { label: "Симуляция", value: `+${r.amountOut} ${r.toToken} · −${r.amountIn} ${r.fromToken}` },
          { label: "Slippage",  value: r.slippage ?? "0.5%" },
          { label: "Комиссия",  value: r.fee ?? "0.08 TON" },
        ],
      };
    case "send": {
      const short = (r.to ?? "").length > 16 ? `${(r.to ?? "").slice(0, 6)}…${(r.to ?? "").slice(-4)}` : r.to ?? "";
      return {
        title: "Подтверди перевод",
        rows: [
          { label: "Получатель", value: short },
          { label: "Метод",      value: r.token === "TON" ? "transfer" : "jetton_transfer" },
          { label: "Сумма",      value: `${r.amount} ${r.token}` },
          { label: "Комиссия",   value: r.fee ?? "0.005 TON" },
          { label: "Итого",      value: `${r.total} ${r.token}` },
        ],
      };
    }
    case "stake":
      return {
        title: "Подтверди стейкинг",
        rows: [
          { label: "Пул",     value: "Tonstakers · stTON" },
          { label: "Метод",   value: "stake_ton" },
          { label: "Сумма",   value: `${r.amount} TON` },
          { label: "APR",     value: "14%" },
        ],
      };
    default:
      return null;
  }
}

export function ChatScreen({ active }: { active: boolean }) {
  const { dispatch } = useStore();
  const [input, setInput] = useState("");
  const [tipShown, setTipShown] = useState(false);
  const [proactiveTips, setProactiveTips] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  // Автопрокрутка
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status, proactiveTips]);

  // Проактивная подсказка через 12 секунд после открытия (если ничего не написано)
  useEffect(() => {
    if (!active || tipShown || messages.length > 0) return;
    const id = setTimeout(() => {
      setProactiveTips([PROACTIVE_TIPS[0]]);
      setTipShown(true);
      haptic("light");
    }, 12_000);
    return () => clearTimeout(id);
  }, [active, tipShown, messages.length]);

  const handleSubmit = (text: string) => {
    if (status !== "ready" && status !== "error") return;
    haptic("light");
    sendMessage({ text });
    setInput("");
  };

  // Markdown-safe inline render: только **bold**, без HTML inject
  const renderText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith("**") && p.endsWith("**")
        ? <strong key={i}>{p.slice(2, -2)}</strong>
        : <span key={i}>{p}</span>
    );
  };

  const renderTextLines = (text: string) => (
    <>
      {text.split("\n").map((line, i) => (
        <div key={i}>
          {line.startsWith("• ") || line.startsWith("- ")
            ? <span style={{ paddingLeft: 8 }}>{renderText(line)}</span>
            : line === "" ? <br /> : renderText(line)}
        </div>
      ))}
    </>
  );

  const handleConfirmResult = (result: unknown) => {
    haptic("success");
    const r = result as ResultPayload;
    const data = buildSheetData(r);
    if (data) {
      dispatch({ type: "open-sheet", sheet: { type: "sign-tx", data } });
    } else {
      // Простые подтверждения (alert, dca, audit) — toast сразу
      dispatch({ type: "show-toast", toast: { title: "Готово", detail: `${r.kind} активирован` } });
      dispatch({
        type: "log-activity",
        entry: {
          variant: "info",
          icon: "check",
          title: r.kind === "alert" ? `Alert активирован` : r.kind === "dca" ? `DCA запущен` : `${r.kind} обновлён`,
          desc: "Через chat",
        },
      });
    }
  };

  return (
    <section className={`screen ${active ? "screen-active" : ""}`} data-screen="chat">
      <div className="chat-wrap">
        <div className="chat" id="chatLog">
          <div className="day-sep"><span>Сегодня</span></div>

          {messages.length === 0 && (
            <>
              <ReceiptLine cmd="alert" text="NOT < $0.045 → push" status="pending" time="14:02" />
              <ReceiptLine cmd="send" text="0.5 TON → @anna" status="ok" time="14:18" />
              <div className="msg-agent">{renderTextLines(WELCOME)}</div>
            </>
          )}

          {messages.map((message) => {
            const isUser = message.role === "user";

            if (isUser) {
              const text = message.parts
                .filter((p) => p.type === "text")
                .map((p) => (p as { text: string }).text)
                .join("");
              const cmdMatch = text.match(/^@(\w+)\s+(.*)/);
              return (
                <div key={message.id} className="msg-user">
                  {cmdMatch ? (
                    <>
                      <span className="cmd-tag">@{cmdMatch[1]}</span>
                      {cmdMatch[2]}
                    </>
                  ) : text}
                </div>
              );
            }

            return (
              <div key={message.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {message.parts.map((part, idx) => {
                  if (part.type === "text") {
                    const txt = (part as { text: string }).text;
                    if (!txt.trim()) return null;
                    return (
                      <div key={idx} className="msg-agent">
                        {renderTextLines(txt)}
                      </div>
                    );
                  }

                  if (part.type.startsWith("tool-")) {
                    const toolPart = part as {
                      type: string;
                      state: "input-streaming" | "input-available" | "output-available" | "output-error";
                      output?: unknown;
                      errorText?: string;
                    };

                    if (toolPart.state === "input-streaming" || toolPart.state === "input-available") {
                      return <ThoughtsBlock key={idx} animate />;
                    }

                    if (toolPart.state === "output-available" && toolPart.output) {
                      return (
                        <ResultCard
                          key={idx}
                          result={toolPart.output as never}
                          onConfirm={() => handleConfirmResult(toolPart.output)}
                          onCancel={() => haptic("warning")}
                        />
                      );
                    }

                    if (toolPart.state === "output-error") {
                      return (
                        <div
                          key={idx}
                          className="msg-agent"
                          style={{ borderColor: "rgba(255,136,149,0.3)" }}
                        >
                          ⚠️ Не удалось выполнить инструмент: {toolPart.errorText ?? "неизвестная ошибка"}
                        </div>
                      );
                    }
                  }

                  return null;
                })}
              </div>
            );
          })}

          {/* Проактивные тосты от агента (рендерятся как обычные msg-agent) */}
          {proactiveTips.map((tip, i) => (
            <div key={`tip-${i}`} className="msg-agent" style={{ borderColor: "rgba(124,138,255,0.20)" }}>
              {renderTextLines(tip)}
            </div>
          ))}

          {status === "submitted" && (
            <div style={{
              display: "flex", gap: 6, alignItems: "center",
              padding: "8px 14px", color: "var(--text-3)", fontSize: 12,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--indigo-2)", animation: "pulse 1s infinite" }} />
              думаю…
            </div>
          )}

          {error && (
            <div className="msg-agent" style={{ borderColor: "rgba(255,136,149,0.3)" }}>
              ⚠️ Ошибка соединения. Проверьте OPENAI_API_KEY и попробуйте снова.
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <Composer
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          disabled={status === "submitted" || status === "streaming"}
        />
      </div>
    </section>
  );
}
