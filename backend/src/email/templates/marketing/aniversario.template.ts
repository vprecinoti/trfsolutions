import { bloco, type TemaEmail } from './blocos';
import { emailLayout, linksMarketing } from './layout';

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

  const titulo = primeiroNome
    ? `Feliz aniversário, ${primeiroNome}!`
    : 'Feliz aniversário!';

  const conteudo = [
    bloco.heroi('🎉', titulo, tema),
    bloco.texto(
      'Hoje é o seu dia, e toda a equipe da TRF Solutions quer celebrar junto com você.',
      tema,
    ),
    bloco.texto(
      'Mais do que clientes, enxergamos pessoas com sonhos, projetos e histórias. Cada conquista sua nos motiva a trabalhar com ainda mais dedicação, imparcialidade e cuidado com o seu planejamento financeiro.',
      tema,
    ),
    bloco.destaque(
      'Parabéns! Que a sua nova idade seja marcada por grandes sonhos realizados — e com as finanças sempre no azul.',
      tema,
    ),
    bloco.texto(
      'Que este novo ciclo traga muita saúde, tempo de qualidade com quem você ama e a tranquilidade de ver cada meta saindo do papel. Estaremos ao seu lado em cada passo dessa jornada.',
      tema,
    ),
    bloco.texto(
      'Aproveite o seu dia. Quando quiser conversar sobre os próximos objetivos, é só nos chamar.',
      tema,
    ),
    bloco.botao('Conheça a TRF Solutions', linksMarketing().site, tema),
    bloco
      .texto('Com carinho,', tema)
      .replace('margin:0 0 16px', 'margin:0 0 2px'),
    bloco.texto('Equipe TRF Solutions', tema),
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
