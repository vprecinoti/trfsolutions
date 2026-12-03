"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/dashboard/Header";
import { 
  ArrowLeft, User, Mail, Phone, FileText, Calendar,
  Edit2, Trash2, Loader2, MessageSquare, ClipboardList, 
  History, CheckCircle, XCircle,
  Plus, Save, Eye, X, Download
} from "lucide-react";
import Link from "next/link";
import { getLead, deleteLead, updateLead, updateLeadStatus, Lead } from "@/lib/api/leads";
import { createFormulario, getFormulario } from "@/lib/api/formularios";
import { useAuthStore } from "@/store/auth";
import { sendContractToZapSign } from "@/lib/api/zapsign";

export default function ClienteDetalhesPage() {
  const params = useParams();
  const router = useRouter();
  const clienteId = params.id as string;

  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "contrato" | "historico" | "feedback" | "formulario">("info");
  const [editingStatus, setEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [feedback, setFeedback] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const authRole = useAuthStore((state) => state.user?.role);
  const consultorNome = useAuthStore((state) => state.user?.name);
  const [gerandoDossie, setGerandoDossie] = useState(false);
  const userRole = authRole === "ADMIN" ? "Administrador" : authRole === "PREMIUM" ? "Consultor Premium" : "Consultor";
  
  // Estados para visualização do contrato
  const [showContratoModal, setShowContratoModal] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [criandoFormulario, setCriandoFormulario] = useState(false);
  const [reenviandoContrato, setReenviandoContrato] = useState(false);

  const handleCriarFormulario = async () => {
    if (!lead || criandoFormulario) return;
    try {
      setCriandoFormulario(true);
      const novo = await createFormulario({
        leadId: lead.id,
        clienteNome: lead.nome,
        clienteEmail: lead.email,
        clienteTelefone: lead.telefone || undefined,
      });
      router.push(`/dashboard/formulario/novo?id=${novo.id}`);
    } catch (err) {
      console.error("Erro ao criar formulário:", err);
      alert("Erro ao criar o formulário. Tente novamente.");
      setCriandoFormulario(false);
    }
  };

  const handleBaixarDossie = async () => {
    if (!lead?.formulario || gerandoDossie) return;
    try {
      setGerandoDossie(true);
      const [formulario, { gerarEBaixarDossie }] = await Promise.all([
        getFormulario(lead.formulario.id),
        import("@/lib/dossie"),
      ]);
      await gerarEBaixarDossie({
        clienteNome: formulario.clienteNome || lead.nome,
        consultorNome,
        objetivosSelecionados: formulario.objetivosSelecionados,
        respostas: formulario.respostas,
      });
    } catch (err) {
      console.error("Erro ao gerar dossiê:", err);
      alert("Não foi possível gerar o dossiê. Tente novamente.");
    } finally {
      setGerandoDossie(false);
    }
  };

  useEffect(() => {
    if (clienteId) {
      loadLead();
    }
    
  }, [clienteId]);

  const loadLead = async () => {
    try {
      setLoading(true);
      const data = await getLead(clienteId);
      setLead(data);
      setNewStatus(data.status);
      setFeedback(data.feedback || "");
    } catch (err) {
      console.error("Erro ao carregar cliente:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita.")) return;
    
    try {
      setDeleting(true);
      await deleteLead(clienteId);
      router.push("/dashboard/clientes");
    } catch (err) {
      console.error("Erro ao excluir cliente:", err);
      alert("Erro ao excluir cliente");
      setDeleting(false);
    }
  };

  const handleStatusChange = async () => {
    if (!lead || newStatus === lead.status) {
      setEditingStatus(false);
      return;
    }

    try {
      const updated = await updateLeadStatus(clienteId, newStatus);
      setLead(updated);
      setEditingStatus(false);
    } catch (err) {
      console.error("Erro ao atualizar status:", err);
      alert("Erro ao atualizar status");
    }
  };

  const handleSaveFeedback = async () => {
    if (!lead || !feedback.trim()) return;
    try {
      setSavingFeedback(true);
      const updated = await updateLead(lead.id, { feedback: feedback.trim() });
      setLead((current) => current ? { ...current, ...updated } : updated);
      alert("Feedback salvo com sucesso!");
    } catch (err) {
      console.error("Erro ao salvar feedback:", err);
      alert("Não foi possível salvar o feedback.");
    } finally {
      setSavingFeedback(false);
    }
  };

  // Função para converter número em extenso
  const numeroParaExtenso = (valor: number): string => {
    const unidades = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
    const especiais = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
    const dezenas = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
    const centenas = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

    if (valor === 0) return "zero reais";
    if (valor === 100) return "cem reais";

    const partes: string[] = [];
    const milhares = Math.floor(valor / 1000);
    
    if (milhares > 0) {
      if (milhares === 1) {
        partes.push("mil");
      } else if (milhares < 10) {
        partes.push(unidades[milhares] + " mil");
      } else if (milhares < 20) {
        partes.push(especiais[milhares - 10] + " mil");
      } else {
        const dezMil = Math.floor(milhares / 10);
        const uniMil = milhares % 10;
        if (uniMil === 0) {
          partes.push(dezenas[dezMil] + " mil");
        } else {
          partes.push(dezenas[dezMil] + " e " + unidades[uniMil] + " mil");
        }
      }
    }

    const resto = valor % 1000;
    const cent = Math.floor(resto / 100);
    const dez = Math.floor((resto % 100) / 10);
    const uni = resto % 10;

    if (cent > 0) {
      if (resto === 100) {
        partes.push("cem");
      } else {
        partes.push(centenas[cent]);
      }
    }

    if (dez === 1) {
      partes.push(especiais[uni]);
    } else {
      if (dez > 1) partes.push(dezenas[dez]);
      if (uni > 0) partes.push(unidades[uni]);
    }

    return partes.join(" e ") + " reais";
  };

  // Função para visualizar o contrato
  const gerarContratoBlob = async (cliente: Lead) => {
      const { pdf } = await import("@react-pdf/renderer");
      const { ContratoPDF } = await import("@/lib/contract/ContratoPDF");
      const dadosContrato = {
        nomeCompleto: cliente.nome,
        endereco: cliente.endereco || "",
        bairro: cliente.bairro || "",
        cep: cliente.cep || "",
        cidade: cliente.cidade || "",
        estado: cliente.estado || "",
        telefoneFixo: "",
        celular: cliente.telefone || "",
        email: cliente.email,
        rg: cliente.rg || "",
        cpf: cliente.cpf || "",
        estadoCivil: cliente.estadoCivil || "",
        profissao: cliente.profissao || "",
        valorAP: cliente.valorContrato
          ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cliente.valorContrato)
          : "",
        valorAPExtenso: cliente.valorContrato ? numeroParaExtenso(Math.round(cliente.valorContrato)) : "",
        formaPagamento: (cliente.formaPagamento as "pix" | "cartao") || "pix",
        numeroParcelas: "",
        vencimentoAP: "",
        numeroConta: "12345-6",
        numeroAgencia: "0001",
        nomeBanco: "Itaú Unibanco",
      };
      return pdf(<ContratoPDF dados={dadosContrato} />).toBlob();
  };

  const handleVisualizarContrato = async () => {
    if (!lead) return;
    try {
      setGerandoPdf(true);
      setShowContratoModal(true);
      const blob = await gerarContratoBlob(lead);
      const url = URL.createObjectURL(blob);
      
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(url);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Erro ao gerar o PDF do contrato. Tente novamente.");
      setShowContratoModal(false);
    } finally {
      setGerandoPdf(false);
    }
  };

  const handleReenviarContrato = async () => {
    if (!lead || reenviandoContrato) return;
    if (!confirm(`Reenviar o contrato para ${lead.email}?`)) return;
    try {
      setReenviandoContrato(true);
      const blob = await gerarContratoBlob(lead);
      const pdfBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      await sendContractToZapSign({
        leadId: lead.id,
        signerName: lead.nome,
        signerEmail: lead.email,
        signerPhone: lead.telefone?.replace(/\D/g, ""),
        pdfBase64,
        documentName: `Contrato de Consultoria - ${lead.nome}`,
      });
      await loadLead();
      alert("Contrato reenviado com sucesso.");
    } catch (err: any) {
      console.error("Erro ao reenviar contrato:", err);
      alert(err?.response?.data?.message || "Não foi possível reenviar o contrato.");
    } finally {
      setReenviandoContrato(false);
    }
  };

  // Função para baixar o PDF
  const handleBaixarPdf = () => {
    if (!pdfUrl || !lead) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = `contrato_${lead.nome.replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Limpar URL do PDF ao fechar modal
  const handleFecharModal = () => {
    setShowContratoModal(false);
    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateShort = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      NOVO: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      FORMULARIO_PREENCHIDO: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      PROPOSTA_ENVIADA: "bg-amber-500/20 text-amber-400 border-amber-500/30",
      PROPOSTA_ACEITA: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
      PAGAMENTO_PENDENTE: "bg-orange-500/20 text-orange-400 border-orange-500/30",
      ATIVO: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      INATIVO: "bg-white/10 text-white/60 border-white/20",
      CANCELADO: "bg-red-500/20 text-red-400 border-red-500/30",
    };
    return colors[status] || "bg-white/10 text-white/60 border-white/20";
  };

  const getGeneroLabel = (genero?: string) => {
    switch (genero) {
      case "masculino": return "Masculino";
      case "feminino": return "Feminino";
      case "outro": return "Outro";
      case "prefiro_nao_dizer": return "Prefiro não dizer";
      default: return "---";
    }
  };

  const statusOptions = [
    { value: "NOVO", label: "Novo" },
    { value: "FORMULARIO_PREENCHIDO", label: "Formulário Preenchido" },
    { value: "PROPOSTA_ENVIADA", label: "Proposta Enviada" },
    { value: "PROPOSTA_ACEITA", label: "Proposta Aceita" },
    { value: "PAGAMENTO_PENDENTE", label: "Pagamento Pendente" },
    { value: "ATIVO", label: "Ativo" },
    { value: "INATIVO", label: "Inativo" },
    { value: "CANCELADO", label: "Cancelado" },
  ];

  const tabs = [
    { id: "info", label: "Informações", icon: User },
    { id: "contrato", label: "Contrato", icon: FileText },
    { id: "historico", label: "Histórico", icon: History },
    { id: "feedback", label: "Feedback", icon: MessageSquare },
    { id: "formulario", label: "Formulário", icon: ClipboardList },
  ];

  const generateHistory = () => {
    if (!lead) return [];
    
    const history = [];
    
    history.push({
      id: "cadastro",
      action: "Cliente cadastrado",
      description: "Cliente foi adicionado ao sistema",
      date: lead.createdAt,
    });
    
    if (lead.formulario?.createdAt) {
      history.push({
        id: "formulario_criado",
        action: "Formulário iniciado",
        description: "Formulário de consultoria foi iniciado",
        date: lead.formulario.createdAt,
      });
    }
    
    if (lead.formulario?.completedAt) {
      history.push({
        id: "formulario_completo",
        action: "Formulário concluído",
        description: "Formulário de consultoria foi finalizado",
        date: lead.formulario.completedAt,
      });
    }
    
    if (lead.updatedAt !== lead.createdAt) {
      history.push({
        id: "atualizado",
        action: "Dados atualizados",
        description: "Informações do cliente foram atualizadas",
        date: lead.updatedAt,
      });
    }
    
    return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  if (loading) {
    return (
      <>
        <Header title="Carregando..." subtitle="" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#3A8DFF] animate-spin" />
        </div>
      </>
    );
  }

  if (!lead) {
    return (
      <>
        <Header title="Cliente não encontrado" subtitle="" />
        <div className="flex-1 p-8">
          <Link
            href="/dashboard/clientes"
            className="inline-flex items-center gap-2 text-sm text-[#3A8DFF] hover:text-[#3A8DFF]/80"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para clientes
          </Link>
        </div>
      </>
    );
  }

  const history = generateHistory();

  return (
    <>
      {/* Header com nome do cliente */}
      <div className="bg-white/[0.03] backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-8 py-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-center gap-4 pl-12 lg:pl-0">
            {/* Avatar */}
            <div className="w-14 h-14 lg:w-16 lg:h-16 bg-[#3A8DFF]/20 rounded-2xl flex items-center justify-center text-[#3A8DFF] font-bold text-xl lg:text-2xl">
              {lead.nome.charAt(0).toUpperCase()}
            </div>
            
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-white">{lead.nome}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <span className="text-white/50 flex items-center gap-1.5 text-sm">
                  <Mail className="w-4 h-4" />
                  {lead.email}
                </span>
                {lead.telefone && (
                  <span className="text-white/50 flex items-center gap-1.5 text-sm">
                    <Phone className="w-4 h-4" />
                    {lead.telefone}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                {userRole === "Administrador" && lead.user && (
                  <span className="text-sm text-white/40">
                    Responsável: <span className="text-white/60 font-medium">{lead.user.name}</span>
                  </span>
                )}
                
                {editingStatus ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="text-sm px-3 py-1 bg-white/[0.05] border border-white/[0.1] rounded-lg text-white focus:outline-none focus:border-[#3A8DFF]/50"
                    >
                      {statusOptions.map(opt => (
                        <option key={opt.value} value={opt.value} className="bg-[#0a0f1a]">{opt.label}</option>
                      ))}
                    </select>
                    <button
                      onClick={handleStatusChange}
                      className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => { setEditingStatus(false); setNewStatus(lead.status); }}
                      className="p-1 text-white/40 hover:bg-white/[0.05] rounded"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingStatus(true)}
                    className={`text-xs px-3 py-1 rounded-full font-medium border ${getStatusColor(lead.status)} hover:opacity-80 transition-opacity`}
                  >
                    {lead.status}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ações */}
          <div className="flex items-center gap-2 pl-12 lg:pl-0">
            <button
              onClick={() => router.push(`/dashboard/clientes/${clienteId}/editar`)}
              className="h-10 px-4 bg-white/[0.05] border border-white/[0.08] rounded-xl flex items-center gap-2 text-sm text-white/70 hover:bg-white/[0.1] hover:text-white transition-all"
            >
              <Edit2 className="w-4 h-4" />
              Editar
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="h-10 px-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-sm text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              Excluir
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
        {/* Voltar */}
        <Link
          href="/dashboard/clientes"
          className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para clientes
        </Link>

        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 bg-white/[0.03] p-1 rounded-xl w-fit overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-white/[0.08] text-[#3A8DFF]"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Conteúdo das Tabs */}
        <div className="space-y-6">
          {/* Tab: Informações de Contato */}
          {activeTab === "info" && (
            <div className="space-y-6">
              {/* Dados Pessoais */}
              <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
                <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <User className="w-5 h-5 text-[#3A8DFF]" />
                  Dados Pessoais
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Nome Completo</label>
                    <p className="text-white mt-1">{lead.nome}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">CPF</label>
                    <p className="text-white mt-1">{lead.cpf || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">RG</label>
                    <p className="text-white mt-1">{lead.rg || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Gênero</label>
                    <p className="text-white mt-1">{getGeneroLabel(lead.genero)}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Estado Civil</label>
                    <p className="text-white mt-1">{lead.estadoCivil || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Profissão</label>
                    <p className="text-white mt-1">{lead.profissao || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Cônjuge</label>
                    <p className="text-white mt-1">{lead.conjuge || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Status</label>
                    <p className="mt-1">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(lead.status)}`}>
                        {lead.status}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Endereço */}
              <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
                <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#3A8DFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Endereço
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Endereço</label>
                    <p className="text-white mt-1">{lead.endereco || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Bairro</label>
                    <p className="text-white mt-1">{lead.bairro || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">CEP</label>
                    <p className="text-white mt-1">{lead.cep || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Cidade</label>
                    <p className="text-white mt-1">{lead.cidade || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Estado</label>
                    <p className="text-white mt-1">{lead.estado || "---"}</p>
                  </div>
                </div>
              </div>

              {/* Contato */}
              <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
                <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-[#3A8DFF]" />
                  Contato
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Email</label>
                    <p className="text-white mt-1">{lead.email}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Celular</label>
                    <p className="text-white mt-1">{lead.telefone || "---"}</p>
                  </div>
                  
                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Nascimento</label>
                    <p className="text-white mt-1">
                      {lead.dataNascimento
                        ? lead.dataNascimento.slice(0, 10).split("-").reverse().join("/")
                        : "---"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Empresa</label>
                    <p className="text-white mt-1">{lead.empresa || "---"}</p>
                  </div>
                </div>
                
                <div className="mt-6 pt-6 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2 text-sm text-white/50">
                    <Calendar className="w-4 h-4" />
                    <span>Cadastrado em {formatDate(lead.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab: Contrato */}
          {activeTab === "contrato" && (
            <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#3A8DFF]" />
                Contrato
              </h2>
              
              {lead.statusContrato ? (
                <div className="space-y-6">
                  {/* Status do Contrato */}
                  <div className="flex items-center gap-4 p-4 bg-white/[0.03] rounded-xl border border-white/[0.08]">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      lead.statusContrato === 'assinado' 
                        ? 'bg-emerald-500/20' 
                        : lead.statusContrato === 'enviado' 
                          ? 'bg-amber-500/20' 
                          : 'bg-white/[0.05]'
                    }`}>
                      <FileText className={`w-6 h-6 ${
                        lead.statusContrato === 'assinado' 
                          ? 'text-emerald-400' 
                          : lead.statusContrato === 'enviado' 
                            ? 'text-amber-400' 
                            : 'text-white/40'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-white">
                        {lead.statusContrato === 'assinado' ? 'Contrato Assinado' : 
                         lead.statusContrato === 'enviado' ? 'Contrato Enviado' : 
                         'Contrato Pendente'}
                      </h3>
                      <p className="text-sm text-white/50">
                        {lead.contratoEnviadoEm && `Enviado em ${formatDate(lead.contratoEnviadoEm)}`}
                        {lead.contratoAssinadoEm && ` • Assinado em ${formatDate(lead.contratoAssinadoEm)}`}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      lead.statusContrato === 'assinado' 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                        : lead.statusContrato === 'enviado' 
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                          : 'bg-white/10 text-white/60 border border-white/20'
                    }`}>
                      {lead.statusContrato === 'assinado' ? 'Assinado' : 
                       lead.statusContrato === 'enviado' ? 'Aguardando Assinatura' : 
                       'Pendente'}
                    </span>
                  </div>

                  {/* Dados do Contrato */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Valor do Contrato</label>
                      <p className="text-white mt-1 text-lg font-semibold">
                        {lead.valorContrato 
                          ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(lead.valorContrato)
                          : '---'}
                      </p>
                    </div>
                    
                    <div>
                      <label className="text-xs font-medium text-white/40 uppercase tracking-wider">Forma de Pagamento</label>
                      <p className="text-white mt-1">
                        {lead.formaPagamento === 'pix' ? 'PIX / Transferência' : 
                         lead.formaPagamento === 'cartao' ? 'Cartão de Crédito' : 
                         lead.formaPagamento || '---'}
                      </p>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex gap-3 pt-4 border-t border-white/[0.08]">
                    <button 
                      onClick={handleVisualizarContrato}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-white/[0.05] border border-white/[0.08] rounded-xl text-sm text-white/70 hover:bg-white/[0.1] hover:text-white transition-all"
                    >
                      <Eye className="w-4 h-4" />
                      Visualizar Contrato
                    </button>
                    {lead.statusContrato !== 'assinado' && (
                      <button 
                        onClick={handleReenviarContrato}
                        disabled={reenviandoContrato}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-[#3A8DFF] text-white rounded-xl text-sm font-medium hover:bg-[#3A8DFF]/80 disabled:opacity-60"
                      >
                        {reenviandoContrato ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                        {reenviandoContrato ? "Reenviando..." : "Reenviar Contrato"}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-white/[0.05] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-white/30" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">Nenhum contrato cadastrado</h3>
                  <p className="text-white/50 mb-6">Adicione informações do contrato deste cliente</p>
                  <button
                    onClick={() => lead.formulario
                      ? router.push(`/dashboard/formulario/novo?id=${lead.formulario.id}`)
                      : void handleCriarFormulario()}
                    disabled={criandoFormulario}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#3A8DFF] text-white rounded-xl font-medium hover:bg-[#3A8DFF]/80 transition-colors disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar Contrato
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab: Histórico */}
          {activeTab === "historico" && (
            <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <History className="w-5 h-5 text-[#3A8DFF]" />
                Histórico de Atividades
              </h2>
              
              <div className="space-y-4">
                {history.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-white/[0.05] rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <History className="w-8 h-8 text-white/30" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-2">Nenhuma atividade registrada</h3>
                    <p className="text-white/50">O histórico de atividades aparecerá aqui</p>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-white/[0.1]"></div>
                    
                    {history.map((item) => (
                      <div key={item.id} className="relative pl-10 pb-6 last:pb-0">
                        <div className="absolute left-2.5 w-3 h-3 bg-[#3A8DFF] rounded-full border-2 border-[#0a0f1a]"></div>
                        <div className="bg-white/[0.03] rounded-xl p-4 border border-white/[0.05]">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-white">{item.action}</h4>
                            <span className="text-xs text-white/40">{formatDate(item.date)}</span>
                          </div>
                          <p className="text-sm text-white/60">{item.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab: Feedback */}
          {activeTab === "feedback" && (
            <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#3A8DFF]" />
                Feedback para o Líder
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-white/70 mb-2 block">
                    Escreva suas observações sobre este cliente
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Digite aqui suas observações, pontos importantes, próximos passos..."
                    rows={6}
                    className="w-full px-4 py-3 bg-white/[0.05] border border-white/[0.08] rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:border-[#3A8DFF]/50 focus:bg-white/[0.08] transition-all resize-none"
                  />
                </div>
                
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveFeedback}
                    disabled={savingFeedback || !feedback.trim()}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#3A8DFF] text-white rounded-xl font-medium hover:bg-[#3A8DFF]/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingFeedback ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Salvar Feedback
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab: Formulário */}
          {activeTab === "formulario" && (
            <div className="bg-white/[0.03] backdrop-blur-xl rounded-[24px] border border-white/[0.08] p-6">
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#3A8DFF]" />
                Formulário do Cliente
              </h2>
              
              {lead.formulario ? (
                <div className="space-y-4">
                  <div className="border border-white/[0.08] rounded-xl p-5 hover:border-[#3A8DFF]/30 hover:bg-white/[0.02] transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                          <CheckCircle className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">
                            {lead.formulario.status === "COMPLETO" ? "Formulário Completo" : "Formulário em andamento"}
                          </h3>
                          <p className="text-sm text-white/50">
                            {lead.formulario.completedAt 
                              ? `Concluído em ${formatDateShort(lead.formulario.completedAt)}`
                              : `Criado em ${formatDateShort(lead.formulario.createdAt || lead.createdAt)}`
                            }
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleBaixarDossie}
                          disabled={gerandoDossie}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white/[0.06] border border-white/[0.1] text-white rounded-xl text-sm font-medium hover:bg-white/[0.1] transition-colors disabled:opacity-50"
                        >
                          {gerandoDossie ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                          {gerandoDossie ? "Gerando..." : "Baixar Dossiê (Word)"}
                        </button>
                        <Link
                          href={`/dashboard/formulario/novo?id=${lead.formulario.id}`}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#3A8DFF] text-white rounded-xl text-sm font-medium hover:bg-[#3A8DFF]/80 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          {lead.formulario.status === "COMPLETO" ? "Ver Formulário" : "Continuar Formulário"}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-white/[0.05] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <ClipboardList className="w-8 h-8 text-white/30" />
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">Nenhum formulário preenchido</h3>
                  <p className="text-white/50 mb-6">Este cliente ainda não possui um formulário</p>
                  <button
                    onClick={handleCriarFormulario}
                    disabled={criandoFormulario}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#3A8DFF] text-white rounded-xl font-medium hover:bg-[#3A8DFF]/80 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {criandoFormulario ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    {criandoFormulario ? "Criando..." : "Criar Formulário"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Visualização do Contrato */}
      {showContratoModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Header do Modal */}
            <div className="p-6 border-b border-slate-700 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#3A8DFF]/20 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-[#3A8DFF]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Contrato - {lead?.nome}</h3>
                  <p className="text-sm text-slate-400">Visualização do contrato gerado</p>
                </div>
              </div>
              <button onClick={handleFecharModal} className="p-2 hover:bg-slate-700 rounded-lg transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div className="flex-1 overflow-hidden p-6">
              {gerandoPdf ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="w-10 h-10 text-[#3A8DFF] animate-spin mx-auto mb-4" />
                    <p className="text-slate-400">Gerando PDF do contrato...</p>
                  </div>
                </div>
              ) : pdfUrl ? (
                <iframe 
                  src={pdfUrl} 
                  className="w-full h-[60vh] rounded-lg border border-slate-700" 
                  title="Visualização do Contrato" 
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-slate-400">Erro ao carregar o contrato</p>
                </div>
              )}
            </div>

            {/* Footer do Modal */}
            <div className="p-6 border-t border-slate-700 flex justify-end gap-3 shrink-0">
              <button 
                onClick={handleFecharModal}
                className="px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 transition-colors text-white"
              >
                Fechar
              </button>
              <button 
                onClick={handleBaixarPdf}
                disabled={!pdfUrl}
                className="px-5 py-2.5 rounded-xl bg-[#3A8DFF] hover:bg-[#3A8DFF]/80 transition-colors text-white font-medium flex items-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Baixar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
