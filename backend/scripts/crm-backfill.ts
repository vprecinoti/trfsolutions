/**
 * Carga inicial: sincroniza com o Resend todos os leads ainda não sincronizados.
 * Repete até não haver mais progresso. Requer RESEND_FULL_API_KEY e DATABASE_URL.
 * Uso (a partir de backend/): npx ts-node scripts/crm-backfill.ts
 */
import '../src/polyfills';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { CrmSyncJob } from '../src/crm/crm-sync.job';

async function main() {
  // O contexto do AppModule registra os crons; no script eles ficam desligados.
  process.env.CRM_JOBS_ENABLED = 'false';
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const job = app.get(CrmSyncJob);
    let total = { ok: 0, ignorados: 0, erros: 0 };

    for (;;) {
      const r = await job.executar(100);
      total = {
        ok: total.ok + r.ok,
        ignorados: total.ignorados + r.ignorados,
        erros: total.erros + r.erros,
      };
      console.log(`Rodada: ${r.ok} ok, ${r.ignorados} ignorados, ${r.erros} erros`);
      // Sem progresso (nada novo sincronizado/ignorado): terminou ou só há erros.
      if (r.ok + r.ignorados === 0) break;
    }

    console.log(
      `Concluído: ${total.ok} sincronizados, ${total.ignorados} ignorados, ${total.erros} erros`,
    );
    if (total.erros > 0) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
