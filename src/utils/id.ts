/**
 * Generates a reliable unique identifier using Web Crypto when available,
 * with a timestamp + random hexadecimal fallback.
 */
export function generateId(): string {
  const cryptoObj = globalThis.crypto as { randomUUID?: () => string } | undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }

  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  const extraPart = Math.random().toString(36).slice(2, 6);
  return `${timestamp}-${randomPart}-${extraPart}`;
}
