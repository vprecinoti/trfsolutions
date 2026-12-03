import { type TemaEmail } from './blocos';
import { emailLayout } from './layout';

interface NewsletterOpts {
  assunto: string;
  tema: TemaEmail;
  /** HTML já montado com `bloco.*`. */
  blocos: string[];
  linkDescadastro: string;
}

export function newsletterTemplate(opts: NewsletterOpts): {
  subject: string;
  html: string;
} {
  return {
    subject: opts.assunto,
    html: emailLayout({
      tema: opts.tema,
      conteudo: opts.blocos.join('\n'),
      linkDescadastro: opts.linkDescadastro,
      preheader: opts.assunto,
    }),
  };
}
