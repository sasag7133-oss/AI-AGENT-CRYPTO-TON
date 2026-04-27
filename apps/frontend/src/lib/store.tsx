"use client";

import { createContext, useContext, useReducer, type ReactNode, type Dispatch } from "react";
import type { IconName } from "@/components/Icons";

/**
 * App-wide store через React Context + useReducer.
 * Содержит: portfolio, automations, activity, settings, sheets, toasts.
 *
 * Никаких внешних зависимостей (Zustand, Redux) — самодостаточный модуль.
 */

// ── Types ───────────────────────────────────────────────────────────────

export interface Asset {
  symbol: string;
  name: string;
  balance: string;
  valueUsd: number;
  change24h: number; // % за 24h
  sparkline: number[]; // 14 точек для мини-графика
}

export interface Automation {
  id: string;
  type: "dca" | "sniper" | "copy" | "alert" | "limit";
  icon: IconName;
  title: string;
  desc: string;
  progress?: number;
  pnl?: { kind: "up" | "down" | "neutral"; text: string };
  enabled: boolean;
  createdAt: number;
}

export interface ActivityEntry {
  id: string;
  variant: "buy" | "sell" | "pause" | "info" | "alert";
  icon: IconName;
  title: string;
  desc: string;
  time: string;
  hash?: string;
  amount?: string;
  pnl?: string;
}

export interface Settings {
  mode: "observer" | "suggest" | "auto";
  limits: {
    daily: number;
    perTx: number;
    slippage: number; // %
    minLiq: number;   // в долларах
  };
  allowlist: string[];
}

export interface ToastState {
  open: boolean;
  title: string;
  detail?: string;
  hash?: string;
}

export type SheetKind =
  | { type: "asset-detail"; asset: Asset }
  | { type: "edit-automation"; automation: Automation }
  | { type: "create-automation" }
  | { type: "activity-detail"; entry: ActivityEntry }
  | { type: "edit-limit"; key: keyof Settings["limits"]; current: number }
  | { type: "add-token" }
  | { type: "sign-tx"; data: { title: string; rows: { label: string; value: string }[] } };

interface State {
  portfolio: {
    totalUsd: number;
    change7dUsd: number;
    change7dPct: number;
    assets: Asset[];
  };
  automations: Automation[];
  activity: ActivityEntry[];
  settings: Settings;
  sheet: SheetKind | null;
  toast: ToastState;
}

// ── Actions ─────────────────────────────────────────────────────────────

type Action =
  | { type: "open-sheet"; sheet: SheetKind }
  | { type: "close-sheet" }
  | { type: "show-toast"; toast: Omit<ToastState, "open"> }
  | { type: "hide-toast" }
  | { type: "set-mode"; mode: Settings["mode"] }
  | { type: "set-limit"; key: keyof Settings["limits"]; value: number }
  | { type: "add-token"; token: string }
  | { type: "remove-token"; token: string }
  | { type: "toggle-automation"; id: string }
  | { type: "delete-automation"; id: string }
  | { type: "create-automation"; automation: Omit<Automation, "id" | "createdAt"> }
  | { type: "log-activity"; entry: Omit<ActivityEntry, "id" | "time"> };

// ── Mock seed ───────────────────────────────────────────────────────────

const sparkUp = [3.21, 3.24, 3.18, 3.22, 3.30, 3.28, 3.32, 3.38, 3.35, 3.40, 3.42, 3.41, 3.45, 3.45];
const sparkFlat = [1.00, 1.00, 1.00, 1.001, 0.999, 1.00, 1.00, 1.001, 0.999, 1.00, 1.00, 1.00, 1.00, 1.00];
const sparkDown = [0.058, 0.056, 0.054, 0.055, 0.052, 0.051, 0.050, 0.052, 0.049, 0.048, 0.047, 0.049, 0.0495, 0.0492];

const INITIAL: State = {
  portfolio: {
    totalUsd: 4218.47,
    change7dUsd: 182.14,
    change7dPct: 4.51,
    assets: [
      { symbol: "TON",  name: "Toncoin",  balance: "612.40",   valueUsd: 2112.80, change24h: 6.1,  sparkline: sparkUp   },
      { symbol: "USDT", name: "Tether",   balance: "1,500.00", valueUsd: 1500.00, change24h: 0,    sparkline: sparkFlat },
      { symbol: "NOT",  name: "Notcoin",  balance: "12,300",   valueUsd: 605.67,  change24h: -2.4, sparkline: sparkDown },
    ],
  },
  automations: [
    { id: "a1", type: "dca",    icon: "repeat", title: "DCA · Покупка TON",        desc: "$20 / день · день 14 из 30",                  progress: 46, pnl: { kind: "up",   text: "vs spot · +$83.40 за 30 дней" }, enabled: true,  createdAt: Date.now() - 14 * 86400_000 },
    { id: "a2", type: "sniper", icon: "bolt",   title: "Sniper · новые пулы TON",  desc: "min liq $50k · max tax 5% · max $50/trade",                pnl: { kind: "up",   text: "+$210.80 · 7 свапов" },           enabled: true,  createdAt: Date.now() - 7  * 86400_000 },
    { id: "a3", type: "copy",   icon: "copy",   title: "Copy · 0xKITS…7f3",        desc: "max $200/trade · stop loss 8%",                            pnl: { kind: "down", text: "−$12.40 · агент предлагает паузу" }, enabled: false, createdAt: Date.now() - 3  * 86400_000 },
    { id: "a4", type: "alert",  icon: "bell",   title: "Alert · NOT < $0.045",     desc: "push в чат · сейчас $0.0492 · триггер близок",                                                                            enabled: true,  createdAt: Date.now() - 1  * 86400_000 },
  ],
  activity: [
    { id: "e1", variant: "buy",   icon: "arrow-right", title: "DCA · купил 5.86 TON",            desc: "$20 USDT → 5.86 TON @ $3.41 · STON.fi · slip 0.3%",              time: "09:00", hash: "FA28A3C914E2D811", amount: "+5.86 TON" },
    { id: "e2", variant: "pause", icon: "pause",       title: "DCA · пропустил покупку",         desc: "Спред 1.4% > лимит 1% · повторит через 1ч",                       time: "06:14" },
    { id: "e3", variant: "buy",   icon: "bolt",        title: "Sniper · SCALE/TON",              desc: "$40 → $52 · +$12 (+30%) · контракт verified, top10 = 14%",       time: "04:02", hash: "B71EE5C9D830F127", amount: "+$12.00", pnl: "+30%" },
    { id: "e4", variant: "alert", icon: "bell",        title: "Alert · NOT приближается к $0.045", desc: "Триггер 96.4% · push отправлен",                                  time: "02:11" },
    { id: "e5", variant: "pause", icon: "warn",        title: "Sniper · отказ MUSK/TON",         desc: "top10 = 47% (> лимит 25%) · контракт not verified",               time: "01:38" },
    { id: "e6", variant: "buy",   icon: "arrow-right", title: "DCA · купил 5.91 TON",            desc: "$20 USDT → 5.91 TON @ $3.38 · DeDust",                            time: "21:00", hash: "C92AB1D7E408FA53", amount: "+5.91 TON" },
  ],
  settings: {
    mode: "auto",
    limits: { daily: 200, perTx: 50, slippage: 1, minLiq: 50_000 },
    allowlist: ["TON", "USDT", "NOT", "stTON", "DOGS"],
  },
  sheet: null,
  toast: { open: false, title: "" },
};

// ── Reducer ─────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "open-sheet":
      return { ...state, sheet: action.sheet };
    case "close-sheet":
      return { ...state, sheet: null };
    case "show-toast":
      return { ...state, toast: { open: true, ...action.toast } };
    case "hide-toast":
      return { ...state, toast: { ...state.toast, open: false } };

    case "set-mode":
      return { ...state, settings: { ...state.settings, mode: action.mode } };

    case "set-limit":
      return {
        ...state,
        settings: { ...state.settings, limits: { ...state.settings.limits, [action.key]: action.value } },
      };

    case "add-token":
      if (state.settings.allowlist.includes(action.token)) return state;
      return {
        ...state,
        settings: { ...state.settings, allowlist: [...state.settings.allowlist, action.token] },
      };

    case "remove-token":
      return {
        ...state,
        settings: {
          ...state.settings,
          allowlist: state.settings.allowlist.filter((t) => t !== action.token),
        },
      };

    case "toggle-automation":
      return {
        ...state,
        automations: state.automations.map((a) =>
          a.id === action.id ? { ...a, enabled: !a.enabled } : a
        ),
      };

    case "delete-automation":
      return {
        ...state,
        automations: state.automations.filter((a) => a.id !== action.id),
      };

    case "create-automation":
      return {
        ...state,
        automations: [
          { ...action.automation, id: `a${Date.now()}`, createdAt: Date.now() },
          ...state.automations,
        ],
      };

    case "log-activity":
      return {
        ...state,
        activity: [
          {
            ...action.entry,
            id: `e${Date.now()}`,
            time: new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }),
          },
          ...state.activity,
        ],
      };

    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────────────

const StoreContext = createContext<{ state: State; dispatch: Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

// ── Helpers ─────────────────────────────────────────────────────────────

export function formatUsd(n: number, opts?: { sign?: boolean }): string {
  const sign = opts?.sign ? (n >= 0 ? "+" : "") : "";
  return `${sign}$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPct(n: number, opts?: { sign?: boolean }): string {
  const sign = opts?.sign && n > 0 ? "+" : "";
  return `${sign}${n.toFixed(n < 1 && n > -1 ? 2 : 1)}%`;
}
