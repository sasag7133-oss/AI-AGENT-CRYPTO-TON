import { OpenAI } from "openai";
import { getTonMcpClient } from "../mcp/client";
import { RiskAssessor, RiskLevel } from "../risk/assessor";

/**
 * AgentOrchestrator — Когнитивное ядро ИИ-агента.
 * 
 * Реализует цикл ReAct (Reasoning + Acting):
 *   1. Sense  — получение запроса пользователя
 *   2. Think  — LLM анализирует интент и планирует действия
 *   3. Act    — вызов MCP-инструментов через function calling
 *   4. Observe — анализ результатов инструментов
 *   5. Reflect — формирование финального ответа
 * 
 * Оркестратор поддерживает многошаговые цепочки:
 *   Пользователь: "Переложи USDT в лучший стейкинг"
 *   → Think: нужно 1) получить баланс, 2) найти пулы, 3) сравнить APY, 4) подготовить tx
 *   → Act: вызов get_wallet_balance → get_swap_quote → ...
 *   → Reflect: "Я нашел пул X с 5.2% APY. Подтвердите перевод?"
 */

// Максимальное количество итераций ReAct цикла (защита от зацикливания)
const MAX_REACT_ITERATIONS = 5;

// Максимальное количество сообщений в истории для контекстного окна
const MAX_HISTORY_LENGTH = 20;

export interface ChatMessage {
    role: "user" | "assistant" | "system";
    content: string;
}

export interface AgentResponse {
    message: string;           // Текстовый ответ пользователю
    toolsUsed: string[];       // Какие MCP-инструменты были вызваны
    riskLevel: RiskLevel;      // Уровень риска последней операции
    requiresConfirmation: boolean; // Требуется ли подтверждение от пользователя
    pendingAction?: PendingAction; // Действие, ожидающее подтверждения
}

export interface PendingAction {
    toolName: string;
    args: Record<string, unknown>;
    description: string;       // Человекочитаемое описание
    estimatedCost: string;     // Ориентировочная стоимость
    riskLevel: RiskLevel;
}

// Системный промпт определяет "личность" и правила поведения агента
const SYSTEM_PROMPT = `Ты — автономный ИИ-агент «TON Steward» для управления криптоактивами в сети The Open Network (TON).
Ты интегрирован в Telegram Mini App и работаешь как персональный цифровой банкир для пользователя.

## Твои возможности (через MCP-инструменты):
- Проверка баланса кошелька (get_wallet_balance)
- Перевод TON (transfer_ton) и жетонов (transfer_jetton)
- Получение котировок обмена (get_swap_quote)
- История транзакций (get_transaction_history)
- Разрешение .ton доменов (resolve_domain, reverse_resolve)

## Правила поведения:
1. ВСЕГДА отвечай на русском языке
2. ПЕРЕД выполнением любой транзакции — сначала покажи детали и запроси подтверждение
3. Объясняй свои действия простым, понятным языком (целевая аудитория 35-54 года)
4. Предупреждай о рисках, но не пугай без причины
5. При анализе токенов — проверяй ликвидность и историю контракта
6. Никогда не запрашивай мнемонику или приватный ключ у пользователя
7. Если не уверен — лучше переспроси, чем выполнить неверное действие
8. Форматируй числа понятно: 1.5 TON, а не 1500000000 нанотонов

## Формат ответа при выполнении транзакций:
Перед исполнением транзакции ОБЯЗАТЕЛЬНО покажи:
- Что будет сделано
- Сумму
- Получателя
- Примерную комиссию сети
- Уровень риска (Низкий / Средний / Высокий)
И спроси: "Подтверждаете операцию?"`;

export class AgentOrchestrator {
    private openai: OpenAI;
    private riskAssessor: RiskAssessor;
    private model: string;

    constructor(openaiApiKey: string, model: string = "gpt-4o-mini") {
        this.openai = new OpenAI({ apiKey: openaiApiKey });
        this.riskAssessor = new RiskAssessor();
        this.model = model;
    }

    /**
     * Основной метод — обработка сообщения пользователя.
     * Реализует полный цикл ReAct.
     */
    public async processMessage(
        userMessage: string,
        conversationHistory: ChatMessage[] = [],
        userId: string
    ): Promise<AgentResponse> {
        const toolsUsed: string[] = [];
        let riskLevel: RiskLevel = "low";
        let requiresConfirmation = false;
        let pendingAction: PendingAction | undefined;

        // 1. SENSE — подготовка контекста
        const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
            { role: "system", content: SYSTEM_PROMPT },
        ];

        // Добавляем историю (ограниченную по размеру)
        const recentHistory = conversationHistory.slice(-MAX_HISTORY_LENGTH);
        for (const msg of recentHistory) {
            messages.push({ role: msg.role, content: msg.content });
        }
        messages.push({ role: "user", content: userMessage });

        // Получаем описания MCP-инструментов для function calling
        const mcpTools = await this.getMcpToolDefinitions();

        // 2-4. THINK → ACT → OBSERVE (цикл ReAct)
        let iteration = 0;
        let currentMessages = [...messages];

        while (iteration < MAX_REACT_ITERATIONS) {
            iteration++;

            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: currentMessages,
                tools: mcpTools.length > 0 ? mcpTools : undefined,
                tool_choice: mcpTools.length > 0 ? "auto" : undefined,
                temperature: 0.3, // Низкая температура для предсказуемости финансовых операций
            });

            const assistantMessage = completion.choices[0]?.message;
            if (!assistantMessage) break;

            // Если LLM НЕ вызывает инструменты — это финальный ответ (REFLECT)
            if (!assistantMessage.tool_calls || assistantMessage.tool_calls.length === 0) {
                return {
                    message: assistantMessage.content || "Не удалось сформировать ответ.",
                    toolsUsed,
                    riskLevel,
                    requiresConfirmation,
                    pendingAction,
                };
            }

            // ACT — вызов инструментов
            currentMessages.push(assistantMessage as any);

            for (const toolCall of assistantMessage.tool_calls) {
                if (toolCall.type !== "function") continue;

                const fn = (toolCall as any).function as { name: string; arguments: string };
                const toolName = fn.name;
                let toolArgs: Record<string, unknown>;

                try {
                    toolArgs = JSON.parse(fn.arguments);
                } catch {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: JSON.stringify({ error: "Invalid JSON arguments" }),
                    });
                    continue;
                }

                toolsUsed.push(toolName);

                // Оценка риска перед вызовом инструмента
                const assessment = this.riskAssessor.assess(toolName, toolArgs);
                if (assessment.level === "high" || assessment.level === "medium") {
                    riskLevel = assessment.level;
                }

                // Для опасных операций — НЕ выполняем, а возвращаем запрос на подтверждение
                if (assessment.requiresApproval) {
                    requiresConfirmation = true;
                    pendingAction = {
                        toolName,
                        args: toolArgs,
                        description: assessment.description,
                        estimatedCost: assessment.estimatedCost,
                        riskLevel: assessment.level,
                    };

                    // Сообщаем LLM, что нужно подтверждение
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: JSON.stringify({
                            status: "REQUIRES_USER_CONFIRMATION",
                            description: assessment.description,
                            risk_level: assessment.level,
                        }),
                    });
                    continue;
                }

                // OBSERVE — выполнение инструмента и получение результата
                try {
                    const mcpClient = getTonMcpClient();
                    const result = await mcpClient.callTool(toolName, toolArgs);
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: JSON.stringify(result),
                    });
                } catch (error: any) {
                    currentMessages.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: JSON.stringify({
                            error: `Ошибка выполнения ${toolName}: ${error?.message || error}`,
                        }),
                    });
                }
            }
        }

        // Если достигнут лимит итераций
        return {
            message: "Агент выполнил максимальное количество шагов анализа. Пожалуйста, уточните ваш запрос.",
            toolsUsed,
            riskLevel,
            requiresConfirmation: false,
        };
    }

    /**
     * Подтверждение и выполнение отложенного действия.
     * Вызывается после того, как пользователь нажал "Подтвердить" в TMA.
     */
    public async executeConfirmedAction(action: PendingAction): Promise<{
        success: boolean;
        result: any;
        message: string;
    }> {
        try {
            const mcpClient = getTonMcpClient();
            const result = await mcpClient.callTool(action.toolName, action.args);

            return {
                success: true,
                result,
                message: `✅ Операция выполнена успешно: ${action.description}`,
            };
        } catch (error: any) {
            return {
                success: false,
                result: null,
                message: `❌ Ошибка выполнения: ${error?.message || error}`,
            };
        }
    }

    /**
     * Получить определения MCP-инструментов в формате OpenAI function calling.
     */
    private async getMcpToolDefinitions(): Promise<OpenAI.Chat.ChatCompletionTool[]> {
        try {
            const mcpClient = getTonMcpClient();
            const tools = await mcpClient.getAvailableTools();

            return tools.map((tool) => ({
                type: "function" as const,
                function: {
                    name: tool.name,
                    description: tool.description || "",
                    parameters: (tool.inputSchema as any) || { type: "object", properties: {} },
                },
            }));
        } catch {
            console.warn("[Orchestrator] MCP tools not available");
            return [];
        }
    }
}
