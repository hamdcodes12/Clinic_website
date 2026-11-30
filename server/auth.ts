import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
  createHmac,
} from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${((await scrypt(password, salt, 64)) as Buffer).toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(':');
  const computed = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(key, 'hex');
  return computed.length === expected.length && timingSafeEqual(computed, expected);
}
export function token() {
  return randomBytes(32).toString('hex');
}
export function digest(value: string) {
  return (
    process.env.SESSION_SECRET
      ? createHmac('sha256', process.env.SESSION_SECRET)
      : createHash('sha256')
  )
    .update(value)
    .digest('hex');
}
