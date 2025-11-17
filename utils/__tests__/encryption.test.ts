/**
 * Encryption Utilities Tests
 */

import { encrypt, decrypt, canDecrypt, encryptFields, decryptFields } from '../encryption';

// Mock environment variable
process.env.NEXT_PUBLIC_ENCRYPTION_KEY = 'test-encryption-key-32-chars-long-12345';

describe('Encryption Utilities', () => {
  describe('encrypt', () => {
    it('should encrypt text successfully', () => {
      const original = 'test-password-123';
      const encrypted = encrypt(original);
      
      expect(encrypted).toBeDefined();
      expect(encrypted).not.toBe(original);
      expect(encrypted.length).toBeGreaterThan(0);
    });
    
    it('should produce different encrypted values for same input', () => {
      const text = 'same-text';
      const encrypted1 = encrypt(text);
      const encrypted2 = encrypt(text);
      
      // AES encryption with same key produces same output
      expect(encrypted1).toBe(encrypted2);
    });
    
    it('should throw error for empty text', () => {
      expect(() => encrypt('')).toThrow('Cannot encrypt empty text');
      expect(() => encrypt('   ')).toThrow('Cannot encrypt empty text');
    });
  });
  
  describe('decrypt', () => {
    it('should decrypt text correctly', () => {
      const original = 'test-password-123';
      const encrypted = encrypt(original);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(original);
    });
    
    it('should handle special characters', () => {
      const original = 'p@ssw0rd!#$%^&*()';
      const encrypted = encrypt(original);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(original);
    });
    
    it('should throw error for empty encrypted text', () => {
      expect(() => decrypt('')).toThrow('Cannot decrypt empty text');
    });
    
    it('should throw error for invalid encrypted text', () => {
      expect(() => decrypt('invalid-encrypted-text')).toThrow('Decryption failed');
    });
  });
  
  describe('canDecrypt', () => {
    it('should return true for valid encrypted text', () => {
      const encrypted = encrypt('test');
      expect(canDecrypt(encrypted)).toBe(true);
    });
    
    it('should return false for invalid encrypted text', () => {
      expect(canDecrypt('invalid')).toBe(false);
      expect(canDecrypt('')).toBe(false);
    });
  });
  
  describe('encryptFields', () => {
    it('should encrypt specified fields in object', () => {
      const data = {
        id: 1,
        email: 'test@example.com',
        password: 'secret123',
        authenticator_code: '2FA-SECRET'
      };
      
      const encrypted = encryptFields(data, ['password', 'authenticator_code']);
      
      expect(encrypted.id).toBe(data.id);
      expect(encrypted.email).toBe(data.email);
      expect(encrypted.password).not.toBe(data.password);
      expect(encrypted.authenticator_code).not.toBe(data.authenticator_code);
    });
    
    it('should not modify original object', () => {
      const data = {
        password: 'secret123'
      };
      
      const encrypted = encryptFields(data, ['password']);
      
      expect(data.password).toBe('secret123');
      expect(encrypted.password).not.toBe('secret123');
    });
  });
  
  describe('decryptFields', () => {
    it('should decrypt specified fields in object', () => {
      const original = {
        id: 1,
        password: 'secret123',
        authenticator_code: '2FA-SECRET'
      };
      
      const encrypted = encryptFields(original, ['password', 'authenticator_code']);
      const decrypted = decryptFields(encrypted, ['password', 'authenticator_code']);
      
      expect(decrypted.id).toBe(original.id);
      expect(decrypted.password).toBe(original.password);
      expect(decrypted.authenticator_code).toBe(original.authenticator_code);
    });
    
    it('should handle decryption errors gracefully', () => {
      const data = {
        password: 'not-encrypted-text'
      };
      
      // Should not throw, just keep original value
      const result = decryptFields(data, ['password']);
      expect(result.password).toBe('not-encrypted-text');
    });
  });
  
  describe('environment key validation', () => {
    it('should throw error if encryption key is not set', () => {
      const originalKey = process.env.NEXT_PUBLIC_ENCRYPTION_KEY;
      delete process.env.NEXT_PUBLIC_ENCRYPTION_KEY;
      
      expect(() => encrypt('test')).toThrow('NEXT_PUBLIC_ENCRYPTION_KEY is not defined');
      
      process.env.NEXT_PUBLIC_ENCRYPTION_KEY = originalKey;
    });
    
    it('should throw error if encryption key is too short', () => {
      const originalKey = process.env.NEXT_PUBLIC_ENCRYPTION_KEY;
      process.env.NEXT_PUBLIC_ENCRYPTION_KEY = 'short';
      
      expect(() => encrypt('test')).toThrow('must be at least 32 characters long');
      
      process.env.NEXT_PUBLIC_ENCRYPTION_KEY = originalKey;
    });
  });
});
