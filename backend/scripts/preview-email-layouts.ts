/**
 * Gera HTMLs de exemplo dos layouts de marketing (claro e azul) em
 * docs/email-previews/ para o dono aprovar o visual.
 * Uso: npx ts-node scripts/preview-email-layouts.ts (a partir de backend/)
 */
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { bloco, type TemaEmail } from '../src/email/templates/marketing/blocos';
import { aniversarioTemplate } from '../src/email/templates/marketing/aniversario.template';
import { newsletterTemplate } from '../src/email/templates/marketing/newsletter.template';

const saida = join(__dirname, '..', '..', 'docs', 'email-previews');
mkdirSync(saida, { recursive: true });

// Prévia: mostra o botão do Instagram com um link de exemplo (o real vem de
// MARKETING_INSTAGRAM_URL em produção).
process.env.MARKETING_INSTAGRAM_URL ??= 'https://www.instagram.com/';

const temas: TemaEmail[] = ['claro', 'azul'];

// Nas prévias locais, aponta as logos para frontend/public (sem depender da internet).
const localizar = (html: string) =>
  html.replace('https://app.trfsolutions.com.br/', '../../frontend/public/');

for (const tema of temas) {
  const aniversario = aniversarioTemplate({
    nome: 'Maria Silva',
    tema,
    linkDescadastro: '#',
  });
  writeFileSync(
    join(saida, `aniversario-${tema}.html`),
    localizar(aniversario.html),
  );

  const newsletter = newsletterTemplate({
    assunto: 'Novidades de dezembro na TRF',
    tema,
    linkDescadastro: '#',
    blocos: [
      bloco.titulo('Novidades de dezembro', tema),
      bloco.texto(
        'Separamos três dicas para fechar o ano com as finanças em ordem e começar 2027 com um plano claro.',
        tema,
      ),
      bloco.imagem(
        'https://placehold.co/536x240/1e3a8a/ffffff?text=TRF+Solutions',
        'Imagem de destaque',
      ),
      bloco.texto(
        'Revise suas metas, ajuste o orçamento e fale com a nossa equipe para um diagnóstico gratuito.',
        tema,
      ),
      bloco.botao(
        'Falar com a equipe',
        'https://app.trfsolutions.com.br',
        tema,
      ),
    ],
  });
  writeFileSync(
    join(saida, `newsletter-${tema}.html`),
    localizar(newsletter.html),
  );
}

console.log(`Prévias geradas em ${saida}`);
