/**
 * Orb — премиальный анимированный AI-индикатор (Siri-style).
 * Используется в AppBar и как аватар сообщений агента.
 */

interface OrbProps {
  size?: "default" | "sm";
  className?: string;
  withStatus?: boolean;
  ariaLabel?: string;
}

export function Orb({ size = "default", className, withStatus = true, ariaLabel = "Zenith Agent" }: OrbProps) {
  if (size === "sm") {
    return <span className={`orb-inner sm ${className ?? ""}`} aria-label={ariaLabel} />;
  }

  return (
    <div className={`orb ${className ?? ""}`} aria-label={ariaLabel} data-status={withStatus ? "on" : "off"}>
      <span className="orb-inner" />
      <span className="orb-ring" />
    </div>
  );
}
