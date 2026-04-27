/**
 * x402 Protocol — Микроплатежи "Pay-per-Query".
 * 
 * Протокол x402 позволяет агентам платить за доступ к платным API
 * (аналитика, аудит, данные рынка) без подписок и регистрации.
 * 
 * Механика:
 *   1. Агент отправляет HTTP-запрос к API
 *   2. Сервер возвращает 402 Payment Required + детали оплаты
 *   3. Агент автоматически платит через TON и повторяет запрос
 *   4. Сервер предоставляет данные
 * 
 * Бюджет микроплатежей ограничен дневным лимитом для защиты пользователя.
 */

export interface PaymentRequest {
    amount: string;          // Сумма в нанотонах
    recipient: string;       // Адрес получателя оплаты
    description: string;     // За что платим
    serviceUrl: string;      // URL сервиса
    paymentId: string;       // Уникальный ID платежа
}

export interface X402Config {
    maxDailySpend: string;   // Максимальная дневная трата на микроплатежи (нанотоны)
    autoPayThreshold: string; // Автоматически оплачивать если сумма меньше этого порога
    enabled: boolean;
}

const DEFAULT_CONFIG: X402Config = {
    maxDailySpend: "1000000000",     // 1 TON в день максимум
    autoPayThreshold: "50000000",     // Автооплата до 0.05 TON
    enabled: true,
};

export class X402Handler {
    private config: X402Config;
    private dailySpent: bigint = 0n;
    private lastResetDay: number = 0;

    constructor(config?: Partial<X402Config>) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Обработка ответа 402 от внешнего API.
     * Возвращает true если платёж можно выполнить автоматически.
     */
    canAutoPay(request: PaymentRequest): {
        allowed: boolean;
        reason: string;
    } {
        if (!this.config.enabled) {
            return { allowed: false, reason: "x402 микроплатежи отключены" };
        }

        this.resetDailyIfNeeded();

        const amount = BigInt(request.amount);
        const maxDaily = BigInt(this.config.maxDailySpend);
        const autoThreshold = BigInt(this.config.autoPayThreshold);

        // Проверка дневного лимита
        if (this.dailySpent + amount > maxDaily) {
            return {
                allowed: false,
                reason: `Дневной лимит микроплатежей исчерпан (${this.formatTon(this.dailySpent)} / ${this.formatTon(maxDaily)} TON)`,
            };
        }

        // Проверка порога автооплаты
        if (amount > autoThreshold) {
            return {
                allowed: false,
                reason: `Сумма ${this.formatTon(amount)} TON превышает порог автооплаты (${this.formatTon(autoThreshold)} TON). Требуется подтверждение.`,
            };
        }

        return { allowed: true, reason: "OK" };
    }

    /**
     * Зарегистрировать выполненный платёж.
     */
    recordPayment(amount: string): void {
        this.resetDailyIfNeeded();
        this.dailySpent += BigInt(amount);
    }

    /**
     * Получить статистику расходов.
     */
    getStats(): {
        dailySpent: string;
        dailyLimit: string;
        dailyRemaining: string;
        autoPayThreshold: string;
    } {
        this.resetDailyIfNeeded();
        const maxDaily = BigInt(this.config.maxDailySpend);
        const remaining = maxDaily > this.dailySpent ? maxDaily - this.dailySpent : 0n;

        return {
            dailySpent: this.formatTon(this.dailySpent),
            dailyLimit: this.formatTon(maxDaily),
            dailyRemaining: this.formatTon(remaining),
            autoPayThreshold: this.formatTon(BigInt(this.config.autoPayThreshold)),
        };
    }

    /**
     * Выполнить запрос с поддержкой x402.
     * Если сервер вернёт 402 — автоматически оплатит и повторит запрос.
     */
    async fetchWithPayment(
        url: string,
        options?: RequestInit
    ): Promise<{ data: any; paid: boolean; paymentAmount?: string }> {
        // Первый запрос
        const response = await fetch(url, options);

        if (response.status !== 402) {
            return {
                data: await response.json(),
                paid: false,
            };
        }

        // Парсим требование оплаты из заголовков
        const paymentRequest = this.parsePaymentRequired(response);
        if (!paymentRequest) {
            throw new Error("x402: Невозможно распарсить требование оплаты");
        }

        // Проверяем, можно ли платить автоматически
        const check = this.canAutoPay(paymentRequest);
        if (!check.allowed) {
            throw new Error(`x402: ${check.reason}`);
        }

        // TODO: Выполнить оплату через MCP
        // const mcp = getTonMcpClient();
        // await mcp.callTool("transfer_ton", {
        //     to: paymentRequest.recipient,
        //     amount: paymentRequest.amount,
        //     comment: `x402:${paymentRequest.paymentId}`,
        // });

        this.recordPayment(paymentRequest.amount);

        // Повторный запрос с proof-of-payment
        const retryResponse = await fetch(url, {
            ...options,
            headers: {
                ...options?.headers,
                "X-Payment-Id": paymentRequest.paymentId,
                "X-Payment-Proof": "ton-tx-hash-placeholder", // TODO: реальный хеш
            },
        });

        return {
            data: await retryResponse.json(),
            paid: true,
            paymentAmount: this.formatTon(BigInt(paymentRequest.amount)),
        };
    }

    // --- Приватные методы ---

    private parsePaymentRequired(response: Response): PaymentRequest | null {
        try {
            const amount = response.headers.get("X-Payment-Amount");
            const recipient = response.headers.get("X-Payment-Recipient");
            const paymentId = response.headers.get("X-Payment-Id");

            if (!amount || !recipient) return null;

            return {
                amount,
                recipient,
                description: response.headers.get("X-Payment-Description") || "API access",
                serviceUrl: response.url,
                paymentId: paymentId || `x402_${Date.now()}`,
            };
        } catch {
            return null;
        }
    }

    private resetDailyIfNeeded(): void {
        const today = Math.floor(Date.now() / 86400000);
        if (this.lastResetDay !== today) {
            this.dailySpent = 0n;
            this.lastResetDay = today;
        }
    }

    private formatTon(nanotons: bigint): string {
        const whole = nanotons / 1_000_000_000n;
        const frac = nanotons % 1_000_000_000n;
        if (frac === 0n) return `${whole} TON`;
        const fracStr = frac.toString().padStart(9, "0").replace(/0+$/, "");
        return `${whole}.${fracStr} TON`;
    }
}
