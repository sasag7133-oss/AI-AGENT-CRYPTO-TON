"use client";

import { useStore } from "@/lib/store";
import { AssetDetailSheet } from "./AssetDetailSheet";
import { EditAutomationSheet } from "./EditAutomationSheet";
import { CreateAutomationSheet } from "./CreateAutomationSheet";
import { ActivityDetailSheet } from "./ActivityDetailSheet";
import { EditLimitSheet } from "./EditLimitSheet";
import { AddTokenSheet } from "./AddTokenSheet";
import { SignTxSheet } from "./SignTxSheet";

/**
 * SheetRouter — рендерит активный sheet на основе store.sheet.
 * Все sheets всегда монтируются, чтобы работали exit-анимации.
 */
export function SheetRouter() {
  const { state } = useStore();
  const sheet = state.sheet;

  return (
    <>
      <AssetDetailSheet
        asset={sheet?.type === "asset-detail" ? sheet.asset : null}
        open={sheet?.type === "asset-detail"}
      />
      <EditAutomationSheet
        automation={sheet?.type === "edit-automation" ? sheet.automation : null}
        open={sheet?.type === "edit-automation"}
      />
      <CreateAutomationSheet
        open={sheet?.type === "create-automation"}
      />
      <ActivityDetailSheet
        entry={sheet?.type === "activity-detail" ? sheet.entry : null}
        open={sheet?.type === "activity-detail"}
      />
      <EditLimitSheet
        open={sheet?.type === "edit-limit"}
        limitKey={sheet?.type === "edit-limit" ? sheet.key : null}
        current={sheet?.type === "edit-limit" ? sheet.current : null}
      />
      <AddTokenSheet
        open={sheet?.type === "add-token"}
      />
      <SignTxSheet
        open={sheet?.type === "sign-tx"}
        data={sheet?.type === "sign-tx" ? sheet.data : null}
      />
    </>
  );
}
