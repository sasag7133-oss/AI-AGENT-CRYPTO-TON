import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

/**
 * TonMcpClient — клиент для подключения к @ton/mcp серверу через stdio.
 * 
 * @ton/mcp предоставляет инструменты: transfer_ton, transfer_jetton, 
 * get_wallet_balance, get_transaction_history, get_swap_quote, 
 * resolve_domain, reverse_resolve и др.
 * 
 * Клиент использует lazy initialization — подключение происходит только 
 * при первом вызове, а не при импорте модуля.
 */
export class TonMcpClient {
    private client: Client | null = null;
    private transport: StdioClientTransport | null = null;
    private isConnected = false;
    private mnemonic: string;

    constructor(mnemonic: string) {
        if (!mnemonic || mnemonic.trim().length === 0) {
            throw new Error("OPERATOR_MNEMONIC is required to initialize TonMcpClient");
        }
        this.mnemonic = mnemonic;
    }

    /**
     * Подключение к @ton/mcp серверу.
     * Безопасно для повторного вызова — если уже подключен, ничего не делает.
     */
    public async connect(): Promise<void> {
        if (this.isConnected && this.client) {
            return;
        }

        this.client = new Client(
            {
                name: "ton-ai-agent",
                version: "1.0.0",
            },
            {
                capabilities: {},
            }
        );

        // npx.cmd на Windows, npx на Linux/Mac
        const command = process.platform === "win32" ? "npx.cmd" : "npx";

        this.transport = new StdioClientTransport({
            command,
            args: ["-y", "@ton/mcp"],
            env: {
                // Передаём PATH для корректной работы npx
                PATH: process.env.PATH || "",
                // Мнемоника оператора (ИИ-агента) для подписи транзакций
                MNEMONIC: this.mnemonic,
                // Опционально: сеть (mainnet/testnet)
                NETWORK: process.env.TON_NETWORK || "testnet",
            },
        });

        try {
            await this.client.connect(this.transport);
            this.isConnected = true;
            console.log("[MCP] Connected to @ton/mcp server successfully.");
        } catch (error) {
            this.isConnected = false;
            this.client = null;
            this.transport = null;
            console.error("[MCP] Failed to connect to TON MCP server:", error);
            throw error;
        }
    }

    /**
     * Получить список всех доступных инструментов от @ton/mcp.
     * Возвращает JSON-схемы, описывающие каждый инструмент.
     */
    public async getAvailableTools() {
        await this.ensureConnected();
        try {
            const response = await this.client!.listTools();
            return response.tools;
        } catch (error) {
            console.error("[MCP] Error fetching tools:", error);
            return [];
        }
    }

    /**
     * Вызов конкретного инструмента @ton/mcp.
     * 
     * Примеры вызовов:
     *   callTool("get_wallet_balance", { address: "EQ..." })
     *   callTool("transfer_ton", { to: "EQ...", amount: "1000000000" })
     *   callTool("get_swap_quote", { from: "TON", to: "USDT", amount: "1" })
     */
    public async callTool(name: string, args: Record<string, unknown>) {
        await this.ensureConnected();
        try {
            const result = await this.client!.callTool({
                name,
                arguments: args,
            });
            return result;
        } catch (error) {
            console.error(`[MCP] Error calling tool "${name}":`, error);
            throw error;
        }
    }

    /**
     * Корректное отключение от MCP сервера.
     * Завершает дочерний процесс npx @ton/mcp.
     */
    public async disconnect(): Promise<void> {
        if (this.client && this.isConnected) {
            try {
                await this.client.close();
                console.log("[MCP] Disconnected from @ton/mcp server.");
            } catch (error) {
                console.error("[MCP] Error during disconnect:", error);
            }
        }
        this.isConnected = false;
        this.client = null;
        this.transport = null;
    }

    /**
     * Гарантирует подключение перед вызовом любого инструмента.
     */
    private async ensureConnected(): Promise<void> {
        if (!this.isConnected || !this.client) {
            await this.connect();
        }
    }
}

/**
 * Фабрика для создания TonMcpClient.
 * НЕ создаём синглтон при импорте — это позволяет загрузить .env перед созданием.
 */
let _instance: TonMcpClient | null = null;

export function getTonMcpClient(mnemonic?: string): TonMcpClient {
    if (!_instance) {
        const m = mnemonic || process.env.OPERATOR_MNEMONIC || "";
        if (!m) {
            throw new Error(
                "OPERATOR_MNEMONIC not set. Set it in .env or pass to getTonMcpClient()."
            );
        }
        _instance = new TonMcpClient(m);
    }
    return _instance;
}
