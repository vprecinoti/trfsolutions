import { api } from "../api";

export interface Lead {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  empresa?: string;
  cpf?: string;
  rg?: string;
  genero?: string;
  estadoCivil?: string;
  profissao?: string;
  conjuge?: string;
  dataNascimento?: string | null;
  endereco?: string;
  bairro?: string;
  cep?: string;
  cidade?: string;
  estado?: string;
  valorContrato?: number;
  formaPagamento?: string;
  statusContrato?: string;
  contratoEnviadoEm?: string;
  contratoAssinadoEm?: string;
  status: "NOVO" | "FORMULARIO_PREENCHIDO" | "PROPOSTA_ENVIADA" | "PROPOSTA_ACEITA" | "PAGAMENTO_PENDENTE" | "ATIVO" | "INATIVO" | "CANCELADO";
  scoreFinal?: number;
  resultadoJson?: any;
  feedback?: string;
  feedbackUpdatedAt?: string;
  createdAt: string;
  updatedAt: string;
  formulario?: {
    id: string;
    status: "RASCUNHO" | "COMPLETO" | "ABANDONADO";
    progresso: number;
    updatedAt: string;
    completedAt?: string;
    createdAt?: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export async function getLeads(): Promise<Lead[]> {
  const response = await api.get<Lead[]>("/leads");
  return response.data;
}

export interface LeadsPage {
  items: Lead[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getLeadsPage(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
}): Promise<LeadsPage> {
  const response = await api.get<LeadsPage>("/leads", { params });
  return response.data;
}

export async function getLeadOptions(): Promise<Array<Pick<Lead, "id" | "nome" | "email">>> {
  const response = await api.get<Array<Pick<Lead, "id" | "nome" | "email">>>("/leads/options");
  return response.data;
}

export async function getLead(id: string): Promise<Lead> {
  const response = await api.get<Lead>(`/leads/${id}`);
  return response.data;
}

export async function updateLeadStatus(id: string, status: string): Promise<Lead> {
  const response = await api.put<Lead>(`/leads/${id}/status`, { status });
  return response.data;
}

export async function deleteLead(id: string): Promise<void> {
  await api.delete(`/leads/${id}`);
}

export async function createLead(data: {
  nome: string;
  email: string;
  telefone?: string;
  dataNascimento?: string;
  empresa?: string;
  cpf?: string;
  rg?: string;
  estadoCivil?: string;
  profissao?: string;
  endereco?: string;
  bairro?: string;
  cep?: string;
  cidade?: string;
  estado?: string;
}): Promise<Lead> {
  const response = await api.post<Lead>("/leads", data);
  return response.data;
}

export async function updateLead(id: string, data: Partial<{
  nome: string;
  email: string;
  telefone: string;
  dataNascimento: string | null;
  empresa: string;
  cpf: string;
  rg: string;
  genero: string;
  estadoCivil: string;
  profissao: string;
  conjuge: string;
  endereco: string;
  bairro: string;
  cep: string;
  cidade: string;
  estado: string;
  status: string;
  valorContrato: number;
  formaPagamento: string;
  statusContrato: string;
  feedback: string;
}>): Promise<Lead> {
  const response = await api.put<Lead>(`/leads/${id}`, data);
  return response.data;
}
