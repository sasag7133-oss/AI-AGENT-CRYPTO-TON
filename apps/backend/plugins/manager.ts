import { getTonMcpClient } from "../mcp/client";

/**
 * PluginManager — Менеджер плагинов для ИИ-агента.
 * 
 * Модульная архитектура @ton-agent-kit:
 *   - plugin-defi    → DeFi операции (свопы, DCA, лимитные ордера)
 *   - plugin-analytics → Аналитика (баланс, PnL, история)
 *   - plugin-staking  → Стейкинг (пулы, LSDs)
 *   - plugin-escrow   → Эскроу-контракты
 *   - plugin-security → Аудит смарт-контрактов
 * 
 * Каждый плагин предоставляет набор высокоуровневых методов,
 * которые внутри вызывают один или несколько MCP-инструментов.
 */

// ============================================================================
// Базовый интерфейс плагина
// ============================================================================

export interface AgentPlugin {
    name: string;
    description: string;
    getCapabilities(): PluginCapability[];
}

export interface PluginCapability {
    name: string;
    description: string;
    parameters: Record<string, { type: string; description: string; required?: boolean }>;
}

// ============================================================================
// Plugin: DeFi — Свопы, котировки, DCA
// ============================================================================

export class DefiPlugin implements AgentPlugin {
    name = "plugin-defi";
    description = "DeFi-операции: обмен токенов через DEX-агрегаторы (DeDust, STON.fi), DCA-стратегии";

    getCapabilities(): PluginCapability[] {
        return [
            {
                name: "get_swap_quote",
                description: "Получить котировку для обмена токенов",
                parameters: {
                    fromToken: { type: "string", description: "Символ или адрес исходного токена", required: true },
                    toToken: { type: "string", description: "Символ или адрес целевого токена", required: true },
                    amount: { type: "string", description: "Сумма для обмена", required: true },
                },
            },
            {
                name: "execute_swap",
                description: "Выполнить обмен токенов по лучшей доступной цене",
                parameters: {
                    fromToken: { type: "string", description: "Символ исходного токена", required: true },
                    toToken: { type: "string", description: "Символ целевого токена", required: true },
                    amount: { type: "string", description: "Сумма для обмена", required: true },
                    slippage: { type: "string", description: "Максимальное проскальзывание (%)", required: false },
                },
            },
        ];
    }

    /**
     * Получить лучшую котировку для обмена через MCP.
     */
    async getQuote(fromToken: string, toToken: string, amount: string) {
        const mcp = getTonMcpClient();
        return await mcp.callTool("get_swap_quote", {
            from: fromToken,
            to: toToken,
            amount,
        });
    }

    /**
     * Сравнить котировки с нескольких DEX.
     * Возвращает лучшую цену и DEX-источник.
     */
    async getBestQuote(fromToken: string, toToken: string, amount: string) {
        const quote = await this.getQuote(fromToken, toToken, amount);
        return {
            quote,
            source: "MCP Aggregator", // @ton/mcp агрегирует через DeDust/STON.fi
        };
    }
}

// ============================================================================
// Plugin: Analytics — Баланс, история, PnL
// ============================================================================

export interface PortfolioAsset {
    symbol: string;
    balance: string;
    valueInTon: string;
    valueInUsd: string;
    change24h: string;
}

export interface PnLReport {
    totalInvested: string;
    currentValue: string;
    realizedPnl: string;
    unrealizedPnl: string;
    percentageChange: string;
}

export class AnalyticsPlugin implements AgentPlugin {
    name = "plugin-analytics";
    description = "Аналитика портфеля: балансы, история транзакций, расчёт PnL (прибыли/убытков)";

    getCapabilities(): PluginCapability[] {
        return [
            {
                name: "get_portfolio",
                description: "Получить полный состав портфеля с текущими балансами",
                parameters: {
                    address: { type: "string", description: "Адрес кошелька", required: true },
                },
            },
            {
                name: "get_transaction_history",
                description: "Получить историю транзакций",
                parameters: {
                    address: { type: "string", description: "Адрес кошелька", required: true },
                    limit: { type: "number", description: "Количество транзакций", required: false },
                },
            },
            {
                name: "calculate_pnl",
                description: "Рассчитать прибыль/убыток по портфелю",
                parameters: {
                    address: { type: "string", description: "Адрес кошелька", required: true },
                    period: { type: "string", description: "Период: 24h, 7d, 30d, all", required: false },
                },
            },
        ];
    }

    /**
     * Получить баланс кошелька через MCP.
     */
    async getBalance(address: string) {
        const mcp = getTonMcpClient();
        return await mcp.callTool("get_wallet_balance", { address });
    }

    /**
     * Получить историю транзакций.
     */
    async getHistory(address: string, limit: number = 20) {
        const mcp = getTonMcpClient();
        return await mcp.callTool("get_transaction_history", {
            address,
            limit: limit.toString(),
        });
    }

    /**
     * Рассчитать PnL на основе истории транзакций.
     * Базовая реализация — сравнение входящих и исходящих.
     */
    async calculatePnL(address: string): Promise<PnLReport> {
        const history = await this.getHistory(address, 100);

        // Парсинг результатов MCP
        let totalIn = 0n;
        let totalOut = 0n;

        if (history && typeof history === "object" && "content" in history) {
            const content = (history as any).content;
            if (Array.isArray(content)) {
                for (const item of content) {
                    const text = typeof item === "string" ? item : item?.text || "";
                    // Базовый парсинг — в продакшене будет полноценный анализер
                    try {
                        const data = JSON.parse(text);
                        if (data.type === "in") totalIn += BigInt(data.amount || "0");
                        if (data.type === "out") totalOut += BigInt(data.amount || "0");
                    } catch { /* skip non-json */ }
                }
            }
        }

        const pnl = totalIn - totalOut;
        const pnlPercent = totalOut > 0n
            ? Number((pnl * 10000n) / totalOut) / 100
            : 0;

        return {
            totalInvested: totalOut.toString(),
            currentValue: totalIn.toString(),
            realizedPnl: pnl.toString(),
            unrealizedPnl: "0", // Требует интеграции с ценовым оракулом
            percentageChange: `${pnlPercent >= 0 ? "+" : ""}${pnlPercent.toFixed(2)}%`,
        };
    }
}

// ============================================================================
// PluginManager — Реестр и управление плагинами
// ============================================================================

import { SecurityPlugin } from "./security";
import { EscrowPlugin } from "./escrow";

export class PluginManager {
    private plugins: Map<string, AgentPlugin> = new Map();

    constructor() {
        // Регистрируем все плагины
        this.register(new DefiPlugin());
        this.register(new AnalyticsPlugin());
        this.register(new SecurityPlugin());
        this.register(new EscrowPlugin());
    }

    public register(plugin: AgentPlugin): void {
        this.plugins.set(plugin.name, plugin);
        console.log(`[Plugins] Registered: ${plugin.name} — ${plugin.description}`);
    }

    public get(name: string): AgentPlugin | undefined {
        return this.plugins.get(name);
    }

    public getAll(): AgentPlugin[] {
        return Array.from(this.plugins.values());
    }

    /**
     * Получить все capabilities всех плагинов для отображения пользователю.
     */
    public getAllCapabilities(): { plugin: string; capabilities: PluginCapability[] }[] {
        return this.getAll().map((p) => ({
            plugin: p.name,
            capabilities: p.getCapabilities(),
        }));
    }
}
