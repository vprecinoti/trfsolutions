import { bloco, escapeHtml } from './blocos';
import { emailLayout, linksMarketing } from './layout';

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

describe('rodapé premium', () => {
  it('traz botões do site e do WhatsApp por padrão, sem Instagram', () => {
    const html = emailLayout({ ...base, tema: 'claro' });

    expect(html).toContain('href="https://trfsolutions.com.br"');
    expect(html).toContain('href="https://wa.me/5516997164180"');
    expect(html.toLowerCase()).not.toContain('instagram');
  });

  it('mostra o botão do Instagram quando o link é informado', () => {
    const html = emailLayout({
      ...base,
      tema: 'azul',
      redes: { instagram: 'https://instagram.com/trf.exemplo' },
    });

    expect(html).toContain('href="https://instagram.com/trf.exemplo"');
    expect(html).toContain('Instagram');
  });

  it('escapa os links das redes', () => {
    const html = emailLayout({
      ...base,
      tema: 'claro',
      redes: { site: 'https://x.com/"><script>' },
    });

    expect(html).not.toContain('<script>');
  });
});

describe('linksMarketing', () => {
  it('usa os padrões da TRF sem variáveis de ambiente', () => {
    expect(linksMarketing({})).toEqual({
      site: 'https://trfsolutions.com.br',
      whatsapp: 'https://wa.me/5516997164180',
      instagram: undefined,
    });
  });

  it('lê site, WhatsApp e Instagram do ambiente', () => {
    expect(
      linksMarketing({
        MARKETING_SITE_URL: 'https://site.com',
        MARKETING_WHATSAPP_URL: 'https://wa.me/1',
        MARKETING_INSTAGRAM_URL: 'https://instagram.com/trf',
      }),
    ).toEqual({
      site: 'https://site.com',
      whatsapp: 'https://wa.me/1',
      instagram: 'https://instagram.com/trf',
    });
  });
});

describe('bloco.destaque', () => {
  it('mostra a frase em evidência e escapa o HTML', () => {
    const html = bloco.destaque('Frase <b>forte</b>', 'claro');

    expect(html).toContain('Frase &lt;b&gt;forte&lt;/b&gt;');
    expect(html).toContain('font-size:22px');
  });

  it('no tema azul o destaque usa texto branco', () => {
    expect(bloco.destaque('Oi', 'azul')).toContain('color:#ffffff');
  });
});
