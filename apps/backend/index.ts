import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { AgentOrchestrator, PendingAction, ChatMessage } from "./agent/orchestrator";
import { PluginManager } from "./plugins/manager";
import { getTonMcpClient } from "./mcp/client";

// Загрузка переменных окружения ДО инициализации чего-либо
dotenv.config();

const app = express();

// CORS для Telegram Mini App (фронтенд может быть на другом домене)
app.use(cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"],
    credentials: true,
}));

app.use(express.json());

const PORT = process.env.PORT || 3001;

// ============================================================================
// Инициализация модулей
// ============================================================================

const orchestrator = new AgentOrchestrator(
    process.env.OPENAI_API_KEY || "",
    process.env.LLM_MODEL || "gpt-4o-mini"
);

const pluginManager = new PluginManager();

// Хранилище pending actions (в продакшене — Redis/БД)
const pendingActions = new Map<string, PendingAction>();

// ============================================================================
// Health Check
// ============================================================================
app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        service: "ton-ai-agent-backend",
        timestamp: new Date().toISOString(),
        plugins: pluginManager.getAll().map((p) => p.name),
    });
});

// ============================================================================
// Получить список MCP-инструментов
// ============================================================================
app.get("/api/tools", async (_req, res) => {
    try {
        const mcpClient = getTonMcpClient();
        const tools = await mcpClient.getAvailableTools();
        res.json({ tools });
    } catch (error) {
        console.error("[API] Error fetching tools:", error);
        res.status(500).json({ error: "Failed to fetch MCP tools" });
    }
});

// ============================================================================
// Получить capabilities всех плагинов
// ============================================================================
app.get("/api/plugins", (_req, res) => {
    res.json({
        plugins: pluginManager.getAllCapabilities(),
    });
});

// ============================================================================
// Основной чат — обработка запросов через ReAct оркестратор
// ============================================================================
app.post("/api/chat", async (req, res) => {
    try {
        const { message, conversationHistory, userId } = req.body;

        if (!message || typeof message !== "string") {
            return res.status(400).json({ error: "Message is required and must be a string" });
        }

        // userId для идентификации сессии (из Telegram initData)
        const uid = userId || "anonymous";

        // Преобразуем историю в типизированный формат
        const history: ChatMessage[] = [];
        if (Array.isArray(conversationHistory)) {
            for (const msg of conversationHistory) {
                if (msg.role && msg.content) {
                    history.push({
                        role: msg.role as "user" | "assistant",
                        content: msg.content,
                    });
                }
            }
        }

        // Вызов ReAct оркестратора
        const result = await orchestrator.processMessage(message, history, uid);

        // Если есть pending action — сохраняем для подтверждения
        if (result.pendingAction) {
            const actionId = `action_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            pendingActions.set(actionId, result.pendingAction);

            // Автоочистка через 5 минут
            setTimeout(() => pendingActions.delete(actionId), 5 * 60 * 1000);

            return res.json({
                response: result.message,
                toolsUsed: result.toolsUsed,
                riskLevel: result.riskLevel,
                requiresConfirmation: true,
                actionId,
                pendingAction: {
                    description: result.pendingAction.description,
                    estimatedCost: result.pendingAction.estimatedCost,
                    riskLevel: result.pendingAction.riskLevel,
                },
            });
        }

        res.json({
            response: result.message,
            toolsUsed: result.toolsUsed,
            riskLevel: result.riskLevel,
            requiresConfirmation: false,
        });
    } catch (error: any) {
        console.error("[API] Chat error:", error?.message || error);
        res.status(500).json({
            error: "Internal Server Error",
            details: process.env.NODE_ENV === "development" ? error?.message : undefined,
        });
    }
});

// ============================================================================
// Подтверждение операции пользователем (из TMA)
// ============================================================================
app.post("/api/confirm", async (req, res) => {
    try {
        const { actionId } = req.body;

        if (!actionId || typeof actionId !== "string") {
            return res.status(400).json({ error: "actionId is required" });
        }

        const action = pendingActions.get(actionId);
        if (!action) {
            return res.status(404).json({
                error: "Action not found or expired",
                message: "Срок действия операции истёк. Пожалуйста, повторите запрос.",
            });
        }

        // Удаляем из pending
        pendingActions.delete(actionId);

        // Выполняем через оркестратор
        const result = await orchestrator.executeConfirmedAction(action);

        res.json({
            success: result.success,
            message: result.message,
            result: result.result,
        });
    } catch (error: any) {
        console.error("[API] Confirm error:", error?.message || error);
        res.status(500).json({ error: "Failed to execute confirmed action" });
    }
});

// ============================================================================
// Отмена операции
// ============================================================================
app.post("/api/cancel", (req, res) => {
    const { actionId } = req.body;

    if (actionId && pendingActions.has(actionId)) {
        pendingActions.delete(actionId);
        res.json({ success: true, message: "Операция отменена." });
    } else {
        res.status(404).json({ error: "Action not found" });
    }
});

// ============================================================================
// Запуск сервера
// ============================================================================
app.listen(PORT, () => {
    console.log(`\n🤖 TON AI Agent Backend is running on http://localhost:${PORT}`);
    console.log(`📋 Health:   http://localhost:${PORT}/api/health`);
    console.log(`🔧 Tools:    http://localhost:${PORT}/api/tools`);
    console.log(`🧩 Plugins:  http://localhost:${PORT}/api/plugins`);
    console.log(`💬 Chat:     POST http://localhost:${PORT}/api/chat`);
    console.log(`✅ Confirm:  POST http://localhost:${PORT}/api/confirm`);
    console.log(`❌ Cancel:   POST http://localhost:${PORT}/api/cancel\n`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
    console.log("[Server] Shutting down gracefully...");
    try {
        const mcpClient = getTonMcpClient();
        await mcpClient.disconnect();
    } catch { /* ignore */ }
    process.exit(0);
});

process.on("SIGINT", async () => {
    console.log("[Server] Interrupted, shutting down...");
    try {
        const mcpClient = getTonMcpClient();
        await mcpClient.disconnect();
    } catch { /* ignore */ }
    process.exit(0);
});
