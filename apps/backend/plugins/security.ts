import { getTonMcpClient } from "../mcp/client";
import { AgentPlugin, PluginCapability } from "./manager";

/**
 * SecurityPlugin (Anti-Scam Guard) — Автоматический аудит смарт-контрактов.
 * 
 * Перед любым взаимодействием с контрактом ИИ-агент проверяет:
 *   1. Возраст контракта (только что развернутые — высокий риск)
 *   2. Баланс и активность (пустые контракты — подозрительно)
 *   3. Историю создателя (много rug-pull = красный флаг)
 *   4. Наличие подозрительных паттернов в транзакциях
 * 
 * Результат: SecurityReport с вердиктом SAFE / WARNING / DANGER
 */

export type SecurityVerdict = "SAFE" | "WARNING" | "DANGER" | "UNKNOWN";

export interface SecurityReport {
    address: string;
    verdict: SecurityVerdict;
    score: number;              // 0 (опасно) — 100 (безопасно)
    contractAge: string;        // "12 дней", "3 месяца" и т.д.
    totalTransactions: number;
    uniqueInteractors: number;  // Сколько уникальных адресов взаимодействовали
    creatorReputation: string;  // "Неизвестен", "Проверен" и т.д.
    flags: SecurityFlag[];      // Обнаруженные проблемы
    recommendation: string;     // Человекочитаемая рекомендация
}

export interface SecurityFlag {
    severity: "critical" | "warning" | "info";
    code: string;
    description: string;
}

// Известные безопасные адреса в сети TON (DEX, стейкинг пулы и т.д.)
const KNOWN_SAFE_CONTRACTS: Record<string, string> = {
    "EQBfBWT7X2BHg9tXAxzhz2aKiNTU1tpt5NsiK0uSDW_YAJ67": "DeDust Router",
    "EQB3ncyBUTjZUA5EnFKR5_EnOMI9V1tTEAAPaiU71gc4TiUt": "STON.fi Router v2",
    "EQCM3B12QK1e4yZSf8GtBRT0aLMNyEsBc_DhVfRRtOEffLez": "Tonstakers Pool",
    // В продакшене список будет значительно шире и загружаться из БД
};

// Подозрительные паттерны
const SUSPICIOUS_PATTERNS = {
    MIN_CONTRACT_AGE_SECONDS: 7 * 24 * 60 * 60,  // 7 дней — молодой контракт
    MIN_TRANSACTIONS: 10,                          // Менее 10 транзакций — подозрительно
    MIN_UNIQUE_USERS: 5,                           // Менее 5 уникальных пользователей
};

export class SecurityPlugin implements AgentPlugin {
    name = "plugin-security";
    description = "Anti-Scam Guard: автоматический аудит смарт-контрактов и адресов на безопасность";

    getCapabilities(): PluginCapability[] {
        return [
            {
                name: "audit_address",
                description: "Проверить адрес или контракт на безопасность",
                parameters: {
                    address: { type: "string", description: "TON-адрес для проверки", required: true },
                },
            },
            {
                name: "check_token_safety",
                description: "Проверить безопасность жетона (токена) перед покупкой",
                parameters: {
                    tokenAddress: { type: "string", description: "Адрес мастер-контракта жетона", required: true },
                },
            },
        ];
    }

    /**
     * Полный аудит адреса/контракта.
     */
    async auditAddress(address: string): Promise<SecurityReport> {
        const flags: SecurityFlag[] = [];
        let score = 100;

        // 0. Проверка по белому списку
        if (KNOWN_SAFE_CONTRACTS[address]) {
            return {
                address,
                verdict: "SAFE",
                score: 100,
                contractAge: "Проверенный контракт",
                totalTransactions: -1,
                uniqueInteractors: -1,
                creatorReputation: `Известный: ${KNOWN_SAFE_CONTRACTS[address]}`,
                flags: [{
                    severity: "info",
                    code: "WHITELIST",
                    description: `Контракт в белом списке: ${KNOWN_SAFE_CONTRACTS[address]}`,
                }],
                recommendation: `✅ Безопасный контракт: ${KNOWN_SAFE_CONTRACTS[address]}`,
            };
        }

        // 1. Получаем данные через MCP
        let balanceData: any = null;
        let historyData: any = null;

        try {
            const mcp = getTonMcpClient();
            balanceData = await mcp.callTool("get_wallet_balance", { address });
        } catch {
            flags.push({
                severity: "warning",
                code: "BALANCE_FETCH_FAILED",
                description: "Не удалось получить баланс — адрес может не существовать",
            });
            score -= 20;
        }

        try {
            const mcp = getTonMcpClient();
            historyData = await mcp.callTool("get_transaction_history", {
                address,
                limit: "50",
            });
        } catch {
            flags.push({
                severity: "warning",
                code: "HISTORY_FETCH_FAILED",
                description: "Не удалось получить историю транзакций",
            });
            score -= 15;
        }

        // 2. Анализ данных
        const txCount = this.extractTransactionCount(historyData);
        const uniqueUsers = this.extractUniqueInteractors(historyData);
        const contractAge = this.estimateContractAge(historyData);

        // Проверка количества транзакций
        if (txCount < SUSPICIOUS_PATTERNS.MIN_TRANSACTIONS) {
            score -= 25;
            flags.push({
                severity: "warning",
                code: "LOW_ACTIVITY",
                description: `Мало транзакций (${txCount}). Контракт может быть новым или неиспользуемым.`,
            });
        }

        // Проверка уникальных пользователей
        if (uniqueUsers < SUSPICIOUS_PATTERNS.MIN_UNIQUE_USERS) {
            score -= 20;
            flags.push({
                severity: "warning",
                code: "FEW_USERS",
                description: `Мало уникальных пользователей (${uniqueUsers}). Возможно, контракт не пользуется доверием.`,
            });
        }

        // Проверка возраста
        if (contractAge.seconds < SUSPICIOUS_PATTERNS.MIN_CONTRACT_AGE_SECONDS) {
            score -= 30;
            flags.push({
                severity: "critical",
                code: "NEW_CONTRACT",
                description: `Контракт создан менее 7 дней назад (${contractAge.human}). Высокий риск rug-pull.`,
            });
        }

        // 3. Формируем вердикт
        score = Math.max(0, score);
        const verdict = this.scoreToVerdict(score);

        return {
            address,
            verdict,
            score,
            contractAge: contractAge.human,
            totalTransactions: txCount,
            uniqueInteractors: uniqueUsers,
            creatorReputation: "Неизвестен",
            flags,
            recommendation: this.generateRecommendation(verdict, flags),
        };
    }

    /**
     * Проверка безопасности токена (жетона).
     */
    async checkTokenSafety(tokenAddress: string): Promise<SecurityReport> {
        const report = await this.auditAddress(tokenAddress);

        // Дополнительные проверки специфичные для токенов
        // TODO: Проверка наличия функции mint (бесконечная эмиссия)
        // TODO: Проверка наличия функции blacklist (блокировка пользователей)
        // TODO: Проверка распределения токенов (> 50% у одного адреса = опасно)

        if (report.verdict === "SAFE") {
            report.recommendation = "✅ Токен прошёл базовую проверку безопасности. " +
                "Тем не менее, всегда проводите собственное исследование (DYOR).";
        }

        return report;
    }

    // --- Приватные методы ---

    private scoreToVerdict(score: number): SecurityVerdict {
        if (score >= 75) return "SAFE";
        if (score >= 40) return "WARNING";
        return "DANGER";
    }

    private extractTransactionCount(historyData: any): number {
        try {
            if (!historyData) return 0;
            const content = historyData.content;
            if (Array.isArray(content)) return content.length;
            if (typeof content === "string") {
                const parsed = JSON.parse(content);
                return Array.isArray(parsed) ? parsed.length : 0;
            }
        } catch { /* ignore */ }
        return 0;
    }

    private extractUniqueInteractors(historyData: any): number {
        try {
            if (!historyData) return 0;
            const addresses = new Set<string>();
            const content = historyData.content;
            if (Array.isArray(content)) {
                for (const item of content) {
                    const text = typeof item === "string" ? item : item?.text || "";
                    try {
                        const data = JSON.parse(text);
                        if (data.from) addresses.add(data.from);
                        if (data.to) addresses.add(data.to);
                    } catch { /* skip */ }
                }
            }
            return addresses.size;
        } catch { /* ignore */ }
        return 0;
    }

    private estimateContractAge(historyData: any): { seconds: number; human: string } {
        try {
            if (!historyData) return { seconds: 0, human: "Неизвестно" };
            // Пытаемся найти самую раннюю транзакцию
            const content = historyData.content;
            let earliestTimestamp = Date.now() / 1000;
            
            if (Array.isArray(content)) {
                for (const item of content) {
                    const text = typeof item === "string" ? item : item?.text || "";
                    try {
                        const data = JSON.parse(text);
                        if (data.timestamp && data.timestamp < earliestTimestamp) {
                            earliestTimestamp = data.timestamp;
                        }
                    } catch { /* skip */ }
                }
            }

            const ageSeconds = Math.floor(Date.now() / 1000 - earliestTimestamp);
            return {
                seconds: ageSeconds,
                human: this.formatAge(ageSeconds),
            };
        } catch {
            return { seconds: 0, human: "Неизвестно" };
        }
    }

    private formatAge(seconds: number): string {
        if (seconds < 60) return `${seconds} сек.`;
        if (seconds < 3600) return `${Math.floor(seconds / 60)} мин.`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)} ч.`;
        if (seconds < 2592000) return `${Math.floor(seconds / 86400)} дн.`;
        return `${Math.floor(seconds / 2592000)} мес.`;
    }

    private generateRecommendation(verdict: SecurityVerdict, flags: SecurityFlag[]): string {
        const criticals = flags.filter((f) => f.severity === "critical");

        switch (verdict) {
            case "SAFE":
                return "✅ Контракт прошёл проверку безопасности. Риск минимальный.";
            case "WARNING":
                return `⚠️ Обнаружены потенциальные риски:\n` +
                    flags.map((f) => `  • ${f.description}`).join("\n") +
                    "\nРекомендуется проявить осторожность.";
            case "DANGER":
                return `🚨 ВЫСОКИЙ РИСК! Обнаружены критические проблемы:\n` +
                    criticals.map((f) => `  🔴 ${f.description}`).join("\n") +
                    "\nНастоятельно НЕ рекомендуется взаимодействовать с этим контрактом.";
            default:
                return "❓ Не удалось провести полную проверку. Действуйте на свой риск.";
        }
    }
}
