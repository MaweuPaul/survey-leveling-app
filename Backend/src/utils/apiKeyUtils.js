import crypto from 'crypto';

/**
 * Utility class for generating, encrypting, and decrypting API keys.
 * Uses AES-256-GCM for authenticated encryption.
 */
export class ApiKeyUtils {
  /**
   * Generate a plaintext API key with a type prefix and random hex string.
   * Format: `{prefix}_{timestamp_base36}_{random_hex}`
   *
   * @param {string} [type='LIMITED'] - 'LIMITED' or 'UNLIMITED'
   * @returns {string} plaintext API key
   */
  static generateKey(type = 'LIMITED') {
    try {
      const timestamp = Date.now().toString(36);
      const random = crypto.randomBytes(16).toString('hex');
      const prefix = type.toUpperCase() === 'UNLIMITED' ? 'uk' : 'lk';

      return `${prefix}_${timestamp}_${random}`;
    } catch (error) {
      console.error('Key generation error:', error);
      throw new Error('Failed to generate API key');
    }
  }

  /**
   * Encrypt a plaintext API key using AES-256-GCM.
   * The encryption key is derived from API_KEY_SECRET via SHA-256.
   *
   * @param {string} apiKey - plaintext API key to encrypt
   * @returns {{ encrypted: string, iv: string, authTag: string }} hex-encoded encrypted data
   */
  static encryptKey(apiKey) {
    try {
      if (!process.env.API_KEY_SECRET) {
        throw new Error('API_KEY_SECRET environment variable is not set');
      }

      // Derive a 32-byte key from the env secret
      const hash = crypto.createHash('sha256');
      hash.update(process.env.API_KEY_SECRET);
      const key = hash.digest();

      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

      const encrypted = Buffer.concat([
        cipher.update(apiKey, 'utf8'),
        cipher.final(),
      ]);

      const authTag = cipher.getAuthTag();

      return {
        encrypted: encrypted.toString('hex'),
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
      };
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt API key');
    }
  }

  /**
   * Decrypt an encrypted API key using AES-256-GCM.
   * Returns null if decryption fails (invalid key, tampered data, etc).
   *
   * @param {string} encryptedKey - hex-encoded encrypted key
   * @param {string} iv - hex-encoded initialization vector
   * @param {string} authTag - hex-encoded GCM authentication tag
   * @returns {string|null} plaintext API key, or null on failure
   */
  static decryptKey(encryptedKey, iv, authTag) {
    try {
      if (!process.env.API_KEY_SECRET) {
        throw new Error('API_KEY_SECRET environment variable is not set');
      }

      const hash = crypto.createHash('sha256');
      hash.update(process.env.API_KEY_SECRET);
      const key = hash.digest();

      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        key,
        Buffer.from(iv, 'hex')
      );

      decipher.setAuthTag(Buffer.from(authTag, 'hex'));

      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedKey, 'hex')),
        decipher.final(),
      ]);

      return decrypted.toString('utf8');
    } catch (error) {
      console.error('Decryption error:', error);
      return null;
    }
  }
}
