import { bloco, type TemaEmail } from './blocos';
import { emailLayout } from './layout';

interface AniversarioOpts {
  nome: string;
  tema: TemaEmail;
  linkDescadastro: string;
}

export function aniversarioTemplate(opts: AniversarioOpts): {
  subject: string;
  html: string;
} {
  const { tema, linkDescadastro } = opts;
  const primeiroNome = opts.nome.trim().split(/\s+/)[0] ?? '';

  const subject = primeiroNome
    ? `Feliz aniversário, ${primeiroNome}! 🎉`
    : 'Feliz aniversário! 🎉';

  const conteudo = [
    bloco.titulo(subject, tema),
    bloco.texto(
      'Hoje é um dia especial e queremos celebrar com você. Agradecemos por confiar na TRF Solutions para cuidar do seu planejamento financeiro.',
      tema,
    ),
    bloco.texto(
      'Que este novo ciclo traga muita saúde, alegria e conquistas.',
      tema,
    ),
    bloco.texto('Um abraço, Equipe TRF Solutions', tema),
  ].join('\n');

  return {
    subject,
    html: emailLayout({
      tema,
      conteudo,
      linkDescadastro,
      preheader: primeiroNome
        ? `${primeiroNome}, a TRF deseja um dia incrível para você`
        : 'A TRF deseja um dia incrível para você',
    }),
  };
}
