import { baseTemplate } from './base.template';

export interface NovoLeadPlanejamentoData {
  leadId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  goal: string;
  incomeRange: string;
  servicePreference: string;
  challenge: string;
  previousPlanning: string;
  urgency: string;
  message?: string;
  landingPage?: string;
  referrer?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
    term?: string;
  };
}

const labels: Record<string, string> = {
  organizar: 'Organizar as finanças',
  investir: 'Investir com estratégia',
  proteger: 'Proteger o patrimônio',
  aposentadoria: 'Planejar a aposentadoria',
  patrimonio: 'Expandir o patrimônio',
  outro: 'Outro',
  'ate-5k': 'Até R$ 5 mil',
  '5k-10k': 'R$ 5 mil a R$ 10 mil',
  '10k-20k': 'R$ 10 mil a R$ 20 mil',
  '20k-40k': 'R$ 20 mil a R$ 40 mil',
  'acima-40k': 'Acima de R$ 40 mil',
  online: 'Online',
  presencial: 'Presencial',
  ambos: 'Online ou presencial',
  controle: 'Falta de controle financeiro',
  dividas: 'Dívidas acumuladas',
  investimentos: 'Insegurança para investir',
  planejamento: 'Falta de planejamento',
  protecao: 'Proteção patrimonial',
  sim: 'Sim',
  nao: 'Não',
  imediata: 'Imediata',
  semanas: 'Nas próximas semanas',
  mes: 'No próximo mês',
  pesquisando: 'Ainda está pesquisando',
};

function escapeHtml(value: string | undefined): string {
  return (value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function row(label: string, value: string | undefined): string {
  if (!value) return '';
  return `
    <tr>
      <td style="padding: 10px 12px; color: #94a3b8; border-bottom: 1px solid #243047; width: 40%;">${escapeHtml(label)}</td>
      <td style="padding: 10px 12px; color: #ffffff; border-bottom: 1px solid #243047; font-weight: 600;">${escapeHtml(labels[value] || value)}</td>
    </tr>`;
}

export function novoLeadPlanejamentoTemplate(
  data: NovoLeadPlanejamentoData,
): string {
  const whatsappUrl = `https://wa.me/55${data.phone}`;
  const utmSummary = [
    data.utm?.source && `source: ${data.utm.source}`,
    data.utm?.medium && `medium: ${data.utm.medium}`,
    data.utm?.campaign && `campaign: ${data.utm.campaign}`,
    data.utm?.content && `content: ${data.utm.content}`,
    data.utm?.term && `term: ${data.utm.term}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return baseTemplate(`
    <p style="color: #3a8dff; font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; margin: 0 0 10px;">Novo lead da landing page</p>
    <h2 style="color: #ffffff; margin: 0 0 10px; font-size: 24px;">${escapeHtml(data.name)}</h2>
    <p style="color: #94a3b8; line-height: 1.6; margin: 0 0 24px;">O contato foi cadastrado na plataforma com status <strong style="color: #ffffff;">NOVO</strong>.</p>

    <div style="background: #121b2d; border: 1px solid #26334b; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
      <table role="presentation" style="border-collapse: collapse; width: 100%; font-size: 14px;">
        ${row('E-mail', data.email)}
        ${row('WhatsApp', data.phone)}
        ${row('Cidade', data.city)}
        ${row('Objetivo', data.goal)}
        ${row('Faixa de renda', data.incomeRange)}
        ${row('Atendimento', data.servicePreference)}
        ${row('Maior desafio', data.challenge)}
        ${row('Planejamento anterior', data.previousPlanning)}
        ${row('Urgência', data.urgency)}
      </table>
    </div>

    <div style="margin-bottom: 24px;">
      <a href="${escapeHtml(whatsappUrl)}" style="display: inline-block; background: #0052e2; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 8px; font-weight: 700;">Conversar pelo WhatsApp</a>
      <a href="mailto:${escapeHtml(data.email)}" style="display: inline-block; color: #7db5ff; text-decoration: none; padding: 12px 10px; font-weight: 600;">Responder por e-mail</a>
    </div>

    ${
      data.message
        ? `<div style="background: #121b2d; border-left: 3px solid #3a8dff; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
             <p style="color: #94a3b8; margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em;">Mensagem</p>
             <p style="color: #e2e8f0; margin: 0; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
           </div>`
        : ''
    }

    <div style="color: #64748b; font-size: 12px; line-height: 1.7;">
      <p style="margin: 0;">ID do lead: ${escapeHtml(data.leadId)}</p>
      ${data.landingPage ? `<p style="margin: 0;">Página: ${escapeHtml(data.landingPage)}</p>` : ''}
      ${data.referrer ? `<p style="margin: 0;">Origem anterior: ${escapeHtml(data.referrer)}</p>` : ''}
      ${utmSummary ? `<p style="margin: 0;">UTM: ${escapeHtml(utmSummary)}</p>` : ''}
    </div>
  `);
}
