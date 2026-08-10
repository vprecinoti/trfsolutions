import { PrismaService } from './prisma.service';

describe('PrismaService.withTransientRetry', () => {
  let prisma: PrismaService;

  beforeEach(() => {
    jest.useFakeTimers();
    prisma = new PrismaService();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('repete uma operacao quando o Neon encerra a conexao', async () => {
    const operation = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce({ code: 'P1017' })
      .mockResolvedValueOnce('ok');

    const resultPromise = prisma.withTransientRetry(operation, 'test', 2);
    await jest.advanceTimersByTimeAsync(250);

    await expect(resultPromise).resolves.toBe('ok');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('nao repete erros funcionais', async () => {
    const operation = jest.fn<Promise<string>, []>().mockRejectedValue({
      code: 'P2002',
    });

    await expect(
      prisma.withTransientRetry(operation, 'test', 3),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
