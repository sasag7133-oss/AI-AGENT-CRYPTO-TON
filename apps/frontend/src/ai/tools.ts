import { tool as createTool } from "ai";
import { z } from "zod";

/**
 * Zenith Agent Tools — определения инструментов для Vercel AI SDK.
 *
 * Каждый tool соответствует слэш-команде в mockup:
 *   @swap, @send, @stake, @alert, @dca, @sniper, @analyze, @audit, @limit
 *
 * При вызове LLM-ом результат рендерится как ResultCard с подтверждением.
 *
 * ВАЖНО: данные сейчас мок — для production нужно подключить TON MCP / TonApi.
 */

// ── Простой in-memory мок для предсказуемых результатов (DEV/демо) ──
const PRICES: Record<string, number> = {
  TON: 3.45, USDT: 1.0, NOT: 0.0492, DOGS: 0.0015, STON: 0.92,
  HMSTR: 0.012, CATI: 0.18, MAJOR: 1.85,
};

function priceOf(t: string): number {
  return PRICES[t.toUpperCase()] ?? 1;
}

function randHash(): string {
  const chars = "ABCDEF0123456789";
  let s = "";
  for (let i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// ============================================================================
// @swap — обмен токенов
// ============================================================================
export const swap = createTool({
  description:
    "Подготовить обмен (swap) одного токена на другой через DEX-агрегатор (STON.fi/DeDust). " +
    "Показывает интерактивную карточку с маршрутом, slippage и кнопкой подтверждения. " +
    "Вызывай для команды @swap или фраз 'обменяй', 'swap', 'переведи X в Y'.",
  inputSchema: z.object({
    fromToken: z.string().describe("Тикер исходного токена (TON, USDT, NOT)"),
    toToken: z.string().describe("Тикер целевого токена"),
    amount: z.string().describe("Сумма исходного токена (как число-строка)"),
    slippage: z.number().optional().describe("Допустимый slippage в %, по умолчанию 0.5"),
  }),
  execute: async ({ fromToken, toToken, amount, slippage = 0.5 }) => {
    await new Promise((r) => setTimeout(r, 600));
    const a = parseFloat(amount.replace(",", "."));
    const fromPrice = priceOf(fromToken);
    const toPrice = priceOf(toToken);
    const out = (a * fromPrice) / toPrice;
    const usd = a * fromPrice;
    const fee = 0.08;
    const route = Math.random() > 0.5 ? "STON.fi v2" : "DeDust";
    const risk: "low" | "medium" | "high" = usd > 1000 ? "high" : usd > 100 ? "medium" : "low";

    return {
      kind: "swap" as const,
      fromToken: fromToken.toUpperCase(),
      toToken: toToken.toUpperCase(),
      amountIn: amount,
      amountOut: out.toFixed(out < 1 ? 6 : 4),
      rate: (fromPrice / toPrice).toFixed(4),
      usdValue: usd.toFixed(2),
      slippage: `${slippage}%`,
      priceImpact: "0.12%",
      route,
      fee: `${fee} TON`,
      riskLevel: risk,
      expiresIn: 30,
    };
  },
});

// ============================================================================
// @send — перевод TON
// ============================================================================
export const send = createTool({
  description:
    "Подготовить перевод TON или жетонов на адрес/контакт. Показывает карточку с деталями. " +
    "Вызывай для @send, 'переведи', 'отправь'.",
  inputSchema: z.object({
    to: z.string().describe("TON-адрес (EQ.../UQ...) или @username (резолвится в адрес)"),
    amount: z.string().describe("Сумма для перевода"),
    token: z.string().optional().describe("Тикер токена, по умолчанию TON"),
    comment: z.string().optional().describe("Комментарий к транзакции"),
  }),
  execute: async ({ to, amount, token = "TON", comment }) => {
    await new Promise((r) => setTimeout(r, 400));
    const a = parseFloat(amount.replace(",", "."));
    const fee = 0.005;
    const total = a + fee;
    const usd = a * priceOf(token);
    const risk: "low" | "medium" | "high" = usd > 1000 ? "high" : usd > 100 ? "medium" : "low";

    return {
      kind: "send" as const,
      to,
      amount,
      token: token.toUpperCase(),
      comment: comment ?? "",
      fee: `${fee} TON`,
      total: total.toFixed(3),
      usdValue: usd.toFixed(2),
      riskLevel: risk,
    };
  },
});

// ============================================================================
// @stake — стейкинг
// ============================================================================
export const stake = createTool({
  description:
    "Подготовить стейкинг TON в выбранный пул (Tonstakers/bemo). Показывает APR и сумму вознаграждения. " +
    "Вызывай для @stake, 'застейкай', 'отправь в стейкинг'.",
  inputSchema: z.object({
    amount: z.string().describe("Сумма TON для стейкинга"),
    pool: z.enum(["tonstakers", "bemo"]).optional().describe("Пул, по умолчанию tonstakers"),
  }),
  execute: async ({ amount, pool = "tonstakers" }) => {
    await new Promise((r) => setTimeout(r, 600));
    const a = parseFloat(amount.replace(",", "."));
    const apr = pool === "tonstakers" ? 14 : 32;
    const monthlyReward = (a * (apr / 100)) / 12;

    return {
      kind: "stake" as const,
      amount,
      pool: pool === "tonstakers" ? "Tonstakers (stTON)" : "bemo (bmTON)",
      apr: `${apr}%`,
      monthlyReward: `+${monthlyReward.toFixed(3)} TON / мес`,
      yearlyReward: `+${(monthlyReward * 12).toFixed(2)} TON / год`,
      lockup: "Без блокировки",
      riskLevel: "low" as const,
    };
  },
});

// ============================================================================
// @alert — настроить ценовой алерт
// ============================================================================
export const alert = createTool({
  description:
    "Создать ценовой алерт на токен. Push-уведомление в чат при достижении цены. " +
    "Вызывай для @alert, 'уведоми когда', 'alert на'.",
  inputSchema: z.object({
    token: z.string().describe("Тикер токена"),
    direction: z.enum(["below", "above"]).describe("Сработать ниже или выше указанной цены"),
    price: z.number().describe("Целевая цена в USD"),
  }),
  execute: async ({ token, direction, price }) => {
    await new Promise((r) => setTimeout(r, 300));
    const current = priceOf(token);
    const distance = ((Math.abs(current - price) / current) * 100).toFixed(1);

    return {
      kind: "alert" as const,
      token: token.toUpperCase(),
      direction,
      price: price.toString(),
      currentPrice: current.toFixed(current < 1 ? 4 : 2),
      distance: `${distance}%`,
      channel: "Push в Telegram + чат",
    };
  },
});

// ============================================================================
// @dca — настроить DCA-стратегию
// ============================================================================
export const dca = createTool({
  description:
    "Создать DCA (Dollar-Cost Averaging) стратегию: регулярная покупка токена. " +
    "Вызывай для @dca, 'покупай каждый день', 'DCA'.",
  inputSchema: z.object({
    token: z.string().describe("Какой токен покупать"),
    amountUsd: z.number().describe("Сумма в USD за каждую покупку"),
    frequency: z.enum(["daily", "weekly"]).describe("Частота"),
    durationDays: z.number().optional().describe("Длительность в днях, по умолчанию 30"),
  }),
  execute: async ({ token, amountUsd, frequency, durationDays = 30 }) => {
    await new Promise((r) => setTimeout(r, 500));
    const totalBudget = frequency === "daily" ? amountUsd * durationDays : amountUsd * (durationDays / 7);
    const expectedTokens = totalBudget / priceOf(token);

    return {
      kind: "dca" as const,
      token: token.toUpperCase(),
      amountUsd: `$${amountUsd}`,
      frequency: frequency === "daily" ? "Каждый день" : "Каждую неделю",
      durationDays,
      totalBudget: `$${totalBudget.toFixed(2)}`,
      expectedTokens: expectedTokens.toFixed(2),
      slippage: "1%",
      route: "STON.fi (best price)",
    };
  },
});

// ============================================================================
// @audit / @analyze — аудит контракта или токена
// ============================================================================
export const audit = createTool({
  description:
    "Провести аудит безопасности TON-адреса/контракта/токена. Возвращает риск-скор и список флагов. " +
    "Вызывай для @audit, @analyze, 'проверь', 'безопасен ли'.",
  inputSchema: z.object({
    address: z.string().describe("TON-адрес или тикер токена"),
  }),
  execute: async ({ address }) => {
    await new Promise((r) => setTimeout(r, 1200));

    const lower = address.toLowerCase();
    const known = ["ton", "usdt", "not", "stton", "bmton"].includes(lower);

    if (known) {
      return {
        kind: "audit" as const,
        address: address.toUpperCase(),
        verdict: "SAFE" as const,
        score: 88 + Math.floor(Math.random() * 8),
        name: "Verified · top holders",
        age: "1+ год",
        transactions: 4_100_000,
        uniqueUsers: 4_100_000,
        flags: [
          { severity: "ok" as const, text: "Контракт верифицирован" },
          { severity: "ok" as const, text: "Глубокая ликвидность $104M" },
          { severity: "ok" as const, text: "Объём растёт · MA50 пробит" },
          { severity: "warn" as const, text: "Top-10 кошельков держат 18%" },
        ],
        recommendation: "Безопасен. На крупных суммах выходи лестницей.",
      };
    }

    // Случайный контракт
    const score = 20 + Math.floor(Math.random() * 50);
    const verdict: "SAFE" | "WARNING" | "DANGER" =
      score >= 75 ? "SAFE" : score >= 40 ? "WARNING" : "DANGER";

    return {
      kind: "audit" as const,
      address,
      verdict,
      score,
      name: "Неизвестный контракт",
      age: "12 дней",
      transactions: 87,
      uniqueUsers: 14,
      flags: [
        { severity: "warn" as const, text: "Контракт создан менее 30 дней назад" },
        { severity: "warn" as const, text: "Мало уникальных пользователей (14)" },
        { severity: "warn" as const, text: "Концентрация: top10 держат 47%" },
      ],
      recommendation:
        verdict === "DANGER"
          ? "Высокий риск. Не рекомендую взаимодействовать."
          : "Будь осторожен — проведи DYOR.",
    };
  },
});

// ============================================================================
// getPortfolio — баланс кошелька
// ============================================================================
export const getPortfolio = createTool({
  description:
    "Показать состав портфеля пользователя: TON, жетоны, NFT. Вызывай для 'мой баланс', 'портфель', 'сколько у меня'.",
  inputSchema: z.object({
    address: z.string().optional().describe("Адрес кошелька (по умолчанию текущий пользователь)"),
  }),
  execute: async () => {
    await new Promise((r) => setTimeout(r, 600));
    return {
      kind: "portfolio" as const,
      totalUsd: "$4,218.47",
      change7d: "+4.51%",
      change7dUsd: "+$182.14",
      assets: [
        { symbol: "TON",  name: "Toncoin",  balance: "612.40",   valueUsd: "$2,112.80", change: "+6.1%",  trend: "up" as const },
        { symbol: "USDT", name: "Tether",   balance: "1,500.00", valueUsd: "$1,500.00", change: "—",      trend: "flat" as const },
        { symbol: "NOT",  name: "Notcoin",  balance: "12,300",   valueUsd: "$605.67",   change: "−2.4%",  trend: "down" as const },
      ],
      staking: [
        { pool: "Tonstakers", token: "stTON", apr: "14%",  valueUsd: "$840.00", reward: "+$8.40 / мес" },
        { pool: "bemo",       token: "bmTON", apr: "32%",  valueUsd: "$320.00", reward: "+$8.53 / мес" },
      ],
    };
  },
});

// ============================================================================
// getActivity — лента транзакций
// ============================================================================
export const getActivity = createTool({
  description: "Показать последние действия агента. Вызывай для 'история', 'что ты делал', 'activity'.",
  inputSchema: z.object({
    limit: z.number().optional().default(5),
  }),
  execute: async ({ limit }) => {
    await new Promise((r) => setTimeout(r, 400));
    const all = [
      { type: "buy",   icon: "arrow-right", title: "DCA · купил 5.86 TON", desc: "$20 USDT → 5.86 TON @ $3.41 · STON.fi", time: "09:00", hash: randHash() },
      { type: "pause", icon: "pause",       title: "DCA · пропустил покупку", desc: "Спред 1.4% > лимит 1% · повторит через 1ч", time: "06:14" },
      { type: "buy",   icon: "bolt",        title: "Sniper · SCALE/TON",  desc: "$40 → $52 · +$12 (+30%) · контракт verified", time: "04:02", hash: randHash() },
      { type: "info",  icon: "bell",        title: "Alert · NOT приближается к $0.045", desc: "Триггер 96.4% · push отправлен", time: "02:11" },
      { type: "pause", icon: "warn",        title: "Sniper · отказ MUSK/TON", desc: "top10 = 47% (> лимит 25%) · контракт not verified", time: "01:38" },
      { type: "buy",   icon: "arrow-right", title: "DCA · купил 5.91 TON", desc: "$20 USDT → 5.91 TON @ $3.38 · DeDust", time: "21:00", hash: randHash() },
    ];
    return {
      kind: "activity" as const,
      items: all.slice(0, limit),
    };
  },
});

// ============================================================================
// Все инструменты доступные LLM
// ============================================================================
export const tools = {
  swap,
  send,
  stake,
  alert,
  dca,
  audit,
  getPortfolio,
  getActivity,
};

export type ToolName = keyof typeof tools;
