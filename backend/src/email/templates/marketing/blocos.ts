export type TemaEmail = 'claro' | 'azul';

export const AZUL_TRF = '#2563eb';

interface Paleta {
  texto: string;
  suave: string;
  botaoFundo: string;
  botaoTexto: string;
}

export const PALETAS: Record<TemaEmail, Paleta> = {
  claro: {
    texto: '#0f172a',
    suave: '#475569',
    botaoFundo: AZUL_TRF,
    botaoTexto: '#ffffff',
  },
  azul: {
    texto: '#ffffff',
    suave: '#dbeafe',
    botaoFundo: '#ffffff',
    botaoTexto: AZUL_TRF,
  },
};

export function escapeHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const bloco = {
  titulo(texto: string, tema: TemaEmail): string {
    return `<h1 style="margin:0 0 16px;font-size:26px;line-height:1.3;font-weight:700;color:${PALETAS[tema].texto};">${escapeHtml(texto)}</h1>`;
  },

  texto(texto: string, tema: TemaEmail): string {
    return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${PALETAS[tema].suave};">${escapeHtml(texto)}</p>`;
  },

  imagem(url: string, alt: string): string {
    return `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" style="display:block;width:100%;max-width:536px;height:auto;margin:0 0 16px;border-radius:12px;" />`;
  },

  botao(texto: string, url: string, tema: TemaEmail): string {
    const p = PALETAS[tema];
    return `<p style="margin:8px 0 24px;"><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 28px;border-radius:10px;background:${p.botaoFundo};color:${p.botaoTexto};font-size:16px;font-weight:600;text-decoration:none;">${escapeHtml(texto)}</a></p>`;
  },

  /** Cabeçalho de destaque: emoji grande e título centralizado. */
  heroi(emoji: string, texto: string, tema: TemaEmail): string {
    return `<div style="text-align:center;padding:8px 0 20px;"><div style="font-size:48px;line-height:1.2;">${escapeHtml(emoji)}</div><h1 style="margin:12px 0 0;font-size:32px;line-height:1.25;font-weight:800;color:${PALETAS[tema].texto};">${escapeHtml(texto)}</h1></div>`;
  },

  /** Frase em evidência (citação), com faixa lateral na cor da marca. */
  destaque(texto: string, tema: TemaEmail): string {
    const claro = tema === 'claro';
    const fundo = claro ? '#eff6ff' : '#1d4ed8';
    const faixa = claro ? AZUL_TRF : '#ffffff';
    const aspas = claro ? AZUL_TRF : '#93c5fd';
    return `<div style="margin:8px 0 28px;padding:24px 24px 24px 22px;background:${fundo};border-left:5px solid ${faixa};border-radius:12px;text-align:left;"><div style="font-size:44px;line-height:0.6;height:22px;font-weight:800;color:${aspas};font-family:Georgia,serif;">&ldquo;</div><p style="margin:0;font-size:22px;line-height:1.5;font-weight:700;color:${PALETAS[tema].texto};">${escapeHtml(texto)}</p></div>`;
  },
};
