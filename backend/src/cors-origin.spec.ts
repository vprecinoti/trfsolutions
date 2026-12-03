import { montarOrigensPermitidas, verificarOrigem } from './cors-origin';

function checar(origem: string | undefined, permitidas: string[]) {
  return new Promise<{ erro: Error | null; permitido?: boolean }>((resolve) =>
    verificarOrigem(permitidas)(origem, (erro, permitido) =>
      resolve({ erro, permitido }),
    ),
  );
}

describe('montarOrigensPermitidas', () => {
  it('inclui frontend, localhost e a origem do próprio backend (POST do descadastro)', () => {
    const origens = montarOrigensPermitidas({
      FRONTEND_URL: 'https://app.trf.com.br/, https://outro.com',
      BACKEND_PUBLIC_URL: 'https://api.trf.com.br/algum/prefixo',
    });

    expect(origens).toEqual(
      expect.arrayContaining([
        'https://app.trf.com.br',
        'https://outro.com',
        'http://localhost:3000',
        'https://api.trf.com.br',
      ]),
    );
  });

  it('ignora BACKEND_PUBLIC_URL ausente ou inválida', () => {
    expect(montarOrigensPermitidas({ BACKEND_PUBLIC_URL: 'lixo' })).toEqual([
      'http://localhost:3000',
    ]);
    expect(montarOrigensPermitidas({})).toEqual(['http://localhost:3000']);
  });
});

describe('verificarOrigem', () => {
  const permitidas = ['https://app.trf.com.br', 'https://api.trf.com.br'];

  it('aceita requisições sem Origin e origens permitidas (inclusive a do backend)', async () => {
    expect((await checar(undefined, permitidas)).permitido).toBe(true);
    expect((await checar('https://api.trf.com.br', permitidas)).permitido).toBe(true);
  });

  it('rejeita origem desconhecida ou inválida', async () => {
    expect((await checar('https://evil.com', permitidas)).erro).toBeInstanceOf(Error);
    expect((await checar('nao-e-url', permitidas)).erro).toBeInstanceOf(Error);
  });
});
