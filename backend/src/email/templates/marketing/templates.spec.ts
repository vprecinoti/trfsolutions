import { bloco } from './blocos';
import { aniversarioTemplate } from './aniversario.template';
import { newsletterTemplate } from './newsletter.template';

const link = 'https://api.trf.com/public/marketing/unsubscribe?token=abc';

describe('aniversarioTemplate', () => {
  it('usa o primeiro nome no assunto e no corpo', () => {
    const { subject, html } = aniversarioTemplate({
      nome: 'Maria Silva',
      tema: 'azul',
      linkDescadastro: link,
    });

    expect(subject).toBe('Feliz aniversário, Maria! 🎉');
    expect(html).toContain('Maria');
    expect(html).toContain(link);
  });

  it.each(['claro', 'azul'] as const)(
    'traz a frase pedida em destaque e a mensagem longa (%s)',
    (tema) => {
      const { html } = aniversarioTemplate({
        nome: 'Maria Silva',
        tema,
        linkDescadastro: link,
      });

      expect(html).toContain(
        'Parabéns! Que a sua nova idade seja marcada por grandes sonhos realizados — e com as finanças sempre no azul.',
      );
      expect(html).toContain('font-size:22px');
      expect(html).toContain('href="https://trfsolutions.com.br"');
      expect(html.match(/<p /g)!.length).toBeGreaterThanOrEqual(6);
    },
  );

  it('escapa HTML no nome', () => {
    const { html } = aniversarioTemplate({
      nome: '<script>alert(1)</script>&"Cia" Silva',
      tema: 'claro',
      linkDescadastro: link,
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&quot;Cia&quot;');
  });

  it('nome vazio usa o fallback sem "undefined"', () => {
    const { subject, html } = aniversarioTemplate({
      nome: '   ',
      tema: 'claro',
      linkDescadastro: link,
    });

    expect(subject).toBe('Feliz aniversário! 🎉');
    expect(html).not.toContain('undefined');
  });
});

describe('newsletterTemplate', () => {
  it('inclui todos os blocos, o assunto e o link de descadastro', () => {
    const { subject, html } = newsletterTemplate({
      assunto: 'Novidades de dezembro',
      tema: 'claro',
      blocos: [
        bloco.titulo('Olá', 'claro'),
        bloco.botao('Ver', 'https://x.com', 'claro'),
      ],
      linkDescadastro: link,
    });

    expect(subject).toBe('Novidades de dezembro');
    expect(html).toContain('Olá');
    expect(html).toContain('href="https://x.com"');
    expect(html).toContain(link);
  });
});
