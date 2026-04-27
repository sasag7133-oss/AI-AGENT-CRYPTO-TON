"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icons";
import { haptic } from "@/lib/telegram";

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Универсальный BottomSheet с swipe-to-dismiss жестом.
 *
 * UX:
 * - Тянуть за handle вниз — закрывает (после порога 120px или скорости)
 * - Tap на backdrop — закрывает
 * - ESC — закрывает
 * - Pre-show: блокирует body scroll
 */
export function BottomSheet({ open, onClose, title, children, footer }: Props) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);
  const startTime = useRef(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  // ESC-key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Reset offset on open/close
  useEffect(() => {
    if (!open) {
      const id = setTimeout(() => setDragY(0), 420);
      return () => clearTimeout(id);
    }
  }, [open]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startY.current = e.clientY;
    startTime.current = performance.now();
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dy = Math.max(0, e.clientY - startY.current);
    setDragY(dy);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging(false);
    const dy = Math.max(0, e.clientY - startY.current);
    const dt = performance.now() - startTime.current;
    const velocity = dy / dt; // px/ms

    // Закрываем если: протянули > 120px ИЛИ резкий жест (>0.6 px/ms)
    if (dy > 120 || velocity > 0.6) {
      haptic("light");
      onClose();
    } else {
      setDragY(0);
    }
  };

  return (
    <>
      <div
        className={`bs-backdrop ${open ? "show" : ""}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <div
        ref={sheetRef}
        className={`bs ${open ? "show" : ""} ${dragging ? "dragging" : ""}`}
        style={{
          transform: open ? `translateY(${dragY}px)` : undefined,
        }}
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-labelledby={title ? "bs-title" : undefined}
      >
        <div
          className="bs-handle-area"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="bs-handle" />
        </div>
        {title && (
          <div className="bs-head">
            <h2 id="bs-title">{title}</h2>
            <button
              type="button"
              className="bs-head-close"
              onClick={onClose}
              aria-label="Закрыть"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M3 3l8 8M11 3l-8 8" />
              </svg>
            </button>
          </div>
        )}
        <div className="bs-body">{children}</div>
        {footer && <div className="bs-footer">{footer}</div>}
      </div>
    </>
  );
}

// Helper: full-width row of action tiles
interface ActionTileProps {
  icon: Parameters<typeof Icon>[0]["name"];
  label: string;
  onClick: () => void;
}
export function ActionTile({ icon, label, onClick }: ActionTileProps) {
  return (
    <button type="button" className="action-tile" onClick={onClick}>
      <span className="action-tile-ic">
        <Icon name={icon} size={16} />
      </span>
      {label}
    </button>
  );
}
