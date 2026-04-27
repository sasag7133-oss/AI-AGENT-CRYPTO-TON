"use client";

import { useState, useRef, useCallback } from "react";
import { Icon } from "@/components/Icons";
import { haptic } from "@/lib/telegram";

interface Props {
  label?: string;
  onConfirm: () => void;
  disabled?: boolean;
}

/**
 * SlideToConfirm — премиальный жест подтверждения.
 * Поддерживает touch и mouse, корректно обрабатывает прерывание (отскок).
 */
export function SlideToConfirm({ label = "подтверди свайпом", onConfirm, disabled }: Props) {
  const [dragging, setDragging] = useState(false);
  const [completed, setCompleted] = useState(false);
  const trackRef = useRef<HTMLButtonElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const startXRef = useRef(0);
  const offsetRef = useRef(0);

  const finish = useCallback(() => {
    setCompleted(true);
    haptic("success");
    onConfirm();
  }, [onConfirm]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled || completed) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    offsetRef.current = 0;
    setDragging(true);
    haptic("light");
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || disabled || completed) return;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const trackW = track.clientWidth;
    const thumbW = thumb.clientWidth;
    const max = trackW - thumbW - 8;
    const dx = Math.max(0, Math.min(max, e.clientX - startXRef.current));
    offsetRef.current = dx;
    thumb.style.transform = `translateX(${dx}px)`;

    // Прогресс для лейбла
    track.style.setProperty("--progress", `${(dx / max) * 100}%`);

    if (dx >= max - 4) {
      setDragging(false);
      thumb.style.transform = `translateX(${max}px)`;
      finish();
    }
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    const thumb = thumbRef.current;
    if (thumb && !completed) {
      thumb.style.transition = "transform .25s cubic-bezier(.22,.61,.36,1)";
      thumb.style.transform = "translateX(0)";
      setTimeout(() => {
        if (thumb) thumb.style.transition = "";
      }, 260);
    }
  };

  return (
    <button
      ref={trackRef}
      type="button"
      className={`slide-confirm ${dragging ? "dragging" : ""} ${completed ? "completed" : ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      disabled={disabled || completed}
      aria-label={label}
    >
      <span className="slide-track" />
      <span ref={thumbRef} className="slide-thumb">
        <Icon name={completed ? "check" : "arrow-right"} size={14} />
      </span>
      <span className="slide-label">{completed ? "✓ подтверждено" : label}</span>
    </button>
  );
}
