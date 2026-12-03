import { AZUL_TRF, escapeHtml, PALETAS, type TemaEmail } from './blocos';

export type { TemaEmail } from './blocos';

// Logo escura no fundo branco, logo branca no fundo azul.
const LOGOS: Record<TemaEmail, string> = {
  claro: 'https://app.trfsolutions.com.br/blue.png',
  azul: 'https://app.trfsolutions.com.br/white.png',
};

interface EmailLayoutOpts {
  tema: TemaEmail;
  conteudo: string;
  linkDescadastro: string;
  preheader?: string;
}

/**
 * Layout padrão de todos os e-mails de marketing da TRF.
 * Dois temas: "claro" (fundo branco) e "azul" (fundo azul da marca).
 */
export function emailLayout(opts: EmailLayoutOpts): string {
  const { tema, conteudo, linkDescadastro, preheader } = opts;
  const p = PALETAS[tema];
  const fundoCartao = tema === 'claro' ? '#ffffff' : AZUL_TRF;
  const fundoPagina = tema === 'claro' ? '#f1f5f9' : '#1e3a8a';
  const corRodape = tema === 'claro' ? '#64748b' : '#bfdbfe';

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
<div style="padding:32px 32px 8px;text-align:center;">
<img src="${LOGOS[tema]}" alt="TRF Solutions" width="110" style="width:110px;max-width:110px;height:auto;" />
</div>
<div style="padding:24px 32px 16px;">
${conteudo}
</div>
<div style="padding:16px 32px 28px;text-align:center;border-top:1px solid ${tema === 'claro' ? '#e2e8f0' : '#3b82f6'};">
<p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:${corRodape};">TRF Solutions - Consultoria Financeira</p>
<p style="margin:0;font-size:12px;line-height:1.5;color:${corRodape};">Não quer mais receber nossos e-mails? <a href="${escapeHtml(linkDescadastro)}" style="color:${corRodape};text-decoration:underline;">Cancelar inscrição</a></p>
</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
