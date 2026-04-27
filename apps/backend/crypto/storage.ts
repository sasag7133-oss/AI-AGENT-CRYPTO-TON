import crypto from "crypto";
import fs from "fs";
import path from "path";

/**
 * SecureStorage — зашифрованное хранилище на основе AES-256-GCM.
 * 
 * Используется для хранения мнемонических фраз (Operator Keys) ИИ-агента.
 * 
 * Безопасность:
 * - AES-256-GCM обеспечивает шифрование + аутентификацию (AEAD)
 * - Случайная соль для каждого экземпляра хранилища (генерируется при первом запуске)
 * - scrypt для деривации ключа из пароля (устойчивость к brute-force)
 * - Случайный IV для каждой операции шифрования
 * - Файл хранилища содержит только зашифрованные данные
 * 
 * В Production заменить на AWS KMS, HashiCorp Vault, Intel TDX или HSM.
 */

const ALGORITHM = "aes-256-gcm" as const;
const IV_LENGTH = 12;        // NIST рекомендация для GCM: 96 бит
const SCRYPT_KEY_LENGTH = 32; // 256 бит для AES-256
const SCRYPT_COST = 16384;   // N параметр scrypt (2^14)
const SCRYPT_BLOCK_SIZE = 8; // r параметр
const SCRYPT_PARALLELISM = 1; // p параметр

interface StorageData {
    salt: string;     // Hex-encoded, уникальная для каждого файла хранилища
    keys: Record<string, string>; // userId -> зашифрованная мнемоника
}

export class SecureStorage {
    private masterKey: Buffer;
    private storagePath: string;

    /**
     * @param password - Мастер-пароль (минимум 16 символов). 
     *                   Берётся из переменной окружения STORAGE_MASTER_PASSWORD.
     * @param storagePath - Путь к файлу хранилища (по умолчанию ./data/secure_storage.enc)
     */
    constructor(password: string, storagePath?: string) {
        if (!password || password.length < 16) {
            throw new Error(
                "Master password must be at least 16 characters long. " +
                "Set STORAGE_MASTER_PASSWORD in your .env file."
            );
        }

        this.storagePath = storagePath || path.join(process.cwd(), "data", "secure_storage.enc");
        
        // Убедимся, что директория существует
        const dir = path.dirname(this.storagePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Получаем или создаем соль
        const salt = this.getOrCreateSalt();
        
        // scrypt деривация ключа из пароля с уникальной солью
        this.masterKey = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH, {
            N: SCRYPT_COST,
            r: SCRYPT_BLOCK_SIZE,
            p: SCRYPT_PARALLELISM,
        });
    }

    /**
     * Шифрование текста.
     * Формат вывода: iv_hex:authTag_hex:ciphertext_hex
     */
    public encrypt(plaintext: string): string {
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, this.masterKey, iv);

        let encrypted = cipher.update(plaintext, "utf8", "hex");
        encrypted += cipher.final("hex");
        const authTag = cipher.getAuthTag();

        return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
    }

    /**
     * Дешифрование текста.
     */
    public decrypt(encryptedData: string): string {
        const parts = encryptedData.split(":");
        if (parts.length !== 3) {
            throw new Error("Invalid encrypted data format. Expected iv:authTag:ciphertext");
        }

        const iv = Buffer.from(parts[0]!, "hex");
        const authTag = Buffer.from(parts[1]!, "hex");
        const ciphertext = parts[2]!;

        const decipher = crypto.createDecipheriv(ALGORITHM, this.masterKey, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(ciphertext, "hex", "utf8");
        decrypted += decipher.final("utf8");

        return decrypted;
    }

    /**
     * Сохранить зашифрованную мнемонику для пользователя.
     * Не логирует userId для предотвращения утечки данных.
     */
    public saveKey(userId: string, mnemonic: string): void {
        const data = this.readStorage();
        data.keys[userId] = this.encrypt(mnemonic);
        this.writeStorage(data);
    }

    /**
     * Получить дешифрованную мнемонику пользователя.
     */
    public getKey(userId: string): string | null {
        const data = this.readStorage();
        const encrypted = data.keys[userId];
        if (!encrypted) return null;

        try {
            return this.decrypt(encrypted);
        } catch {
            console.error("[SecureStorage] Failed to decrypt key — possible data corruption or wrong password.");
            return null;
        }
    }

    /**
     * Удалить ключ пользователя.
     */
    public deleteKey(userId: string): boolean {
        const data = this.readStorage();
        if (!(userId in data.keys)) return false;
        
        delete data.keys[userId];
        this.writeStorage(data);
        return true;
    }

    /**
     * Проверить, есть ли ключ для пользователя.
     */
    public hasKey(userId: string): boolean {
        const data = this.readStorage();
        return userId in data.keys;
    }

    // --- Приватные методы ---

    /**
     * Получить или создать случайную соль для хранилища.
     * Соль генерируется один раз при создании файла и хранится внутри него.
     */
    private getOrCreateSalt(): Buffer {
        if (fs.existsSync(this.storagePath)) {
            try {
                const raw = fs.readFileSync(this.storagePath, "utf8");
                const data: StorageData = JSON.parse(raw);
                if (data.salt) {
                    return Buffer.from(data.salt, "hex");
                }
            } catch {
                // Файл поврежден — создадим новый
            }
        }

        // Генерируем новую случайную соль
        const salt = crypto.randomBytes(32);
        const newData: StorageData = {
            salt: salt.toString("hex"),
            keys: {},
        };
        this.writeStorageRaw(newData);
        return salt;
    }

    private readStorage(): StorageData {
        if (!fs.existsSync(this.storagePath)) {
            const salt = crypto.randomBytes(32);
            const data: StorageData = { salt: salt.toString("hex"), keys: {} };
            this.writeStorageRaw(data);
            return data;
        }

        try {
            const raw = fs.readFileSync(this.storagePath, "utf8");
            return JSON.parse(raw) as StorageData;
        } catch {
            throw new Error("[SecureStorage] Storage file is corrupted.");
        }
    }

    private writeStorage(data: StorageData): void {
        this.writeStorageRaw(data);
    }

    private writeStorageRaw(data: StorageData): void {
        const dir = path.dirname(this.storagePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        // Атомарная запись: пишем во временный файл, потом переименовываем
        const tmpPath = this.storagePath + ".tmp";
        fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
        fs.renameSync(tmpPath, this.storagePath);
    }
}
