import crypto from 'crypto';

export class ApiKeyUtils {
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

  static encryptKey(apiKey) {
    try {
      if (!process.env.API_KEY_SECRET) {
        throw new Error('API_KEY_SECRET environment variable is not set');
      }

      // Generate a 32-byte key from the environment variable
      const hash = crypto.createHash('sha256');
      hash.update(process.env.API_KEY_SECRET);
      const key = hash.digest();

      // Generate initialization vector
      const iv = crypto.randomBytes(16);

      // Create cipher
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

      // Encrypt
      const encrypted = Buffer.concat([
        cipher.update(apiKey, 'utf8'),
        cipher.final(),
      ]);

      // Get auth tag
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

  static decryptKey(encryptedKey, iv, authTag) {
    try {
      if (!process.env.API_KEY_SECRET) {
        throw new Error('API_KEY_SECRET environment variable is not set');
      }

      // Generate the same 32-byte key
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
