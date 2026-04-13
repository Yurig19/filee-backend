import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

const CODE_LENGTH = 6;
const CODE_SECRET = process.env.CODE_SECRET as string;

/**
 * Executes generateCode.
 * @param length Input parameter for generateCode.
 * @returns The result of generateCode.
 */
export const generateCode = (length = CODE_LENGTH): string => {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return randomInt(min, max).toString();
};

/**
 * Executes hashCode.
 * @param code Input parameter for hashCode.
 * @returns The result of hashCode.
 */
export const hashCode = (code: string): string => {
  return createHmac('sha256', CODE_SECRET).update(code).digest('hex');
};

/**
 * Executes verifyCode.
 * @param code Input parameter for verifyCode.
 * @param storedHash Input parameter for verifyCode.
 * @returns The result of verifyCode.
 */
export const verifyCode = (code: string, storedHash: string): boolean => {
  const incomingHash = hashCode(code);

  const a = Buffer.from(incomingHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');

  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
};
