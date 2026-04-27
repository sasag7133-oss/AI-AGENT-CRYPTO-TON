"use client";

import { useState } from "react";
import { Icon } from "@/components/Icons";
import { Orb } from "@/components/Orb";
import { Sparkline } from "@/components/Sparkline";
import { useStore, formatUsd, formatPct } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const RANGES = ["1H", "1D", "7D", "1M", "All"];

export function PortfolioScreen({ active }: { active: boolean }) {
  const { state, dispatch } = useStore();
  const [range, setRange] = useState("7D");

  const openAsset = (asset: typeof state.portfolio.assets[number]) => {
    haptic("light");
    dispatch({ type: "open-sheet", sheet: { type: "asset-detail", asset } });
  };

  const totalValueAssets = state.portfolio.assets.reduce((acc, a) => acc + a.valueUsd, 0);

  return (
    <section className={`screen ${active ? "screen-active" : ""}`} data-screen="portfolio">
      <div className="scroll">
        {/* Hero balance */}
        <div className="iridescent hero-bal">
          <div className="lit-glow" />
          <div className="hero-top">
            <div className="bal-label">Total balance</div>
            <div className={`bal-pnl ${state.portfolio.change7dPct < 0 ? "down" : ""}`}>
              <Icon name={state.portfolio.change7dPct >= 0 ? "arrow-up" : "arrow-down"} size={10} />
              {formatPct(state.portfolio.change7dPct, { sign: true })}
            </div>
          </div>
          <div className="bal-value">{formatUsd(state.portfolio.totalUsd)}</div>
          <div className="bal-sub">
            {formatUsd(state.portfolio.change7dUsd, { sign: true })} за 7 дней
          </div>

          <svg className="wave" viewBox="0 0 320 90" preserveAspectRatio="none">
            <defs>
              <linearGradient id="waveFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity=".22" />
                <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              className="wave-fill"
              d="M0 60 C 30 56 50 48 80 50 C 110 52 130 38 160 36 C 190 34 210 44 240 30 C 270 18 290 22 320 16 L 320 90 L 0 90 Z"
              fill="url(#waveFill)"
            />
            <path
              className="wave-line"
              d="M0 60 C 30 56 50 48 80 50 C 110 52 130 38 160 36 C 190 34 210 44 240 30 C 270 18 290 22 320 16"
              stroke="#FFFFFF" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".95"
            />
            <circle cx="320" cy="16" r="3" fill="#FFFFFF" />
            <circle cx="320" cy="16" r="6" fill="none" stroke="#FFFFFF" strokeOpacity=".35" />
          </svg>

          <div className="range-chips">
            {RANGES.map((r) => (
              <button
                key={r}
                className={`range-chip ${r === range ? "on" : ""}`}
                onClick={() => { haptic("selection"); setRange(r); }}
              >{r}</button>
            ))}
          </div>
        </div>

        {/* Agent insight */}
        <button
          className="agent-insight"
          style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
          onClick={() => haptic("light")}
        >
          <Orb size="sm" />
          <div>
            <b>Agent insight</b>
            <span>TON пробил MA50, vol +12% — ускорить DCA до $25/день? <u>Подтвердить →</u></span>
          </div>
        </button>

        {/* Wallet Health */}
        <button
          className="glass health"
          style={{ width: "100%", textAlign: "left", cursor: "pointer", padding: "12px 14px", marginBottom: 8 }}
          onClick={() => haptic("light")}
        >
          <span className="health-ic"><Icon name="shield" size={16} /></span>
          <div className="health-body">
            <b>Wallet Health</b>
            <span>2 approvals · потенциальный риск $1,240</span>
          </div>
          <span className="health-cta" style={{ pointerEvents: "none" }}>Revoke</span>
        </button>

        {/* Активы */}
        <div className="glass section">
          <div className="section-head">
            <b>Активы</b>
            <span className="muted small">{state.portfolio.assets.length} · {formatUsd(totalValueAssets)}</span>
          </div>
          {state.portfolio.assets.map((asset) => {
            const trend: "up" | "down" | "flat" = asset.change24h > 0 ? "up" : asset.change24h < 0 ? "down" : "flat";
            return (
              <button
                key={asset.symbol}
                className="row tappable"
                style={{ width: "100%", appearance: "none", border: "none", background: "transparent", textAlign: "left", borderTop: "0.5px solid rgba(255,255,255,0.04)" }}
                onClick={() => openAsset(asset)}
              >
                <span className="tk">{asset.symbol.slice(0, 3)}</span>
                <div className="row-main">
                  <b>{asset.name}</b>
                  <span>{asset.balance}</span>
                </div>
                <Sparkline data={asset.sparkline} trend={trend} />
                <div className="row-side">
                  <b>{formatUsd(asset.valueUsd)}</b>
                  <span className={trend === "up" ? "pnl-up" : trend === "down" ? "pnl-down" : "muted"}>
                    {trend === "flat" ? "—" : formatPct(asset.change24h, { sign: true })}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* NFTs */}
        <div className="glass section">
          <div className="section-head">
            <b>NFTs</b>
            <span className="muted small">4 · GetGems</span>
          </div>
          <div className="nft-grid">
            <button className="nft" onClick={() => haptic("light")}><span className="nft-num">#7148</span></button>
            <button className="nft" onClick={() => haptic("light")}><span className="nft-num">#0231</span></button>
            <button className="nft" onClick={() => haptic("light")}><span className="nft-num">#1290</span></button>
            <button className="nft" onClick={() => haptic("light")}><span className="nft-num">+1</span></button>
          </div>
        </div>

        {/* Стейкинг */}
        <div className="glass section">
          <div className="section-head">
            <b>Стейкинг</b>
            <span className="muted small">2 пула · 23% APR ср.</span>
          </div>
          <button
            className="row tappable"
            style={{ width: "100%", appearance: "none", border: "none", background: "transparent", textAlign: "left" }}
            onClick={() => haptic("light")}
          >
            <span className="tk">stk</span>
            <div className="row-main"><b>Tonstakers</b><span>stTON · 14% APR</span></div>
            <span />
            <div className="row-side"><b>$840.00</b><span className="pnl-up">+$8.40 / мес</span></div>
          </button>
          <button
            className="row tappable"
            style={{ width: "100%", appearance: "none", border: "none", background: "transparent", textAlign: "left", borderTop: "0.5px solid rgba(255,255,255,0.04)" }}
            onClick={() => haptic("light")}
          >
            <span className="tk">stk</span>
            <div className="row-main"><b>bemo</b><span>bmTON · 32% APR</span></div>
            <span />
            <div className="row-side"><b>$320.00</b><span className="pnl-up">+$8.53 / мес</span></div>
          </button>
        </div>
      </div>
    </section>
  );
}
