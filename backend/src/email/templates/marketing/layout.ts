import { AZUL_TRF, escapeHtml, PALETAS, type TemaEmail } from './blocos';

export type { TemaEmail } from './blocos';

// Logo escura no fundo branco, logo branca no fundo azul.
const LOGOS: Record<TemaEmail, string> = {
  claro: 'https://app.trfsolutions.com.br/blue.png',
  azul: 'https://app.trfsolutions.com.br/white.png',
};

export interface LinksMarketing {
  site: string;
  whatsapp: string;
  /** Só aparece no rodapé quando configurado. */
  instagram?: string;
}

/** Links do rodapé; configuráveis por ambiente, com os padrões da TRF. */
export function linksMarketing(
  env: Record<string, string | undefined> = process.env,
): LinksMarketing {
  return {
    site: env.MARKETING_SITE_URL || 'https://trfsolutions.com.br',
    whatsapp: env.MARKETING_WHATSAPP_URL || 'https://wa.me/5516997164180',
    instagram: env.MARKETING_INSTAGRAM_URL || undefined,
  };
}

interface EmailLayoutOpts {
  tema: TemaEmail;
  conteudo: string;
  linkDescadastro: string;
  preheader?: string;
  /** Sobrescreve os links do rodapé (padrão: `linksMarketing()`). */
  redes?: Partial<LinksMarketing>;
}

function botoesRodape(tema: TemaEmail, links: LinksMarketing): string {
  const claro = tema === 'claro';
  const estilo = claro
    ? `background:#ffffff;border:1px solid ${AZUL_TRF};color:${AZUL_TRF};`
    : 'background:#1d4ed8;border:1px solid #93c5fd;color:#ffffff;';
  const itens: Array<[string, string | undefined]> = [
    ['Nosso site', links.site],
    ['Instagram', links.instagram],
    ['WhatsApp', links.whatsapp],
  ];
  return itens
    .filter(([, url]) => !!url)
    .map(
      ([rotulo, url]) =>
        `<a href="${escapeHtml(url as string)}" style="display:inline-block;margin:4px 4px;padding:10px 20px;border-radius:999px;${estilo}font-size:13px;font-weight:600;text-decoration:none;">${rotulo}</a>`,
    )
    .join('');
}

/**
 * Layout padrão de todos os e-mails de marketing da TRF.
 * Dois temas: "claro" (fundo branco) e "azul" (fundo azul da marca).
 */
export function emailLayout(opts: EmailLayoutOpts): string {
  const { tema, conteudo, linkDescadastro, preheader } = opts;
  const links: LinksMarketing = {
    ...linksMarketing(),
    ...Object.fromEntries(
      Object.entries(opts.redes ?? {}).filter(([, v]) => v),
    ),
  };
  const p = PALETAS[tema];
  const fundoCartao = tema === 'claro' ? '#ffffff' : AZUL_TRF;
  const fundoPagina = tema === 'claro' ? '#f1f5f9' : '#1e3a8a';
  const corRodape = tema === 'claro' ? '#64748b' : '#bfdbfe';
  const fundoRodape = tema === 'claro' ? '#f8fafc' : '#1d4ed8';
  const faixaTopo = tema === 'claro' ? AZUL_TRF : '#60a5fa';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>TRF Solutions</title>
</head>
<body style="margin:0;padding:0;background:${fundoPagina};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${fundoPagina};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;font-family:'Segoe UI',Arial,sans-serif;">
<tr><td style="background:${fundoCartao};color:${p.texto};border-radius:16px;overflow:hidden;">
<div style="height:6px;line-height:6px;font-size:0;background:${faixaTopo};">&nbsp;</div>
<div style="padding:36px 32px 8px;text-align:center;">
<img src="${LOGOS[tema]}" alt="TRF Solutions" width="110" style="width:110px;max-width:110px;height:auto;" />
</div>
<div style="padding:24px 32px 16px;">
${conteudo}
</div>
<div style="padding:28px 32px 28px;text-align:center;background:${fundoRodape};border-top:1px solid ${tema === 'claro' ? '#e2e8f0' : '#3b82f6'};">
<p style="margin:0 0 4px;font-size:13px;font-weight:700;line-height:1.5;color:${p.texto};">TRF Solutions - Consultoria Financeira</p>
<p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:${corRodape};">Consultoria e planejamento financeiro 360º com total imparcialidade.</p>
<div style="margin:0 0 18px;">${botoesRodape(tema, links)}</div>
<p style="margin:0;font-size:12px;line-height:1.5;color:${corRodape};">Não quer mais receber nossos e-mails? <a href="${escapeHtml(linkDescadastro)}" style="color:${corRodape};text-decoration:underline;">Cancelar inscrição</a></p>
</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
