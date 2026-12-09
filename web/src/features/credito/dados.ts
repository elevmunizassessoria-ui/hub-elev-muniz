/**
 * Os dados de crédito, do banco (ligados em 09/12/2026): propostas, análises, garantias, compliance, comissões e
 * metas. O servidor já filtra pelo que cada um pode ver (o administrador vê tudo; os demais, o das operações deles).
 */
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { usePode } from "@/app/sessao";

/** Um parceiro cadastrado (Cadastros › Parceiros). */
export interface Parceiro {
  id: number;
  nome: string;
  tipo: string;
  documento: string;
  contato_nome: string;
  contato_cargo: string;
  telefone: string;
  email: string;
  comissao_padrao: number;
  prazo_resposta_dias: number;
  observacao: string;
  ativo: boolean;
  exemplo: boolean;
}

export type SituacaoProposta = "rascunho" | "enviada" | "contraproposta" | "aprovada" | "recusada" | "liberada" | "cancelada";

/** O nome de cada situação na tela. */
export const NOME_SITUACAO: Record<SituacaoProposta, string> = {
  rascunho: "Rascunho",
  enviada: "Em análise",
  contraproposta: "Contraproposta",
  aprovada: "Aprovada",
  recusada: "Recusada",
  liberada: "Liberada",
  cancelada: "Cancelada",
};

export interface Proposta {
  id: number;
  codigo: string;
  operacao_id: number;
  operacao_codigo: string;
  operacao_nome: string;
  operacao_situacao: "ativa" | "encerrada";
  cliente_id: number;
  cliente_nome: string;
  consultor_id: number | null;
  consultor_nome: string;
  parceiro_id: number | null;
  parceiro_nome: string;
  produto: string;
  valor_centavos: number;
  prazo_meses: number;
  taxa_mensal: number;
  garantia: string;
  situacao: SituacaoProposta;
  comissao_pct: number;
  enviada_em: string | null;
  respondida_em: string | null;
  liberada_em: string | null;
  valor_liberado_centavos: number | null;
  observacao: string;
  criado_em: string;
}

export interface Analise {
  id: number;
  codigo: string;
  cliente_id: number;
  cliente_nome: string;
  faturamento_centavos: number;
  divida_centavos: number;
  lucro_centavos: number;
  capacidade_centavos: number;
  endividamento: number | null;
  score: number | null;
  restricoes: string;
  consultado_em: string | null;
  valida_ate: string | null;
  risco: "Baixo" | "Médio" | "Alto";
  limite_centavos: number;
  parecer: string;
  criado_por: string;
}

export interface Garantia {
  id: number;
  codigo: string;
  cliente_id: number;
  cliente_nome: string;
  operacao_id: number | null;
  operacao_nome: string | null;
  tipo: string;
  descricao: string;
  valor_centavos: number;
  laudo_vence: string | null;
  situacao: "Em avaliação" | "Vigente" | "Liberada";
  situacao_exibida: string;
  observacao: string;
}

export type EstadoItem = "Ok" | "Atenção" | "Falta";

export interface LinhaCompliance {
  cliente_id: number;
  cliente_nome: string;
  kyc: EstadoItem;
  listas: EstadoItem;
  lgpd: EstadoItem;
  scr: EstadoItem;
  revisar_em: string | null;
  observacao: string;
  atualizado_por: string | null;
  atualizado_em: string | null;
  situacao: "Regular" | "Pendente" | "Irregular" | "Sem conferência";
}

export interface Comissao {
  id: number;
  codigo: string;
  proposta_id: number;
  proposta_codigo: string;
  operacao_id: number;
  operacao_nome: string;
  cliente_id: number;
  cliente_nome: string;
  parceiro_nome: string;
  consultor_id: number | null;
  consultor_nome: string;
  base_centavos: number;
  percentual: number;
  valor_centavos: number;
  repasse_pct: number;
  repasse_centavos: number;
  previsao: string | null;
  recebida_em: string | null;
  repassada_em: string | null;
  liberada_em: string | null;
  situacao: "A receber" | "A repassar" | "Concluída";
}

export interface Meta {
  consultor_id: number;
  consultor: string;
  mes: string;
  meta_centavos: number | null;
  realizado_centavos: number;
  propostas: number;
  liberadas: number;
}

export const CHAVES = {
  propostas: ["credito", "propostas"],
  analises: ["credito", "analises"],
  garantias: ["credito", "garantias"],
  compliance: ["credito", "compliance"],
  comissoes: ["comissoes"],
  metas: (mes: string) => ["credito", "metas", mes],
} as const;

export function usePropostas() {
  const pode = usePode("credito");
  return useQuery({ queryKey: CHAVES.propostas, queryFn: () => api<{ propostas: Proposta[] }>("/credito/propostas"), enabled: pode, select: (d) => d.propostas });
}

export function useAnalises() {
  return useQuery({ queryKey: CHAVES.analises, queryFn: () => api<{ analises: Analise[] }>("/credito/analises"), select: (d) => d.analises });
}

export function useGarantias() {
  return useQuery({ queryKey: CHAVES.garantias, queryFn: () => api<{ garantias: Garantia[]; tipos: string[] }>("/credito/garantias") });
}

export function useCompliance() {
  return useQuery({ queryKey: CHAVES.compliance, queryFn: () => api<{ compliance: LinhaCompliance[] }>("/credito/compliance"), select: (d) => d.compliance });
}

export function useComissoes() {
  const pode = usePode("comissoes");
  return useQuery({ queryKey: CHAVES.comissoes, queryFn: () => api<{ comissoes: Comissao[] }>("/comissoes"), enabled: pode, select: (d) => d.comissoes });
}

export function useMetas(mes: string) {
  return useQuery({ queryKey: CHAVES.metas(mes), queryFn: () => api<{ mes: string; metas: Meta[] }>(`/credito/metas?mes=${mes}`), select: (d) => d.metas });
}

/** A proposta "da vez" de cada operação: a liberada, senão a aprovada, senão a mais recente que não caiu. */
export function propostaPrincipal(lista: Proposta[]): Proposta | undefined {
  const ordem: SituacaoProposta[] = ["liberada", "aprovada", "contraproposta", "enviada", "rascunho", "recusada", "cancelada"];
  return [...lista].sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao) || b.id - a.id)[0];
}

/** Os indicadores de cada parceiro, a partir das propostas que foram para ele. */
export function indicadoresDoParceiro(propostas: Proposta[]) {
  return (parceiroId: number) => {
    const dele = propostas.filter((p) => p.parceiro_id === parceiroId && p.situacao !== "rascunho");
    const decididas = dele.filter((p) => ["aprovada", "recusada", "liberada"].includes(p.situacao));
    const aprovadas = decididas.filter((p) => p.situacao !== "recusada");
    const liberadas = dele.filter((p) => p.situacao === "liberada");
    return {
      propostas: dele.length,
      emAnalise: dele.filter((p) => p.situacao === "enviada" || p.situacao === "contraproposta").length,
      aprovadas: aprovadas.length,
      aprovacao: decididas.length ? Math.round((aprovadas.length / decididas.length) * 100) : null,
      volume: dele.reduce((t, p) => t + p.valor_centavos, 0),
      liberado: liberadas.reduce((t, p) => t + (p.valor_liberado_centavos ?? 0), 0),
      comissao: liberadas.reduce((t, p) => t + Math.round(((p.valor_liberado_centavos ?? 0) * p.comissao_pct) / 100), 0),
    };
  };
}

/** Modalidades de crédito com as faixas de taxa e prazo de mercado (só para o Simulador começar de algum lugar). */
export const PRODUTOS = [
  { nome: "Capital de giro", taxaMin: 1.45, taxaMax: 2.3, prazo: 36 },
  { nome: "Giro com garantia", taxaMin: 1.15, taxaMax: 1.75, prazo: 60 },
  { nome: "Antecipação de recebíveis", taxaMin: 1.6, taxaMax: 2.9, prazo: 6 },
  { nome: "Financiamento de veículos e frota", taxaMin: 1.2, taxaMax: 1.65, prazo: 60 },
  { nome: "Home equity empresarial", taxaMin: 0.99, taxaMax: 1.4, prazo: 120 },
  { nome: "Crédito rural", taxaMin: 0.85, taxaMax: 1.25, prazo: 84 },
];

/** "1.234,56" → 123456 (centavos). */
export function paraCentavos(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Math.round(Number(limpo) * 100);
  return Number.isFinite(n) ? n : 0;
}

/** 123456 → "1234,56" (para o campo de edição). */
export const deCentavos = (c: number | null | undefined) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");

export const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${String(v).replace(".", ",")}%`);

export const mesAtual = () => new Date().toISOString().slice(0, 7);

export interface Opcoes {
  clientes: { id: number; nome: string }[];
  operacoes: { id: number; codigo: string; nome: string; cliente_id: number; cliente_nome: string; situacao: string }[];
  parceiros: { id: number; nome: string; comissao_padrao: number }[];
  consultores: { id: number; nome: string }[];
  tipos_garantia: string[];
}

/** As listas dos formulários de crédito (clientes, operações, parceiros, consultores). */
export function useOpcoes(ligado = true) {
  return useQuery({ queryKey: ["credito", "opcoes"], queryFn: () => api<Opcoes>("/credito/opcoes"), enabled: ligado, staleTime: 30_000 });
}

export interface CartaoFunil {
  operacao_id: number;
  codigo: string;
  nome: string;
  cliente_id: number;
  cliente_nome: string;
  consultor_nome: string;
  etapa_id: number | null;
  etapa_nome: string;
  etapa_ordem: number;
  etapas: { id: number; nome: string; ordem: number; final: boolean }[];
  dias_na_etapa: number;
  sla: string;
  proposta: { id: number; codigo: string; parceiro_nome: string; produto: string; valor_centavos: number; situacao: SituacaoProposta } | null;
}

export function useFunil(ligado = true) {
  return useQuery({ queryKey: ["credito", "funil"], queryFn: () => api<{ cartoes: CartaoFunil[] }>("/credito/funil"), enabled: ligado, select: (d) => d.cartoes });
}
