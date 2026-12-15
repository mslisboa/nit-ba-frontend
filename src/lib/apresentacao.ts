import type { Instituicao, Total } from "./types";
import type { EtapaPatente, ModPI } from "./pi-types";

export const situacaoPatente: Record<EtapaPatente["estado"], { rotulo: string; etapa: string; descricao: string }> = {
  CONCESSAO_PUBLICADA: { rotulo: "Concedida", etapa: "Concessão publicada", descricao: "Há despacho de concessão com data." },
  EXAME_DOCUMENTADO: { rotulo: "Em exame", etapa: "Exame documentado", descricao: "O despacho indicado documenta a etapa de exame." },
  DEFERIMENTO_PUBLICADO: { rotulo: "Deferida", etapa: "Deferimento publicado", descricao: "O despacho indicado registra o deferimento do pedido." },
  DEPOSITO_PUBLICADO: { rotulo: "Depósito publicado", etapa: "Confirmação do depósito", descricao: "O INPI publicou a confirmação do depósito após a conferência formal preliminar." },
  EXIGENCIA_FORMAL_PUBLICADA: { rotulo: "Exigência formal publicada", etapa: "Exame formal preliminar", descricao: "O INPI publicou uma solicitação de ajuste na documentação do pedido." },
  EXIGENCIA_EXAME_PUBLICADA: { rotulo: "Exigência para exame", etapa: "Exigência publicada", descricao: "O INPI publicou uma exigência para dar continuidade ao exame do pedido." },
  EXIGENCIA_ANUIDADE_PUBLICADA: { rotulo: "Exigência de anuidade publicada", etapa: "Complementação de anuidade", descricao: "O INPI publicou uma exigência para regularizar o pagamento da anuidade do pedido." },
  PEDIDO_PUBLICADO: { rotulo: "Pedido publicado", etapa: "Publicação do pedido", descricao: "O despacho indicado registra a divulgação do pedido na RPI." },
  INDEFERIMENTO_PUBLICADO: { rotulo: "Indeferimento publicado", etapa: "Decisão sobre o pedido", descricao: "O despacho indicado registra o indeferimento ou a manutenção da decisão." },
  ARQUIVAMENTO_PUBLICADO: { rotulo: "Arquivamento publicado", etapa: "Arquivamento do pedido", descricao: "O despacho indicado registra o arquivamento ou a sua manutenção." },
  DEPOSITO_NAO_EFETUADO: { rotulo: "Depósito não efetuado", etapa: "Ato sobre o depósito", descricao: "O despacho indicado registra o arquivamento da documentação ou a anulação da numeração." },
  RECURSO_PUBLICADO: { rotulo: "Recurso publicado", etapa: "Recurso contra o indeferimento", descricao: "O despacho indicado comunica a apresentação de um recurso." },
  RETOMADA_PUBLICADA: { rotulo: "Retomada publicada", etapa: "Desarquivamento ou restauração", descricao: "O despacho indicado registra a retomada do pedido." },
  RETIRADA_OU_DESISTENCIA_PUBLICADA: { rotulo: "Retirada ou desistência", etapa: "Homologação publicada", descricao: "O despacho indicado homologa a retirada ou a desistência do pedido." },
  ETAPA_NAO_CONFIRMADA: { rotulo: "Não confirmada", etapa: "Etapa não confirmada", descricao: "Os despachos disponíveis não permitem identificar a etapa com segurança." },
};

export function dataLegivel(valor: string | null | undefined) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]|$)/.exec(valor?.trim() ?? "");
  const br = /^(\d{2})\/(\d{2})\/(\d{4})(?: |$)/.exec(valor?.trim() ?? "");
  const [ano, mes, dia] = iso ? [iso[1], iso[2], iso[3]] : br ? [br[3], br[2], br[1]] : [];
  if (!ano || !mes || !dia) return null;
  const data = new Date(Date.UTC(+ano, +mes - 1, +dia));
  return data.getUTCFullYear() === +ano && data.getUTCMonth() === +mes - 1 && data.getUTCDate() === +dia
    ? `${dia}/${mes}/${ano}` : null;
}

export const modalidades = [["PTN", "Patentes"], ["PRG", "Programas de computador"], ["MRC", "Marcas"], ["DI", "Desenho industrial"]] as const;
export type ModalidadeIndicador = (typeof modalidades)[number][0];

export const modalidadesGraficosPI = [
  ["PTN", "Patentes", "PT"], ["PRG", "Programas de computador", "SW"], ["MRC", "Marcas", "MR"],
  ["DI", "Desenhos industriais", "DI"], ["IG", "Indicações geográficas", "IG"], ["TCI", "Topografias de circuitos integrados", "TCI"],
] as const;
export const coresModalidadesPI = {
  PTN: "#2254c6",
  PRG: "#08796d",
  MRC: "#a34a17",
  DI: "#7845a3",
  IG: "#85630a",
  TCI: "#485c71",
} satisfies Record<ModPI, string>;
export const numero = (n: number) => n.toLocaleString("pt-BR");
export const plural = (n: number, singular: string, varios: string) => n === 1 ? singular : varios;

export function papelLocalizacao(papel: string) {
  return ({ "REITORIA": "Reitoria", "ADMINISTRAÇÃO CENTRAL": "Administração central",
    "SEDE ADMINISTRATIVA / REITORIA": "Sede administrativa / reitoria", "SEDE INSTITUCIONAL": "Sede institucional",
    "CAMPUS / ENDEREÇO INSTITUCIONAL": "Campus / endereço institucional", "CAMPUS SEDE / REITORIA": "Campus sede / reitoria",
    "SEDE": "Sede", "CAMPUS": "Campus", "UNIDADE": "Unidade" } as Record<string, string>)[papel] ?? papel;
}

const nucleoInovacao = "Núcleo de Inovação Tecnológica";
const nucleoIfBaiano = "Núcleo de Inovação e Tecnologia";
const estruturaNaoConfirmada = "Estrutura local de inovação não confirmada";

export function nomeInstituicao(item: Pick<Instituicao, "sigla" | "nome">) {
  return item.sigla === "UNIVASF" ? item.nome.replace(/^Fundação\s+/i, "") : item.nome;
}

export function nomeEstrutura(item: Pick<Instituicao, "estrutura" | "estado_estrutura">) {
  if (item.estrutura === `${nucleoInovacao} (NIT do IF Baiano)`) return `${nucleoIfBaiano} (NIT do IF Baiano)`;
  return !item.estrutura || item.estrutura.startsWith("PENDENTE") ? estruturaNaoConfirmada : item.estrutura;
}

const identidadesEstrutura: Record<string, { nome?: string; descricao: string }> = {
  "Departamento de Inovação (DINOV)": { nome: "DINOV", descricao: "Departamento de Inovação" },
  [nucleoIfBaiano]: { descricao: nucleoIfBaiano },
  [`${nucleoIfBaiano} (NIT do IF Baiano)`]: { descricao: nucleoIfBaiano },
  "Agência de Inovação da UEFS (InovaUEFS)": { nome: "Inova UEFS", descricao: "Agência de Inovação da UEFS" },
  "NIT vinculado à GICT / PROPPI; Gerência de Inovação Científica e Tecnológica": { descricao: nucleoInovacao },
  [`${nucleoInovacao} (NIT-UESC)`]: { descricao: nucleoInovacao },
  "Coordenação de Criação e Inovação (CI/CCI), PRPPG": { nome: "CI/CCI", descricao: "Coordenação de Criação e Inovação (PRPPG)" },
  "SITDR, incluindo NPITT (Núcleo de Propriedade Intelectual e Transferência de Tecnologia)": {
    nome: "NPITT", descricao: "Núcleo de Propriedade Intelectual e Transferência de Tecnologia (SITDR)",
  },
  "Coordenação de Criação e Inovação (CINOVA)": { nome: "CINOVA", descricao: "Coordenação de Criação e Inovação" },
  "Agência UNEB de Inovação (AUI)": { nome: "AUI", descricao: "Agência UNEB de Inovação" },
};

export function identidadeEstrutura(item: Pick<Instituicao, "sigla" | "estrutura" | "estado_estrutura">) {
  const estrutura = nomeEstrutura(item).trim();
  const identidade = item.sigla === "UFBA"
    ? { descricao: nucleoInovacao }
    : identidadesEstrutura[estrutura];
  if (identidade) {
    return { titulo: `NIT - ${identidade.nome ?? item.sigla}`, descricao: identidade.descricao };
  }
  if (estrutura === nucleoInovacao || estrutura === estruturaNaoConfirmada) {
    return { titulo: `NIT - ${item.sigla}`, descricao: estrutura };
  }
  const nome = estrutura.replace(/^NIT(?:\s*-\s*|\s+|$)/i, "").trim();
  return { titulo: `NIT - ${nome || item.sigla}` };
}

export function estadoInstitucional(estado: string) {
  return ({ "ESTRUTURA DOCUMENTADA NO PERÍODO DA FONTE": "Estrutura documentada para o período da fonte",
    "COMPETÊNCIA LOCAL ATUAL PENDENTE": "Competência local pendente de confirmação",
    "ATUAÇÃO/ATIVIDADE RELATADA NO PERÍODO DA FONTE": "Atuação ou atividade relatada no período da fonte",
    "PENDENTE CONTRATO/EXECUÇÃO COMPROBATÓRIA": "Execução de transferência pendente de comprovação",
    "NÃO DEMONSTRADO PARA PROCESSOS ESPECÍFICOS": "Não demonstrado para processos específicos" } as Record<string, string>)[estado] ?? estado;
}

export function estadoMedida(total: Total | undefined) {
  if (!total) return "Medida não disponível nesta consulta";
  if (total.processos !== null) return "Quantidade observada neste escopo";
  if (total.estado.includes("SEM_OCORRENCIA") || total.estado.includes("SEM OCORRÊNCIA")) {
    return "Sem ocorrência neste escopo; não permite concluir produção zero";
  }
  return "Informação não consolidada para esta medida";
}

export function legendaMedida(total: Total | undefined) {
  if (!total) return "medida não disponível";
  if (total.processos !== null) return `${plural(total.processos, "pedido", "pedidos")} no recorte BA`;
  return estadoMedida(total).startsWith("Sem ocorrência") ? "sem ocorrência no recorte" : "informação não consolidada";
}

export function nomeModalidade(codigo: string) {
  return modalidades.find(([mod]) => mod === codigo)?.[1] ??
    ({ IG: "Indicações geográficas", TCI: "Topografias de circuitos integrados", CTT: "Processos contratuais CTT" } as Record<string, string>)[codigo] ?? codigo;
}

export function papelParticipacao(papel: string) {
  return ({ depositante: "Depositante", cedente: "Cedente", cessionario: "Cessionário" } as Record<string, string>)[papel] ?? papel;
}

export function dimensaoClassificacao(dimensao: string) {
  return ({ IPC: "IPC", CAMPO_TEC: "Campo tecnológico", TIPO_PROGRAMA: "Tipo de programa",
    NICE: "Nice", LOCARNO: "Locarno" } as Record<string, string>)[dimensao] ?? dimensao;
}

export function estadoCategoria(estado: string, classe: string) {
  if (classe) return `Situação da classe: código ${classe} da fonte`;
  return ({ CATEGORIA_OBSERVADA: "Categoria informada", SEM_CATEGORIA_PREENCHIDA: "Categoria não preenchida na fonte" } as Record<string, string>)[estado] ?? estado;
}

export function naturezaEvidencia(natureza: string) {
  return ({ "ATUAÇÃO AUTODECLARADA": "Atuação autodeclarada", "COTITULARIDADE RELATADA": "Cotitularidade relatada",
    "RENDIMENTO AUTODECLARADO": "Rendimento autodeclarado", "ATUAÇÃO RELATADA": "Atuação relatada", "NORMA": "Norma",
    "ATIVIDADE REALIZADA RELATADA": "Atividade realizada, conforme relato", "ATIVIDADE PREVISTA": "Atividade prevista",
    "EVENTO ANUNCIADO": "Evento anunciado", "PORTFÓLIO / OFERTA": "Portfólio / oferta", "AGENDA / ATIVIDADE PREVISTA": "Agenda / atividade prevista",
    "INAUGURAÇÃO RELATADA": "Inauguração relatada", "EVENTO DIVULGADO": "Evento divulgado", "PROCEDIMENTO": "Procedimento" } as Record<string, string>)[natureza] ?? natureza;
}
