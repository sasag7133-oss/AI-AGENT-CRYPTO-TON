"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";

const DURATION = 3800;

/**
 * Tост, управляемый через store.
 * Подписывается на state.toast — auto-hide через 3.8 сек.
 */
export function StoreToast() {
  const { state, dispatch } = useStore();
  const { open, title, detail, hash } = state.toast;

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => dispatch({ type: "hide-toast" }), DURATION);
    return () => clearTimeout(id);
  }, [open, dispatch]);

  return (
    <div className={`toast ${open ? "show" : ""}`} role="status" aria-live="polite">
      <span className="toast-icon">
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 8 3 3 7-7" />
        </svg>
      </span>
      <div>
        <b>{title}</b>
        {detail && (
          <span>
            {detail}
            {hash && <> · hash <u>{hash}</u></>}
          </span>
        )}
      </div>
    </div>
  );
}
