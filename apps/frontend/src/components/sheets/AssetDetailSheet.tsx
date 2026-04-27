"use client";

import { BottomSheet, ActionTile } from "@/components/BottomSheet";
import { BigChart } from "@/components/Sparkline";
import { Icon } from "@/components/Icons";
import { useStore, formatUsd, formatPct, type Asset } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const RANGES = ["1H", "1D", "7D", "1M", "All"];

export function AssetDetailSheet({ asset, open }: { asset: Asset | null; open: boolean }) {
  const { dispatch } = useStore();
  if (!asset) return null;

  const close = () => dispatch({ type: "close-sheet" });

  const trend = asset.change24h > 0 ? "up" : asset.change24h < 0 ? "down" : "flat";
  const lastPrice = asset.sparkline[asset.sparkline.length - 1];
  const firstPrice = asset.sparkline[0];
  const totalChange = ((lastPrice - firstPrice) / firstPrice) * 100;

  const handleAction = (action: "send" | "swap" | "stake" | "buy" | "alert" | "audit") => {
    haptic("light");
    close();
    // TODO: интеграция с чатом — отправить prompt в ChatScreen
    console.log(`Action ${action} for ${asset.symbol}`);
  };

  return (
    <BottomSheet open={open} onClose={close}>
      <div className="asset-hero">
        <div className="asset-hero-top">
          <span className="tk">{asset.symbol.slice(0, 3)}</span>
          <div>
            <b>{asset.name}</b>
            <span>{asset.symbol}</span>
          </div>
        </div>

        <div className="asset-hero-price">
          <b>${lastPrice.toLocaleString("en-US", { minimumFractionDigits: lastPrice < 1 ? 4 : 2, maximumFractionDigits: lastPrice < 1 ? 4 : 2 })}</b>
        </div>
        <div className={`asset-hero-pct ${trend}`}>
          <Icon name={trend === "up" ? "arrow-up" : trend === "down" ? "arrow-down" : "arrow-right"} size={11} />
          {formatPct(totalChange, { sign: true })} · 14d
        </div>

        <BigChart data={asset.sparkline} trend={trend} />

        <div style={{ display: "flex", gap: 4, padding: "0 0 8px" }}>
          {RANGES.map((r, i) => (
            <button
              key={r}
              className={`range-chip ${i === 2 ? "on" : ""}`}
              onClick={() => haptic("selection")}
            >{r}</button>
          ))}
        </div>
      </div>

      <div className="action-grid">
        <ActionTile icon="arrow-up"   label="Send"  onClick={() => handleAction("send")} />
        <ActionTile icon="repeat"     label="Swap"  onClick={() => handleAction("swap")} />
        {asset.symbol === "TON" ? (
          <ActionTile icon="coins" label="Stake" onClick={() => handleAction("stake")} />
        ) : (
          <ActionTile icon="bell" label="Alert" onClick={() => handleAction("alert")} />
        )}
      </div>

      <div className="detail-list">
        <div className="detail-row">
          <span>Баланс</span>
          <b>{asset.balance} {asset.symbol}</b>
        </div>
        <div className="detail-row">
          <span>Стоимость</span>
          <b>{formatUsd(asset.valueUsd)}</b>
        </div>
        <div className="detail-row">
          <span>Изменение 24ч</span>
          <b style={{ color: trend === "up" ? "#6FE2A8" : trend === "down" ? "var(--text-3)" : "var(--text-2)" }}>
            {formatPct(asset.change24h, { sign: true })}
          </b>
        </div>
        <div className="detail-row">
          <span>Доля портфеля</span>
          <b>—</b>
        </div>
      </div>

      <button
        className="qchip"
        style={{ width: "100%", padding: "10px 0", borderRadius: 12, fontSize: 12 }}
        onClick={() => handleAction("audit")}
      >
        <Icon name="shield" size={12} /> Проверить контракт через @audit
      </button>
    </BottomSheet>
  );
}
