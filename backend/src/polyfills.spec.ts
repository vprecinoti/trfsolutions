describe('polyfills', () => {
  it('define crypto global (Node 18 não tem) para o @nestjs/schedule', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    // Simula o Node 18: sem crypto global.
    delete (globalThis as { crypto?: unknown }).crypto;
    expect((globalThis as { crypto?: unknown }).crypto).toBeUndefined();

    try {
      jest.isolateModules(() => {
        require('./polyfills');
      });

      const c = (globalThis as { crypto?: { randomUUID(): string } }).crypto;
      expect(typeof c?.randomUUID()).toBe('string');
    } finally {
      if (original) Object.defineProperty(globalThis, 'crypto', original);
    }
  });

  it('não sobrescreve o crypto global quando já existe', () => {
    const antes = (globalThis as { crypto?: unknown }).crypto;
    jest.isolateModules(() => {
      require('./polyfills');
    });
    expect((globalThis as { crypto?: unknown }).crypto).toBe(antes);
  });
});
