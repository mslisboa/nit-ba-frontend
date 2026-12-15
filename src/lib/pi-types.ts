export type ModPI = "PTN" | "PRG" | "MRC" | "DI" | "IG" | "TCI";
export type EscopoPI = "RECORTE_BA" | "DOCUMENTO_EXATO_NACIONAL";
export type EtapaPatente = {
  estado: "CONCESSAO_PUBLICADA" | "EXAME_DOCUMENTADO" | "DEFERIMENTO_PUBLICADO" |
    "DEPOSITO_PUBLICADO" | "EXIGENCIA_FORMAL_PUBLICADA" |
    "EXIGENCIA_EXAME_PUBLICADA" | "EXIGENCIA_ANUIDADE_PUBLICADA" |
    "PEDIDO_PUBLICADO" | "INDEFERIMENTO_PUBLICADO" | "ARQUIVAMENTO_PUBLICADO" | "DEPOSITO_NAO_EFETUADO" |
    "RECURSO_PUBLICADO" | "RETOMADA_PUBLICADA" | "RETIRADA_OU_DESISTENCIA_PUBLICADA" | "ETAPA_NAO_CONFIRMADA";
  codigo: string | null;
  data: string | null;
  rpi?: string | null;
};
export type FontePI = { dataset_id: string; arquivo: string; zip: string; membro_sha256: string; zip_sha256: string; run_observacao: string; execucao_etl_id: string; raw_id: string; registro_logico: number; row_hash: string; url_oficial: string };
export type FonteClassificacaoIPC = Pick<FontePI, "arquivo" | "membro_sha256" | "raw_id" | "registro_logico" | "url_oficial"> &
  Partial<FontePI> & { dataset_id: "dados_abertos_inpi_ptn_ipc"; edicao: string };
export type FotoPI = { identidade: string; identidade_detalhamento: string; identidade_conferencia: string; identidade_derivadas: string; execucao_etl_id: string; verificado_utc: string; limites: string[] };
export type AchadoPI = { dimensao: string; codigo: string; campo: string; natureza: string; dataset_id: string; raw_id: string };
export type ItemPI = { processo_id: string; modalidade: ModPI; numero_original: string; titulos_originais: string[]; ano_entrada: number | null; estado_ano_entrada: string; ocorrencias_classificacoes: number; ocorrencias_despachos: number; situacao_juridica: string; acompanhamento_nit: string; achados: AchadoPI[] };
export type ResumoPI = { total: number; fotografia: FotoPI; modalidades: { modalidade: ModPI; processos_distintos: number; sem_titulo: number; sem_classificacoes: number; sem_despachos: number; com_alertas_datas: number }[]; series: { modalidade: ModPI; ano_entrada: number | null; processos_distintos: number }[] };
export type ListaPI = { total: number; pagina: number; por_pagina: number; items: ItemPI[]; anos_disponiveis: number[]; fotografia: FotoPI };
export type CategoriaPI = { dimensao: string; codigo_original: string; versao_original: string | null; descricao_original: string | null; estado_original: string | null; processos_distintos: number };
export type CategoriasPI = { total: number; items: CategoriaPI[] };
export type VinculoNitPI = {
  id_nit: string;
  nome_nit: string;
  status_validacao: "PENDENTE" | "CONFIRMADA" | "NAO_CONFIRMADA" | "INCONCLUSIVA";
  metodo_identificacao: "VINCULO_PESQUISADOR" | "NOME_INVENTOR" | "VINCULO_INSTITUICAO";
  referencia_evidencia?: string | null;
};
export type DetalhePI = { processo: ItemPI; fotografia: FotoPI; data_entrada_original: string | null; data_deposito_original: string | null; fonte_identidade_institucional: string; fontes_centrais: FontePI[]; fontes_associacao_institucional: FontePI[];
  reclassificacao_ipc?: { anteriores: (Omit<CategoriaPI, "processos_distintos"> & { fonte: FontePI | FonteClassificacaoIPC })[];
    rpi: number; codigo: string; data_publicacao: string; url_rpi: string };
  extincao_publicada?: { motivo: string; data_publicacao: string; data_efetiva: string | null; rpi: string; codigo: string; url_rpi: string };
  resumo_oficial?: { texto: string; edicao: string; url_fonte: string; registro_logico: number } | null;
  sigilo_inpi?: { estado: "SIGILO_NA_EDICAO" | "DIVERGENCIA_FONTES"; edicao: string; url_fonte: string;
    data_fim_sigilo: string | null; registro_bibliografia: number; rpi: string | null; url_rpi: string | null };
  bibliografia_inpi?: {
    edicao: string;
    url_fonte: string;
    data_publicacao: string | null;
    registro_bibliografia: number;
    titulo: string | null;
    registro_titulo: number | null;
    renumeracoes: { numero_anterior: string; registro_logico: number }[];
    vinculos: { papel: "origem" | "derivado"; numero_relacionado: string; tipo: string;
      data: string | null; registro_logico: number; no_recorte: boolean }[];
  };
  historico_inpi?: { edicao: string; url_fonte: string; despachos_adicionais: number; autorias_conferidas: number };
  fonte_autoria?: { edicao: string; arquivo: string; url_fonte: string };
  dados_desenho_inpi?: {
    edicao: string;
    url_fonte: string;
    registro_bibliografia: number;
    data_protocolo: string | null;
    data_publicacao: string | null;
    classificacoes_locarno: { codigo: string; edicao_locarno: string | null; registro_logico: number;
      descricao: string | null; descricao_original: string | null; fonte_descricao: string | null;
      fonte_divergencia: string | null }[];
  } | null;
  dados_inpi?: {
    edicao: string;
    url_fonte: string;
    registro_logico: number;
    sha256_bibliografia: string;
    sha256_viena: string;
    data_publicacao: string | null;
    data_concessao: string | null;
    data_vigencia: string | null;
    codigo_situacao: string | null;
    descricao_situacao: string | null;
    descricao_apresentacao: string | null;
    descricao_natureza: string | null;
    classificacoes_viena: { simbolo: string; descricao: string | null; revisao: string | null; registro_logico: number }[];
  } | null;
  classificacoes: (Omit<CategoriaPI, "processos_distintos"> & { fonte: FontePI | FonteClassificacaoIPC })[];
  despachos: { total: number; pagina: number; por_pagina: number; items: { codigo_original: string | null; descricao_original: string | null; data_publicacao_original: string | null; data_publicacao: string | null; rpi_original: string | null; fonte: FontePI }[] };
  participantes_resumo: { papel: string; ocorrencias: number }[]; lacunas: { dataset_filho: string; estado: string }[]; pendencias_por_estado: Record<string, number> };
