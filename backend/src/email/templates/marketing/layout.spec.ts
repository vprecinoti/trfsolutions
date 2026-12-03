import { bloco, escapeHtml } from './blocos';
import { emailLayout } from './layout';

const LOGO_AZUL = 'https://app.trfsolutions.com.br/blue.png';
const LOGO_BRANCA = 'https://app.trfsolutions.com.br/white.png';
const base = {
  conteudo: '<p>Olá</p>',
  linkDescadastro: 'https://api.trf.com/public/marketing/unsubscribe?token=abc',
};

describe('emailLayout', () => {
  it('tema claro tem fundo branco, logo, conteúdo e link de descadastro', () => {
    const html = emailLayout({ ...base, tema: 'claro' });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('background:#ffffff');
    expect(html).toContain(LOGO_AZUL);
    expect(html).not.toContain(LOGO_BRANCA);
    expect(html).toContain('<p>Olá</p>');
    expect(html).toContain(`href="${base.linkDescadastro}"`);
    expect(html).toContain('TRF Solutions - Consultoria Financeira');
  });

  it('tema azul tem fundo azul da marca', () => {
    const html = emailLayout({ ...base, tema: 'azul' });

    expect(html).toContain('background:#2563eb');
    expect(html).toContain(LOGO_BRANCA);
    expect(html).not.toContain(LOGO_AZUL);
    expect(html).not.toContain('background:#ffffff;color:#0f172a');
  });

  it('inclui o preheader oculto quando informado', () => {
    const html = emailLayout({ ...base, tema: 'claro', preheader: 'Resumo' });

    expect(html).toContain('Resumo');
    expect(html).toContain('display:none');
  });
});

describe('blocos', () => {
  it('escapeHtml neutraliza HTML e aspas', () => {
    expect(escapeHtml('<script>"&')).toBe('&lt;script&gt;&quot;&amp;');
  });

  it('botao tem o link e escapa o texto', () => {
    const html = bloco.botao('Ver <b>', 'https://x.com', 'azul');

    expect(html).toContain('href="https://x.com"');
    expect(html).toContain('Ver &lt;b&gt;');
  });

  it('botão no tema azul é branco com texto azul', () => {
    const html = bloco.botao('Ver', 'https://x.com', 'azul');

    expect(html).toContain('background:#ffffff');
    expect(html).toContain('color:#2563eb');
  });

  it('titulo, texto e imagem escapam o conteúdo', () => {
    expect(bloco.titulo('<i>T</i>', 'claro')).toContain('&lt;i&gt;T&lt;/i&gt;');
    expect(bloco.texto('a & b', 'claro')).toContain('a &amp; b');
    expect(bloco.imagem('https://x.com/a.png', 'foto "1"')).toContain(
      'alt="foto &quot;1&quot;"',
    );
  });
});
