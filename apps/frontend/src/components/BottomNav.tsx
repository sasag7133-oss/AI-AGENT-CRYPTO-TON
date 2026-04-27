"use client";

import { Icon, type IconName } from "./Icons";
import { haptic } from "@/lib/telegram";

export type ScreenName = "chat" | "portfolio" | "automations" | "activity" | "settings";

const NAV: { id: ScreenName; icon: IconName; label: string }[] = [
  { id: "chat",        icon: "chat",    label: "Chat" },
  { id: "portfolio",   icon: "pulse",   label: "Portfolio" },
  { id: "automations", icon: "sliders", label: "Automations" },
  { id: "activity",    icon: "stack",   label: "Activity" },
  { id: "settings",    icon: "cog",     label: "Settings" },
];

export const NAV_ORDER = NAV.map((n) => n.id);

interface BottomNavProps {
  active: ScreenName;
  onChange: (s: ScreenName) => void;
}

export function BottomNav({ active, onChange }: BottomNavProps) {
  const pos = NAV_ORDER.indexOf(active);

  return (
    <nav className="bottom-nav" data-pos={pos}>
      {NAV.map((n) => (
        <button
          key={n.id}
          className={`nav-btn ${active === n.id ? "nav-on" : ""}`}
          onClick={() => {
            if (active !== n.id) {
              haptic("selection");
              onChange(n.id);
            }
          }}
          title={n.label}
          aria-label={n.label}
          aria-current={active === n.id ? "page" : undefined}
        >
          <Icon name={n.icon} size={20} />
        </button>
      ))}
    </nav>
  );
}
