import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, stored) {
  if (/^\$2[aby]\$\d{2}\$/.test(String(stored))) {
    try { return bcrypt.compareSync(password, stored); } catch { return false; }
  }
  if (/^\$2y\$\d{2}\$/.test(String(stored))) {
    try { return bcrypt.compareSync(password, stored.replace(/^\$2y\$/, '$2b$')); } catch { return false; }
  }
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
