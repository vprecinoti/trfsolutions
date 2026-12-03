/**
 * Carga única: preenche a data de nascimento dos clientes a partir dos
 * formulários já finalizados.
 * Simulação (não grava): npx ts-node scripts/preencher-nascimentos.ts
 * Gravando:              npx ts-node scripts/preencher-nascimentos.ts --aplicar
 * Requer DATABASE_URL. Não sobrescreve datas já preenchidas.
 */
import '../src/polyfills';
import { PrismaClient } from '@prisma/client';
import { preencherNascimentos } from '../src/crm/backfill-nascimento';

async function main() {
  const aplicar = process.argv.includes('--aplicar');
  const prisma = new PrismaClient();
  try {
    const r = await preencherNascimentos(prisma, { aplicar });
    console.log(aplicar ? 'APLICADO' : 'SIMULAÇÃO (nada foi gravado)');
    console.log(`Clientes sem data com formulário: ${r.candidatos}`);
    console.log(`  com data válida no formulário: ${r.comData}`);
    console.log(`  sem data / data inválida:      ${r.semData}`);
    if (aplicar)
      console.log(`  atualizados:                   ${r.atualizados}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
