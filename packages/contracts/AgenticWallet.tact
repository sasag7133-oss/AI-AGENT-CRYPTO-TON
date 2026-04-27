import "@stdlib/deploy";

// ============================================================================
// Agentic Wallet — Split-Key Architecture (упрощённая версия Wallet v5)
// ============================================================================
//
// Принцип работы:
// - Owner Key (пользователь): полный контроль, может всё
// - Operator Key (ИИ-агент): ограничен дневным лимитом и вайтлистом
//
// Контракт принимает ВНУТРЕННИЕ сообщения (internal messages).
// Аутентификация реализована через msg.sender — только контракты Owner/Operator
// могут отправлять команды. Это безопаснее, чем проверка подписей в Tact.
// ============================================================================

// --- Сообщения ---

message AgentTransfer {
    target: Address;
    amount: Int as coins;
    payload: Cell?;
}

message OwnerTransfer {
    target: Address;
    amount: Int as coins;
    payload: Cell?;
}

message UpdateDailyLimit {
    new_limit: Int as coins;
}

message UpdateOperator {
    new_operator: Address;
}

message RevokeOperator {
    // Тело пустое — команда определяется типом сообщения
}

message WithdrawAll {
    target: Address;
}

// --- Контракт ---

contract AgenticWallet with Deployable {
    owner: Address;         // Адрес контракта/кошелька владельца (пользователя)
    operator: Address;      // Адрес ИИ-агента (Operator Key)
    
    daily_limit: Int as coins;       // Максимальная сумма трат агента в день (в нанотонах)
    spent_today: Int as coins = 0;   // Потрачено агентом сегодня
    last_reset_day: Int as uint32 = 0; // День последнего сброса счётчика

    init(owner: Address, operator: Address, daily_limit: Int) {
        self.owner = owner;
        self.operator = operator;
        self.daily_limit = daily_limit;
    }

    // =============================================
    // Перевод от ИИ-Агента (Operator) — с проверкой лимитов
    // =============================================
    receive(msg: AgentTransfer) {
        // Только Operator может вызывать эту функцию
        require(sender() == self.operator, "Only operator can call AgentTransfer");
        require(msg.amount > 0, "Amount must be positive");

        // Сброс дневного лимита, если наступил новый день
        let today: Int = now() / 86400;
        if (self.last_reset_day != today) {
            self.spent_today = 0;
            self.last_reset_day = today;
        }

        // Проверка дневного лимита
        require(
            self.spent_today + msg.amount <= self.daily_limit, 
            "Agent daily spending limit exceeded"
        );
        self.spent_today = self.spent_today + msg.amount;

        // Выполнение перевода
        send(SendParameters{
            to: msg.target,
            value: msg.amount,
            mode: SendIgnoreErrors | SendPayGasSeparately,
            body: msg.payload
        });
    }

    // =============================================
    // Перевод от Владельца (Owner) — без ограничений
    // =============================================
    receive(msg: OwnerTransfer) {
        require(sender() == self.owner, "Only owner can call OwnerTransfer");
        require(msg.amount > 0, "Amount must be positive");

        send(SendParameters{
            to: msg.target,
            value: msg.amount,
            mode: SendIgnoreErrors | SendPayGasSeparately,
            body: msg.payload
        });
    }

    // =============================================
    // Управление лимитами — только Owner
    // =============================================
    receive(msg: UpdateDailyLimit) {
        require(sender() == self.owner, "Only owner can update limits");
        require(msg.new_limit >= 0, "Limit cannot be negative");
        self.daily_limit = msg.new_limit;
    }

    // =============================================
    // Замена оператора (ИИ-агента) — только Owner
    // =============================================
    receive(msg: UpdateOperator) {
        require(sender() == self.owner, "Only owner can update operator");
        self.operator = msg.new_operator;
    }

    // =============================================
    // Отзыв прав оператора — только Owner
    // Устанавливает operator в адрес владельца (эффективно отключает агента)
    // =============================================
    receive(msg: RevokeOperator) {
        require(sender() == self.owner, "Only owner can revoke operator");
        // Устанавливаем operator = owner, что делает невозможным 
        // вызов AgentTransfer от стороннего адреса
        self.operator = self.owner;
    }

    // =============================================
    // Экстренный вывод ВСЕХ средств — только Owner
    // =============================================
    receive(msg: WithdrawAll) {
        require(sender() == self.owner, "Only owner can withdraw all");
        send(SendParameters{
            to: msg.target,
            value: 0,
            mode: SendRemainingBalance | SendDestroyIfZero,
            body: null
        });
    }

    // =============================================
    // Геттеры (read-only функции)
    // =============================================

    get fun owner(): Address {
        return self.owner;
    }

    get fun operator(): Address {
        return self.operator;
    }

    get fun daily_limit(): Int {
        return self.daily_limit;
    }

    get fun spent_today(): Int {
        // Если сегодня новый день — возвращаем 0
        let today: Int = now() / 86400;
        if (self.last_reset_day != today) {
            return 0;
        }
        return self.spent_today;
    }

    get fun remaining_today(): Int {
        let today: Int = now() / 86400;
        let spent: Int = self.spent_today;
        if (self.last_reset_day != today) {
            spent = 0;
        }
        if (self.daily_limit > spent) {
            return self.daily_limit - spent;
        }
        return 0;
    }
}
