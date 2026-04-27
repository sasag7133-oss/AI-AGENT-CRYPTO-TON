"use client";

import { useEffect, useState } from "react";
import { initTelegram, setClosingConfirmation } from "@/lib/telegram";
import { StoreProvider, useStore } from "@/lib/store";
import { IconDefs } from "@/components/Icons";
import { AppBar } from "@/components/AppBar";
import { BottomNav, type ScreenName } from "@/components/BottomNav";
import { ChatScreen } from "@/components/screens/ChatScreen";
import { PortfolioScreen } from "@/components/screens/PortfolioScreen";
import { AutomationsScreen } from "@/components/screens/AutomationsScreen";
import { ActivityScreen } from "@/components/screens/ActivityScreen";
import { SettingsScreen } from "@/components/screens/SettingsScreen";
import { SheetRouter } from "@/components/sheets/SheetRouter";
import { StoreToast } from "@/components/StoreToast";
import { Welcome } from "@/components/Welcome";

/**
 * Корневой shell Zenith Mini App.
 *
 * Архитектура:
 * - <StoreProvider> оборачивает всё → каждый компонент имеет доступ к state и dispatch
 * - 5 экранов рендерятся с opacity-fade для быстрой навигации
 * - SheetRouter рендерит активный sheet из store.sheet
 * - StoreToast и Welcome — глобальные оверлеи
 */

function ShellInner() {
  const [screen, setScreen] = useState<ScreenName>("chat");
  const { state } = useStore();

  // Telegram init на маунте
  useEffect(() => {
    initTelegram();
  }, []);

  // Closing-confirmation когда открыт sheet или есть pending toast
  useEffect(() => {
    setClosingConfirmation(state.sheet !== null);
  }, [state.sheet]);

  return (
    <main className="tma-shell">
      <IconDefs />

      <AppBar screen={screen} />

      <div className="screens">
        <ChatScreen        active={screen === "chat"} />
        {screen === "portfolio"   && <PortfolioScreen   active />}
        {screen === "automations" && <AutomationsScreen active />}
        {screen === "activity"    && <ActivityScreen    active />}
        {screen === "settings"    && <SettingsScreen    active />}
      </div>

      <BottomNav active={screen} onChange={setScreen} />

      <SheetRouter />
      <StoreToast />
      <Welcome />
    </main>
  );
}

export default function Home() {
  return (
    <StoreProvider>
      <ShellInner />
    </StoreProvider>
  );
}
