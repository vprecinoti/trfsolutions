/**
 * O Node 18 (usado no Railway) não tem `crypto` como global; o
 * @nestjs/schedule chama `crypto.randomUUID()` ao registrar os crons e a
 * aplicação cai na inicialização. Este arquivo precisa ser o primeiro import.
 */
import { webcrypto } from 'crypto';

if (!(globalThis as { crypto?: unknown }).crypto) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
    writable: true,
  });
}
