"use client";

interface Props {
  cmd: string;
  text: string;
  status: "ok" | "pending" | "fail";
  time: string;
}

const STATUS_LABEL = {
  ok: "подтверждено",
  pending: "мониторю",
  fail: "ошибка",
};

/**
 * ReceiptLine — компактная строка прошлого действия в чате.
 * Используется для истории команд: @send, @alert и т.д.
 */
export function ReceiptLine({ cmd, text, status, time }: Props) {
  return (
    <div className="receipt-line" data-cmd={cmd}>
      <span className="r-cmd">@{cmd}</span>
      <span className="r-text">{text}</span>
      <span className={`r-status ${status}`}>{STATUS_LABEL[status]}</span>
      <span className="r-time">{time}</span>
    </div>
  );
}
