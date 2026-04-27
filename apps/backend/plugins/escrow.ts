import { AgentPlugin, PluginCapability } from "./manager";

/**
 * EscrowPlugin — Плагин для создания эскроу-контрактов.
 * 
 * Сценарии использования:
 *   1. Групповой сбор средств в чате (покупка подарка, оплата счёта)
 *   2. Безопасная P2P сделка (товар/услуга за крипту)
 *   3. Условный перевод (release при выполнении условия)
 * 
 * Архитектура:
 *   - Агент создаёт эскроу-контракт на TON через MCP
 *   - Средства блокируются на контракте
 *   - Release только при согласии обеих сторон или по таймауту
 *   - Арбитраж через ИИ-агента или третью сторону
 */

export type EscrowStatus = "CREATED" | "FUNDED" | "RELEASED" | "DISPUTED" | "REFUNDED" | "EXPIRED";

export interface EscrowDeal {
    id: string;
    creator: string;           // Адрес создателя сделки
    counterparty: string;      // Адрес второй стороны
    amount: string;            // Сумма в нанотонах
    description: string;       // Описание сделки
    status: EscrowStatus;
    createdAt: number;         // timestamp
    expiresAt: number;         // timestamp (автоматический refund)
    contractAddress?: string;  // Адрес эскроу-контракта в TON
}

export interface GroupCollection {
    id: string;
    organizer: string;         // Кто организовал сбор
    title: string;             // "Подарок Маше на ДР"
    targetAmount: string;      // Целевая сумма
    collectedAmount: string;   // Собрано
    participants: GroupParticipant[];
    status: "COLLECTING" | "COMPLETE" | "CANCELLED";
    deadline: number;          // timestamp
}

export interface GroupParticipant {
    address: string;
    name?: string;             // Telegram имя
    amount: string;            // Сколько внёс
    paidAt?: number;
}

export class EscrowPlugin implements AgentPlugin {
    name = "plugin-escrow";
    description = "Эскроу-контракты: безопасные P2P сделки и групповые сборы средств в Telegram-чатах";

    // In-memory хранилище (в продакшене — БД)
    private deals = new Map<string, EscrowDeal>();
    private collections = new Map<string, GroupCollection>();

    getCapabilities(): PluginCapability[] {
        return [
            {
                name: "create_escrow",
                description: "Создать эскроу-сделку между двумя сторонами",
                parameters: {
                    counterparty: { type: "string", description: "Адрес второй стороны", required: true },
                    amount: { type: "string", description: "Сумма сделки в TON", required: true },
                    description: { type: "string", description: "Описание сделки", required: true },
                    expiresInHours: { type: "number", description: "Срок действия в часах (по умолчанию 72)", required: false },
                },
            },
            {
                name: "create_group_collection",
                description: "Создать групповой сбор средств (сплит счёта, подарок и т.д.)",
                parameters: {
                    title: { type: "string", description: "Название сбора", required: true },
                    targetAmount: { type: "string", description: "Целевая сумма в TON", required: true },
                    deadlineHours: { type: "number", description: "Дедлайн в часах", required: false },
                },
            },
            {
                name: "get_escrow_status",
                description: "Проверить статус эскроу-сделки или группового сбора",
                parameters: {
                    dealId: { type: "string", description: "ID сделки", required: true },
                },
            },
        ];
    }

    /**
     * Создание новой эскроу-сделки.
     */
    createEscrow(
        creator: string,
        counterparty: string,
        amount: string,
        description: string,
        expiresInHours: number = 72
    ): EscrowDeal {
        const deal: EscrowDeal = {
            id: `esc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            creator,
            counterparty,
            amount,
            description,
            status: "CREATED",
            createdAt: Date.now(),
            expiresAt: Date.now() + expiresInHours * 60 * 60 * 1000,
        };

        this.deals.set(deal.id, deal);

        // TODO: Деплой реального эскроу-контракта в TON через MCP
        // const mcp = getTonMcpClient();
        // deal.contractAddress = await mcp.callTool("deploy_escrow", {...});

        return deal;
    }

    /**
     * Создание группового сбора.
     */
    createGroupCollection(
        organizer: string,
        title: string,
        targetAmount: string,
        deadlineHours: number = 48
    ): GroupCollection {
        const collection: GroupCollection = {
            id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            organizer,
            title,
            targetAmount,
            collectedAmount: "0",
            participants: [],
            status: "COLLECTING",
            deadline: Date.now() + deadlineHours * 60 * 60 * 1000,
        };

        this.collections.set(collection.id, collection);
        return collection;
    }

    /**
     * Добавление участника в групповой сбор.
     */
    addParticipant(
        collectionId: string,
        participant: GroupParticipant
    ): GroupCollection | null {
        const collection = this.collections.get(collectionId);
        if (!collection || collection.status !== "COLLECTING") return null;

        collection.participants.push(participant);

        // Пересчёт суммы
        const total = collection.participants.reduce(
            (sum, p) => sum + BigInt(p.amount),
            0n
        );
        collection.collectedAmount = total.toString();

        // Проверка достижения цели
        if (total >= BigInt(collection.targetAmount)) {
            collection.status = "COMPLETE";
        }

        this.collections.set(collectionId, collection);
        return collection;
    }

    /**
     * Получение статуса сделки или сбора.
     */
    getStatus(id: string): EscrowDeal | GroupCollection | null {
        return this.deals.get(id) || this.collections.get(id) || null;
    }

    /**
     * Подтверждение и выпуск средств из эскроу.
     */
    releaseFunds(dealId: string, releasedBy: string): EscrowDeal | null {
        const deal = this.deals.get(dealId);
        if (!deal || deal.status !== "FUNDED") return null;

        // Только создатель может подтвердить release
        if (deal.creator !== releasedBy) return null;

        deal.status = "RELEASED";
        this.deals.set(dealId, deal);

        // TODO: Вызов MCP для перевода средств с эскроу-контракта

        return deal;
    }
}
