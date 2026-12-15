export const modalidadesCriadores = {
  PTN: "Patentes",
  PRG: "Programas de computador",
  DI: "Desenhos industriais",
} as const;

export type ModalidadeCriador = keyof typeof modalidadesCriadores;
export type InstituicaoPedido = { id: string; sigla: string; nome: string };
export type PedidoCriador = {
  processo_id: string;
  modalidade: ModalidadeCriador;
  numero: string;
  ano: number | null;
  titulo: string | null;
  instituicoes: InstituicaoPedido[];
  autores_documentados?: string[];
  ficha?: ItemCatalogoPI;
};

// O catálogo recebe evidências com uma chave da fonte. A importação de perfis SIMCC pode
// fornecer identificadores próprios sem associar pessoas apenas pela coincidência do nome.
export type AutoriaDocumentada = {
  chave: string;
  nome: string;
  pedido: PedidoCriador;
};

export type Criador = { id: string; nome: string; pedidos: PedidoCriador[]; instituicoes: InstituicaoPedido[] };
export type CatalogoCriadoresData = {
  items: Criador[];
  pagina: number;
  paginas: number;
  instituicoes: InstituicaoPedido[];
  totais: {
    nomes: number;
    pedidos: number;
    instituicoes: number;
    modalidades: Record<ModalidadeCriador, number>;
  };
};

export const normalizarNomeCriador = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();

export function contarCriadoresPorInstituicao(autorias: AutoriaDocumentada[]): Record<string, number> {
  const porInstituicao = new Map<string, Set<string>>();
  for (const { chave, pedido } of autorias) {
    for (const { id } of pedido.instituicoes) {
      const criadores = porInstituicao.get(id) ?? new Set<string>();
      criadores.add(chave);
      porInstituicao.set(id, criadores);
    }
  }
  return Object.fromEntries([...porInstituicao].map(([id, criadores]) => [id, criadores.size]));
}

function instituicoesDosPedidos(pedidos: PedidoCriador[]) {
  return [...new Map(pedidos.flatMap(pedido => pedido.instituicoes.map(inst => [inst.id, inst] as const))).values()]
    .sort((a, b) => a.sigla.localeCompare(b.sigla, "pt-BR"));
}

export function consultarCriadores(autorias: AutoriaDocumentada[], params: URLSearchParams): CatalogoCriadoresData {
  const termos = normalizarNomeCriador(params.get("q")?.slice(0, 160) ?? "").split(" ").filter(Boolean);
  const instituicao = params.get("instituicao");
  const modalidade = params.get("modalidade");
  const perfil = params.get("perfil");
  const porCriador = new Map<string, { nome: string; pedidos: Map<string, PedidoCriador> }>();
  const pedidos = new Map<string, PedidoCriador>();

  for (const { chave, nome, pedido } of autorias) {
    if (perfil && chave !== perfil) continue;
    if (instituicao && !pedido.instituicoes.some(inst => inst.id === instituicao)) continue;
    if (modalidade && pedido.modalidade !== modalidade) continue;
    const nomeNormalizado = normalizarNomeCriador(nome);
    if (!termos.every(termo => nomeNormalizado.includes(termo))) continue;
    const criador = porCriador.get(chave) ?? { nome, pedidos: new Map() };
    criador.pedidos.set(pedido.processo_id, pedido);
    porCriador.set(chave, criador);
    pedidos.set(pedido.processo_id, pedido);
  }

  const ordemAlfabetica = params.get("ordem") === "nome";
  const lista = [...porCriador].map(([id, criador]) => {
    const pedidos = [...criador.pedidos.values()].sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0) || a.numero.localeCompare(b.numero));
    return { id, nome: criador.nome, pedidos, instituicoes: instituicoesDosPedidos(pedidos) };
  }).sort((a, b) => (ordemAlfabetica ? 0 : b.pedidos.length - a.pedidos.length) || a.nome.localeCompare(b.nome, "pt-BR"));

  const modalidades = { PTN: 0, PRG: 0, DI: 0 };
  for (const pedido of pedidos.values()) modalidades[pedido.modalidade]++;
  const tamanho = Math.max(1, Math.min(24, Math.trunc(Number(params.get("por_pagina"))) || 18));
  const paginas = Math.max(1, Math.ceil(lista.length / tamanho));
  const pagina = Math.max(1, Math.min(paginas, Math.trunc(Number(params.get("pagina"))) || 1));
  return {
    items: lista.slice((pagina - 1) * tamanho, pagina * tamanho),
    pagina, paginas,
    instituicoes: instituicoesDosPedidos(autorias.map(autoria => autoria.pedido)),
    totais: { nomes: lista.length, pedidos: pedidos.size, instituicoes: instituicoesDosPedidos([...pedidos.values()]).length, modalidades },
  };
}
import type { ItemCatalogoPI } from "@/components/lista-processos-pi";
