import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 64;
const KEY_LENGTH = 32;

/**
 * Derives a key from the encryption key using PBKDF2
 */
function deriveKey(key: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(key, salt, 100000, KEY_LENGTH, 'sha256');
}

/**
 * Encrypts text using AES-256-GCM
 * @param text - The text to encrypt
 * @param encryptionKey - The encryption key (should be stored securely, e.g., in environment variables)
 * @returns Encrypted string in format: salt:iv:authTag:encryptedData (all base64 encoded)
 * @throws Error if encryption fails
 */
export function encrypt(text: string, encryptionKey?: string): string {
  try {
    const key = encryptionKey || process.env.ENCRYPTION_KEY;
    
    if (!key) {
      throw new Error('Encryption key is required');
    }

    if (!text) {
      throw new Error('Text to encrypt cannot be empty');
    }

    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Derive key from password
    const derivedKey = deriveKey(key, salt);
    
    // Create cipher
    const cipher = crypto.createCipheriv(ALGORITHM, derivedKey, iv);
    
    // Encrypt the text
    let encrypted = cipher.update(text, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    
    // Get auth tag
    const authTag = cipher.getAuthTag();
    
    // Combine salt, iv, authTag, and encrypted data
    return `${salt.toString('base64')}:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Encryption failed: ${error.message}`);
    }
    throw new Error('Encryption failed: Unknown error');
  }
}

/**
 * Decrypts text that was encrypted using the encrypt function
 * @param encryptedText - The encrypted text in format: salt:iv:authTag:encryptedData
 * @param encryptionKey - The encryption key used for encryption
 * @returns Decrypted string
 * @throws Error if decryption fails
 */
export function decrypt(encryptedText: string, encryptionKey?: string): string {
  try {
    const key = encryptionKey || process.env.ENCRYPTION_KEY;
    
    if (!key) {
      throw new Error('Encryption key is required');
    }

    if (!encryptedText) {
      throw new Error('Encrypted text cannot be empty');
    }

    // Split the encrypted text into components
    const parts = encryptedText.split(':');
    
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted text format');
    }

    const [saltBase64, ivBase64, authTagBase64, encryptedData] = parts;
    
    // Convert from base64
    const salt = Buffer.from(saltBase64, 'base64');
    const iv = Buffer.from(ivBase64, 'base64');
    const authTag = Buffer.from(authTagBase64, 'base64');
    
    // Derive key from password
    const derivedKey = deriveKey(key, salt);
    
    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, derivedKey, iv);
    decipher.setAuthTag(authTag);
    
    // Decrypt the text
    let decrypted = decipher.update(encryptedData, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Decryption failed: ${error.message}`);
    }
    throw new Error('Decryption failed: Unknown error');
  }
}
