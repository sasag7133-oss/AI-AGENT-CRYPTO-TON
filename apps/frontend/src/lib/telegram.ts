/**
 * Telegram WebApp SDK обёртка.
 * Загружается на стороне клиента, безопасна при SSR (возвращает заглушки).
 *
 * Документация: https://core.telegram.org/bots/webapps
 */

type HapticStyle = "light" | "medium" | "heavy" | "rigid" | "soft";
type NotifType = "error" | "success" | "warning";

interface TelegramThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
  header_bg_color?: string;
  accent_text_color?: string;
  section_bg_color?: string;
  section_header_text_color?: string;
  subtitle_text_color?: string;
  destructive_text_color?: string;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
      photo_url?: string;
    };
    auth_date?: number;
    hash?: string;
    start_param?: string;
  };
  version: string;
  platform: string;
  colorScheme: "light" | "dark";
  themeParams: TelegramThemeParams;
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  headerColor: string;
  backgroundColor: string;
  isClosingConfirmationEnabled: boolean;
  ready(): void;
  expand(): void;
  close(): void;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  enableClosingConfirmation(): void;
  disableClosingConfirmation(): void;
  HapticFeedback: {
    impactOccurred(style: HapticStyle): void;
    notificationOccurred(type: NotifType): void;
    selectionChanged(): void;
  };
  BackButton: {
    isVisible: boolean;
    show(): void;
    hide(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
  };
  MainButton: {
    text: string;
    color: string;
    textColor: string;
    isVisible: boolean;
    isProgressVisible: boolean;
    isActive: boolean;
    setText(text: string): void;
    show(): void;
    hide(): void;
    enable(): void;
    disable(): void;
    showProgress(leaveActive?: boolean): void;
    hideProgress(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
    setParams(params: {
      text?: string;
      color?: string;
      text_color?: string;
      is_active?: boolean;
      is_visible?: boolean;
    }): void;
  };
  showAlert(message: string, cb?: () => void): void;
  showConfirm(message: string, cb?: (ok: boolean) => void): void;
  showPopup(
    params: {
      title?: string;
      message: string;
      buttons?: Array<{ id?: string; type?: "default" | "ok" | "close" | "cancel" | "destructive"; text?: string }>;
    },
    cb?: (id: string) => void
  ): void;
  openLink(url: string, options?: { try_instant_view?: boolean }): void;
  openTelegramLink(url: string): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function getTelegram(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

export function isTelegram(): boolean {
  return getTelegram() !== null;
}

/**
 * Инициализация Telegram WebApp при загрузке.
 * - вызывает ready() и expand()
 * - устанавливает цвет хедера/фона совпадающий с UI
 * - возвращает initData (для backend HMAC валидации)
 */
type TelegramUser = NonNullable<TelegramWebApp["initDataUnsafe"]>["user"];

export function initTelegram(): { initData: string; user: TelegramUser } | null {
  const tg = getTelegram();
  if (!tg) return null;

  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor("#050608");
    tg.setBackgroundColor("#050608");
  } catch {
    /* old TMA versions may not support some setters */
  }

  return {
    initData: tg.initData,
    user: tg.initDataUnsafe?.user,
  };
}

/**
 * Хаптик для критичных моментов: подтверждение, ошибка, успех.
 */
export function haptic(kind: HapticStyle | NotifType | "selection" = "light"): void {
  const tg = getTelegram();
  if (!tg) return;
  try {
    if (kind === "selection") {
      tg.HapticFeedback.selectionChanged();
    } else if (kind === "success" || kind === "warning" || kind === "error") {
      tg.HapticFeedback.notificationOccurred(kind);
    } else {
      tg.HapticFeedback.impactOccurred(kind);
    }
  } catch {
    /* silently ignore unsupported haptics */
  }
}

/**
 * Включить подтверждение при закрытии (когда есть pending action).
 */
export function setClosingConfirmation(enabled: boolean): void {
  const tg = getTelegram();
  if (!tg) return;
  try {
    if (enabled) tg.enableClosingConfirmation();
    else tg.disableClosingConfirmation();
  } catch {
    /* ignore */
  }
}

/**
 * userId для backend (анонимный, если запущено вне Telegram).
 */
export function getUserId(): string {
  const tg = getTelegram();
  const id = tg?.initDataUnsafe?.user?.id;
  return id ? `tg_${id}` : "anonymous";
}
