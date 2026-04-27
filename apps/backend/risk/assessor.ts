/**
 * RiskAssessor — Система динамической оценки рисков транзакций.
 * 
 * Формула из Implementation Plan:
 *   Risk_Index = (Asset_Value × Contract_Complexity) / (Receiver_Reputation × Frequency)
 * 
 * Уровни:
 *   LOW    — автономное исполнение (уведомление постфактум)
 *   MEDIUM — мягкое подтверждение (кнопка в TMA)
 *   HIGH   — строгое подтверждение (FaceID/TouchID)
 */

export type RiskLevel = "low" | "medium" | "high";

export interface RiskAssessment {
    level: RiskLevel;
    score: number;            // 0-100
    requiresApproval: boolean;
    description: string;      // Человекочитаемое описание действия
    estimatedCost: string;    // Примерная стоимость операции
    reasons: string[];        // Почему такой уровень риска
}

// Инструменты, которые только ЧИТАЮТ данные (безопасны)
const READ_ONLY_TOOLS = new Set([
    "get_wallet_balance",
    "get_transaction_history",
    "get_swap_quote",
    "resolve_domain",
    "reverse_resolve",
    "get_jetton_info",
    "get_nft_info",
]);

// Инструменты, которые ПИШУТ в блокчейн (потенциально опасны)
const WRITE_TOOLS = new Set([
    "transfer_ton",
    "transfer_jetton",
    "transfer_nft",
    "execute_swap",
    "deploy_contract",
]);

// Пороговые значения (в нанотонах, 1 TON = 1_000_000_000)
const THRESHOLDS = {
    LOW_RISK_MAX_NANOTONS: 5_000_000_000n,       // 5 TON — автономно
    MEDIUM_RISK_MAX_NANOTONS: 50_000_000_000n,    // 50 TON — мягкое подтверждение
    // Выше 50 TON — строгое подтверждение
};

export class RiskAssessor {
    /**
     * Оценить риск вызова конкретного инструмента с аргументами.
     */
    public assess(toolName: string, args: Record<string, unknown>): RiskAssessment {
        const reasons: string[] = [];
        let score = 0;

        // === 1. Тип инструмента ===
        if (READ_ONLY_TOOLS.has(toolName)) {
            return {
                level: "low",
                score: 0,
                requiresApproval: false,
                description: this.describeAction(toolName, args),
                estimatedCost: "0 TON (только чтение)",
                reasons: ["Операция только для чтения, не изменяет баланс"],
            };
        }

        if (!WRITE_TOOLS.has(toolName)) {
            // Неизвестный инструмент — считаем средним риском
            return {
                level: "medium",
                score: 50,
                requiresApproval: true,
                description: `Неизвестная операция: ${toolName}`,
                estimatedCost: "Неизвестно",
                reasons: ["Инструмент не входит в список проверенных"],
            };
        }

        // === 2. Оценка суммы ===
        const amount = this.extractAmount(args);
        if (amount !== null) {
            const amountBigInt = BigInt(amount);

            if (amountBigInt <= THRESHOLDS.LOW_RISK_MAX_NANOTONS) {
                score += 10;
                reasons.push(`Сумма <= 5 TON — малый перевод`);
            } else if (amountBigInt <= THRESHOLDS.MEDIUM_RISK_MAX_NANOTONS) {
                score += 40;
                reasons.push(`Сумма 5-50 TON — средний перевод`);
            } else {
                score += 80;
                reasons.push(`Сумма > 50 TON — крупный перевод`);
            }
        } else {
            score += 30;
            reasons.push("Не удалось определить сумму перевода");
        }

        // === 3. Тип операции ===
        if (toolName === "transfer_nft") {
            score += 20;
            reasons.push("Перевод NFT — необратимая операция");
        }
        if (toolName === "deploy_contract") {
            score += 30;
            reasons.push("Деплой контракта — сложная операция");
        }
        if (toolName === "execute_swap") {
            score += 10;
            reasons.push("Обмен токенов — возможно проскальзывание (slippage)");
        }

        // === 4. Проверка получателя ===
        const to = (args.to || args.recipient || args.address) as string | undefined;
        if (to && !this.isKnownAddress(to)) {
            score += 15;
            reasons.push("Получатель не входит в список проверенных адресов");
        }

        // === 5. Определение уровня ===
        const level = this.scoreToLevel(score);
        const requiresApproval = level !== "low";

        return {
            level,
            score: Math.min(score, 100),
            requiresApproval,
            description: this.describeAction(toolName, args),
            estimatedCost: this.estimateCost(toolName, args),
            reasons,
        };
    }

    /**
     * Преобразование числового скора в уровень риска.
     */
    private scoreToLevel(score: number): RiskLevel {
        if (score <= 25) return "low";
        if (score <= 60) return "medium";
        return "high";
    }

    /**
     * Извлечение суммы из аргументов инструмента.
     * Разные инструменты используют разные имена полей.
     */
    private extractAmount(args: Record<string, unknown>): string | null {
        const amountField = args.amount || args.value || args.transferAmount;
        if (amountField !== undefined && amountField !== null) {
            return String(amountField);
        }
        return null;
    }

    /**
     * Проверка адреса по белому списку (известные контракты DEX, стейкинг пулов и т.д.)
     * В продакшене здесь будет запрос к БД проверенных адресов.
     */
    private isKnownAddress(_address: string): boolean {
        // TODO: Интеграция с реестром ERC-8004 и внутренней БД
        // На данном этапе все адреса считаются неизвестными
        return false;
    }

    /**
     * Формирование человекочитаемого описания действия.
     */
    private describeAction(toolName: string, args: Record<string, unknown>): string {
        const to = (args.to || args.recipient || args.address || "неизвестный адрес") as string;
        const amount = this.extractAmount(args);

        switch (toolName) {
            case "transfer_ton": {
                const tonAmount = amount ? this.formatNanotons(amount) : "?";
                return `Перевод ${tonAmount} TON на адрес ${this.shortenAddress(to)}`;
            }
            case "transfer_jetton": {
                const jetton = (args.jetton || args.token || "жетон") as string;
                return `Перевод ${amount || "?"} ${jetton} на адрес ${this.shortenAddress(to)}`;
            }
            case "transfer_nft": {
                const nft = (args.nftAddress || args.nft || "NFT") as string;
                return `Перевод NFT ${this.shortenAddress(nft)} на адрес ${this.shortenAddress(to)}`;
            }
            case "execute_swap": {
                const from = (args.from || "?") as string;
                const toToken = (args.to || "?") as string;
                return `Обмен ${amount || "?"} ${from} → ${toToken}`;
            }
            case "deploy_contract":
                return "Развертывание нового смарт-контракта";
            default:
                return `Операция: ${toolName}`;
        }
    }

    /**
     * Оценка стоимости операции (включая комиссию сети).
     */
    private estimateCost(toolName: string, args: Record<string, unknown>): string {
        const amount = this.extractAmount(args);
        const networkFee = "~0.005 TON";

        if (!amount) return `Комиссия сети: ${networkFee}`;

        switch (toolName) {
            case "transfer_ton":
                return `${this.formatNanotons(amount)} TON + комиссия ${networkFee}`;
            case "transfer_jetton":
                return `Жетоны + комиссия ~0.05 TON`;
            case "execute_swap":
                return `${amount} + комиссия DEX ~0.3% + сеть ${networkFee}`;
            default:
                return `Комиссия сети: ${networkFee}`;
        }
    }

    /**
     * Форматирование нанотонов в TON.
     */
    private formatNanotons(nanotons: string): string {
        try {
            const n = BigInt(nanotons);
            const whole = n / 1_000_000_000n;
            const frac = n % 1_000_000_000n;
            if (frac === 0n) return whole.toString();
            const fracStr = frac.toString().padStart(9, "0").replace(/0+$/, "");
            return `${whole}.${fracStr}`;
        } catch {
            return nanotons; // Если не удалось — возвращаем как есть
        }
    }

    /**
     * Сокращение адреса для отображения пользователю.
     */
    private shortenAddress(address: string): string {
        if (address.length <= 12) return address;
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }
}
