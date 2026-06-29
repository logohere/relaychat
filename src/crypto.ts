import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { EncryptedEnvelope } from './types.js';

const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

export function createRoomKey(): string {
  return randomBytes(KEY_BYTES).toString('base64url');
}

export function createTopic(): string {
  return `relaychat-${randomBytes(18).toString('base64url').toLowerCase()}`;
}

function decodeKey(key: string): Buffer {
  const decoded = Buffer.from(key, 'base64url');
  if (decoded.length !== KEY_BYTES) {
    throw new Error('Invalid room key');
  }
  return decoded;
}

export function encryptJson(value: unknown, key: string): EncryptedEnvelope {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', decodeKey(key), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    iv: iv.toString('base64url'),
    data: Buffer.concat([ciphertext, tag]).toString('base64url'),
  };
}

export function decryptJson<T>(envelope: EncryptedEnvelope, key: string): T {
  if (envelope.v !== 1) {
    throw new Error('Unsupported envelope version');
  }

  const raw = Buffer.from(envelope.data, 'base64url');
  if (raw.length <= TAG_BYTES) {
    throw new Error('Invalid envelope data');
  }

  const ciphertext = raw.subarray(0, raw.length - TAG_BYTES);
  const tag = raw.subarray(raw.length - TAG_BYTES);
  const decipher = createDecipheriv(
    'aes-256-gcm',
    decodeKey(key),
    Buffer.from(envelope.iv, 'base64url'),
  );
  decipher.setAuthTag(tag);

  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');

  return JSON.parse(plaintext) as T;
}
