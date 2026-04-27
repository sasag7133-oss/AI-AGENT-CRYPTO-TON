"use client";

import { Orb } from "./Orb";
import type { ScreenName } from "./BottomNav";

const STATUS: Record<ScreenName, string> = {
  chat:        "Auto · ≤ $200/день · 4 active",
  portfolio:   "$4,218.47 · +4.51% · 7d",
  automations: "4 active · +$281 net",
  activity:    "6 tx · 0 ошибок · 7d",
  settings:    "Auto · лимит $200/день",
};

export function AppBar({ screen }: { screen: ScreenName }) {
  return (
    <header className="appbar">
      <Orb />
      <div className="appbar-meta">
        <div className="appbar-title">Zenith</div>
        <div className="appbar-sub">
          <span className="dot dot-green" />
          {STATUS[screen]}
        </div>
      </div>
    </header>
  );
}
