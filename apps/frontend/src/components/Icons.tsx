/**
 * SVG icon defs (single source of truth).
 * Use via <Icon name="arrow-up" /> or directly via <use href="#ic-arrow-up" />.
 */

export function IconDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <symbol id="ic-arrow-up" viewBox="0 0 24 24">
          <path d="M7 14l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-arrow-down" viewBox="0 0 24 24">
          <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-arrow-right" viewBox="0 0 24 24">
          <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-check" viewBox="0 0 24 24">
          <path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-shield" viewBox="0 0 24 24">
          <path d="M12 2 4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-bell" viewBox="0 0 24 24">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 22a3 3 0 0 0 6 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-bolt" viewBox="0 0 24 24">
          <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-repeat" viewBox="0 0 24 24">
          <path d="M3 12c0-3 3-5 6-5s6 2 6 5-3 5-6 5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 12c0-3 3-5 6-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-copy" viewBox="0 0 24 24">
          <rect x="8" y="3" width="13" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 8v11a2 2 0 0 0 2 2h11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-eye" viewBox="0 0 24 24">
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </symbol>
        <symbol id="ic-spark" viewBox="0 0 24 24">
          <path d="m12 3 2.6 6.6L21 12l-6.4 2.4L12 21l-2.6-6.6L3 12l6.4-2.4Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-flame" viewBox="0 0 24 24">
          <path d="M12 2c1 4 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 1-5l-1 2a4 4 0 1 0 7 5c1-3-2-7-3-11Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-target" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </symbol>
        <symbol id="ic-sliders" viewBox="0 0 24 24">
          <path d="M4 6h12M16 6h4M4 12h4M8 12h12M4 18h12M16 18h4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="14" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="6" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="14" cy="18" r="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </symbol>
        <symbol id="ic-power" viewBox="0 0 24 24">
          <path d="M12 3v9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M5.6 7.5a8 8 0 1 0 12.8 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-stack" viewBox="0 0 24 24">
          <path d="M12 3 3 8l9 5 9-5Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="m3 13 9 5 9-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="m3 18 9 5 9-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-chat" viewBox="0 0 24 24">
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-pulse" viewBox="0 0 24 24">
          <path d="M3 12h4l3-9 4 18 3-9h4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-cog" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-plus" viewBox="0 0 24 24">
          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-pause" viewBox="0 0 24 24">
          <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
          <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
        </symbol>
        <symbol id="ic-rocket" viewBox="0 0 24 24">
          <path d="M14 14l-4-4M21 3s-4-1-7 2-4 7-4 9c2 0 6-1 9-4s2-7 2-7Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M5 19c2 0 4-1 5-2M3 21c2-2 5-3 7-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-droplet" viewBox="0 0 24 24">
          <path d="M12 3s7 7 7 12a7 7 0 1 1-14 0c0-5 7-12 7-12Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-warn" viewBox="0 0 24 24">
          <path d="M10.3 3.3 1.6 18a2 2 0 0 0 1.7 3h17.4a2 2 0 0 0 1.7-3L13.7 3.3a2 2 0 0 0-3.4 0Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 9v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1" fill="currentColor" />
        </symbol>
        <symbol id="ic-coins" viewBox="0 0 24 24">
          <circle cx="9" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M15 6.5A6 6 0 1 1 21 12" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </symbol>
      </defs>
    </svg>
  );
}

export type IconName =
  | "arrow-up" | "arrow-down" | "arrow-right" | "check" | "shield"
  | "bell" | "bolt" | "repeat" | "copy" | "eye" | "spark" | "flame"
  | "target" | "sliders" | "power" | "stack" | "chat" | "pulse"
  | "cog" | "plus" | "pause" | "rocket" | "droplet" | "warn" | "coins";

export function Icon({ name, size = 16, className, style }: {
  name: IconName;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg width={size} height={size} className={className} style={style} aria-hidden="true">
      <use href={`#ic-${name}`} />
    </svg>
  );
}
