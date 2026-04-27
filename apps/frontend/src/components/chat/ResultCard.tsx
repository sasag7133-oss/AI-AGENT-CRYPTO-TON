"use client";

import { useState } from "react";
import { SlideToConfirm } from "./SlideToConfirm";
import { Icon } from "@/components/Icons";
import { haptic } from "@/lib/telegram";

/**
 * ResultCard — универсальная карточка-результат для всех команд.
 * Тип определяется по полю `kind` в результате tool-call.
 */

type SwapResult = {
  kind: "swap";
  fromToken: string; toToken: string;
  amountIn: string; amountOut: string;
  rate: string; usdValue: string;
  slippage: string; priceImpact: string;
  route: string; fee: string;
  riskLevel: "low" | "medium" | "high";
  expiresIn: number;
};

type SendResult = {
  kind: "send";
  to: string; amount: string; token: string;
  comment: string; fee: string; total: string;
  usdValue: string; riskLevel: "low" | "medium" | "high";
};

type StakeResult = {
  kind: "stake";
  amount: string; pool: string;
  apr: string; monthlyReward: string; yearlyReward: string;
  lockup: string; riskLevel: "low";
};

type AlertResult = {
  kind: "alert";
  token: string; direction: "below" | "above";
  price: string; currentPrice: string;
  distance: string; channel: string;
};

type DcaResult = {
  kind: "dca";
  token: string; amountUsd: string; frequency: string;
  durationDays: number; totalBudget: string;
  expectedTokens: string; slippage: string; route: string;
};

type AuditResult = {
  kind: "audit";
  address: string; verdict: "SAFE" | "WARNING" | "DANGER";
  score: number; name: string; age: string;
  transactions: number; uniqueUsers: number;
  flags: { severity: "ok" | "warn" | "critical"; text: string }[];
  recommendation: string;
};

type AnyResult = SwapResult | SendResult | StakeResult | AlertResult | DcaResult | AuditResult;

interface Props {
  result: AnyResult;
  onConfirm?: (result: AnyResult) => void;
  onCancel?: () => void;
}

const RISK_LABEL: Record<string, string> = {
  low: "риск низкий",
  medium: "риск средний",
  high: "риск высокий",
};

export function ResultCard({ result, onConfirm, onCancel }: Props) {
  const [done, setDone] = useState(false);

  const handleConfirm = () => {
    setDone(true);
    onConfirm?.(result);
  };
  const handleCancel = () => {
    haptic("warning");
    onCancel?.();
  };

  if (done) {
    return (
      <div className="result-card">
        <div style={{ textAlign: "center", padding: "8px 0", color: "var(--ok)", fontSize: 13 }}>
          ✓ Транзакция подписана и отправлена
        </div>
      </div>
    );
  }

  switch (result.kind) {
    case "swap":
      return <SwapCard r={result} onConfirm={handleConfirm} onCancel={handleCancel} />;
    case "send":
      return <SendCard r={result} onConfirm={handleConfirm} onCancel={handleCancel} />;
    case "stake":
      return <StakeCard r={result} onConfirm={handleConfirm} onCancel={handleCancel} />;
    case "alert":
      return <AlertCard r={result} onConfirm={handleConfirm} onCancel={handleCancel} />;
    case "dca":
      return <DcaCard r={result} onConfirm={handleConfirm} onCancel={handleCancel} />;
    case "audit":
      return <AuditCard r={result} />;
  }
}

// ── Sub-cards ────────────────────────────────────────────────────────────

function SwapCard({ r, onConfirm, onCancel }: { r: SwapResult; onConfirm: () => void; onCancel: () => void }) {
  return (
    <>
      <div className="result-card">
        <div className="rc-head">
          <span className="rc-cmd">@swap</span>
          <span className="rc-meta">{r.route} · {RISK_LABEL[r.riskLevel]}</span>
        </div>
        <div className="swap-pair">
          <div className="swap-side from">
            <div className="swap-amt"><b>{r.amountIn}</b><span className="swap-unit">{r.fromToken}</span></div>
            <div className="swap-sub">≈ ${r.usdValue}</div>
          </div>
          <span className="swap-arrow">→</span>
          <div className="swap-side to">
            <div className="swap-amt"><b>{r.amountOut}</b><span className="swap-unit">{r.toToken}</span></div>
            <div className="swap-sub">@ {r.rate} {r.fromToken}</div>
          </div>
        </div>
        <div className="swap-meta">
          <div><span>SLIPPAGE</span><b>{r.slippage}</b></div>
          <div><span>IMPACT</span><b>{r.priceImpact}</b></div>
          <div><span>FEE</span><b>{r.fee}</b></div>
        </div>
        <SlideToConfirm onConfirm={onConfirm} />
      </div>
      <div className="rc-actions">
        <button className="qchip">Меньше</button>
        <button className="qchip">Сменить DEX</button>
        <button className="qchip">Объяснить риск</button>
        <button className="qchip danger" onClick={onCancel}>Отменить</button>
      </div>
    </>
  );
}

function SendCard({ r, onConfirm, onCancel }: { r: SendResult; onConfirm: () => void; onCancel: () => void }) {
  const short = r.to.length > 16 ? `${r.to.slice(0, 6)}…${r.to.slice(-4)}` : r.to;
  return (
    <>
      <div className="result-card">
        <div className="rc-head">
          <span className="rc-cmd">@send</span>
          <span className="rc-meta">{RISK_LABEL[r.riskLevel]}</span>
        </div>
        <div className="swap-pair">
          <div className="swap-side from">
            <div className="swap-amt"><b>{r.amount}</b><span className="swap-unit">{r.token}</span></div>
            <div className="swap-sub">≈ ${r.usdValue}</div>
          </div>
          <span className="swap-arrow">→</span>
          <div className="swap-side to">
            <div className="swap-amt" style={{ fontSize: 14 }}><b style={{ fontFamily: "var(--mono)" }}>{short}</b></div>
            {r.comment && <div className="swap-sub">«{r.comment}»</div>}
          </div>
        </div>
        <div className="swap-meta">
          <div><span>FEE</span><b>{r.fee}</b></div>
          <div><span>TOTAL</span><b>{r.total} {r.token}</b></div>
          <div><span>NETWORK</span><b>TON</b></div>
        </div>
        <SlideToConfirm onConfirm={onConfirm} />
      </div>
      <div className="rc-actions">
        <button className="qchip">Изменить сумму</button>
        <button className="qchip">Добавить комментарий</button>
        <button className="qchip danger" onClick={onCancel}>Отменить</button>
      </div>
    </>
  );
}

function StakeCard({ r, onConfirm, onCancel }: { r: StakeResult; onConfirm: () => void; onCancel: () => void }) {
  return (
    <>
      <div className="result-card">
        <div className="rc-head">
          <span className="rc-cmd">@stake</span>
          <span className="rc-meta">{r.pool} · APR {r.apr}</span>
        </div>
        <div className="swap-pair">
          <div className="swap-side from">
            <div className="swap-amt"><b>{r.amount}</b><span className="swap-unit">TON</span></div>
            <div className="swap-sub">→ стейкинг</div>
          </div>
          <span className="swap-arrow">→</span>
          <div className="swap-side to">
            <div className="swap-amt"><b>{r.apr}</b><span className="swap-unit">APR</span></div>
            <div className="swap-sub">{r.monthlyReward}</div>
          </div>
        </div>
        <div className="swap-meta">
          <div><span>ПУЛ</span><b>{r.pool.split(" ")[0]}</b></div>
          <div><span>МЕС</span><b>{r.monthlyReward.replace("/ мес", "")}</b></div>
          <div><span>LOCKUP</span><b>—</b></div>
        </div>
        <SlideToConfirm onConfirm={onConfirm} label="застейкать свайпом" />
      </div>
      <div className="rc-actions">
        <button className="qchip">Сменить пул</button>
        <button className="qchip">Объяснить риск</button>
        <button className="qchip danger" onClick={onCancel}>Отменить</button>
      </div>
    </>
  );
}

function AlertCard({ r, onConfirm, onCancel }: { r: AlertResult; onConfirm: () => void; onCancel: () => void }) {
  return (
    <>
      <div className="result-card">
        <div className="rc-head">
          <span className="rc-cmd">@alert</span>
          <span className="rc-meta">push в чат</span>
        </div>
        <div className="swap-pair">
          <div className="swap-side from">
            <div className="swap-amt" style={{ fontSize: 22 }}><b>{r.token}</b></div>
            <div className="swap-sub">сейчас ${r.currentPrice}</div>
          </div>
          <span className="swap-arrow">{r.direction === "below" ? "↓" : "↑"}</span>
          <div className="swap-side to">
            <div className="swap-amt" style={{ fontSize: 22 }}><b>${r.price}</b></div>
            <div className="swap-sub">в {r.distance} от цели</div>
          </div>
        </div>
        <div className="swap-meta">
          <div><span>УСЛОВИЕ</span><b>{r.direction === "below" ? "ниже" : "выше"}</b></div>
          <div><span>КАНАЛ</span><b>Telegram</b></div>
          <div><span>СТАТУС</span><b>активен</b></div>
        </div>
        <button
          className="btn-primary"
          style={{ width: "100%" }}
          onClick={onConfirm}
        >
          ✓ ВКЛЮЧИТЬ АЛЕРТ
        </button>
      </div>
      <div className="rc-actions">
        <button className="qchip">Изменить цену</button>
        <button className="qchip danger" onClick={onCancel}>Отменить</button>
      </div>
    </>
  );
}

function DcaCard({ r, onConfirm, onCancel }: { r: DcaResult; onConfirm: () => void; onCancel: () => void }) {
  return (
    <>
      <div className="result-card">
        <div className="rc-head">
          <span className="rc-cmd">@dca</span>
          <span className="rc-meta">{r.frequency.toLowerCase()}</span>
        </div>
        <div className="swap-pair">
          <div className="swap-side from">
            <div className="swap-amt"><b>{r.amountUsd}</b><span className="swap-unit">/ день</span></div>
            <div className="swap-sub">{r.durationDays} дней</div>
          </div>
          <span className="swap-arrow">→</span>
          <div className="swap-side to">
            <div className="swap-amt"><b>{r.expectedTokens}</b><span className="swap-unit">{r.token}</span></div>
            <div className="swap-sub">≈ {r.totalBudget} budget</div>
          </div>
        </div>
        <div className="swap-meta">
          <div><span>РОУТ</span><b>{r.route.split(" ")[0]}</b></div>
          <div><span>SLIPPAGE</span><b>{r.slippage}</b></div>
          <div><span>ОСТАНОВКА</span><b>в любой момент</b></div>
        </div>
        <SlideToConfirm onConfirm={onConfirm} label="запустить DCA свайпом" />
      </div>
      <div className="rc-actions">
        <button className="qchip">Изменить сумму</button>
        <button className="qchip">Сменить токен</button>
        <button className="qchip danger" onClick={onCancel}>Отменить</button>
      </div>
    </>
  );
}

function AuditCard({ r }: { r: AuditResult }) {
  const verdictColor: Record<string, string> = {
    SAFE: "var(--ok)",
    WARNING: "var(--warn)",
    DANGER: "var(--danger)",
  };
  const v = verdictColor[r.verdict] ?? "var(--text-2)";

  return (
    <div className="result-card">
      <div className="rc-head">
        <span className="rc-cmd">@audit</span>
        <span className="rc-meta" style={{ color: v }}>{r.verdict}</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
        <div style={{ position: "relative", width: 64, height: 64, flexShrink: 0 }}>
          <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%" }}>
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none" stroke={v} strokeWidth="3"
              strokeDasharray={`${r.score}, 100`} strokeLinecap="round"
            />
          </svg>
          <div style={{
            position: "absolute", inset: 0, display: "grid", placeItems: "center",
            color: v, fontWeight: 500, fontSize: 18, fontVariantNumeric: "tabular-nums",
          }}>{r.score}</div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-1)" }}>{r.name}</div>
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{r.recommendation}</div>
        </div>
      </div>

      <div className="swap-meta">
        <div><span>ВОЗРАСТ</span><b>{r.age}</b></div>
        <div><span>TX</span><b>{r.transactions.toLocaleString("ru-RU")}</b></div>
        <div><span>USERS</span><b>{r.uniqueUsers.toLocaleString("ru-RU")}</b></div>
      </div>

      <div className="rc-actions" style={{ marginTop: 8 }}>
        {r.flags.map((f, i) => (
          <span
            key={i}
            className="qchip"
            style={{
              color:
                f.severity === "critical" ? "var(--danger)" :
                f.severity === "warn" ? "var(--warn)" :
                "var(--ok)",
              borderColor:
                f.severity === "critical" ? "rgba(255,136,149,0.22)" :
                f.severity === "warn" ? "rgba(224,181,102,0.22)" :
                "rgba(111,226,168,0.22)",
              cursor: "default",
            }}
          >
            {f.severity === "critical" ? <Icon name="warn" size={11} /> :
             f.severity === "warn" ? <Icon name="warn" size={11} /> :
             <Icon name="check" size={11} />}{" "}
            {f.text}
          </span>
        ))}
      </div>
    </div>
  );
}
