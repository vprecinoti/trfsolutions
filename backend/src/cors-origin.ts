type Callback = (err: Error | null, allow?: boolean) => void;

/**
 * Origens aceitas pelo CORS: frontend (FRONTEND_URL, separado por vírgula),
 * localhost de desenvolvimento e a origem do próprio backend — a página de
 * cancelamento de inscrição é servida por ele e faz POST para ele mesmo, e o
 * navegador sempre envia o cabeçalho Origin em POST.
 */
export function montarOrigensPermitidas(
  env: Record<string, string | undefined>,
): string[] {
  const origens = [
    ...(env.FRONTEND_URL || '').split(','),
    'http://localhost:3000',
  ]
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  if (env.BACKEND_PUBLIC_URL) {
    try {
      origens.push(new URL(env.BACKEND_PUBLIC_URL).origin);
    } catch {
      // BACKEND_PUBLIC_URL inválida: ignora
    }
  }
  return origens;
}

export function verificarOrigem(permitidas: string[]) {
  return (origin: string | undefined, callback: Callback): void => {
    // Permite requests sem origin (mobile apps, Postman, one-click de e-mail etc.)
    if (!origin) return callback(null, true);

    let normalizada: string;
    try {
      normalizada = new URL(origin).origin;
    } catch {
      return callback(new Error('Invalid CORS origin'));
    }

    if (permitidas.includes(normalizada)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  };
}
