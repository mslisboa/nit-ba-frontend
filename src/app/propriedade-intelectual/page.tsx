import { ConsultaPI } from "@/components/perfil-pi";
import { FaixaGeral } from "@/components/visao-geral";
import type { FiltrosIniciaisPI, ModalidadeCatalogo } from "@/components/patentes";
import { situacaoPatente } from "@/lib/apresentacao";

const modalidades = new Set<string>(["PTN", "PRG", "MRC", "DI", "IG", "TCI"]);
const dimensoes: Record<ModalidadeCatalogo, string[]> = {
  PTN: ["IPC", "CAMPO_TEC"], PRG: ["TIPO_PROGRAMA"], MRC: ["NICE"], DI: ["LOCARNO"], IG: ["WIPO"], TCI: [],
};
const anoValido = (ano: string | string[] | undefined) =>
  typeof ano === "string" && /^[1-9]\d{3}$/.test(ano) ? ano : undefined;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const consulta = await searchParams;
  const texto = (campo: string, limite = 120) => {
    const valor = consulta[campo];
    return typeof valor === "string" && valor.length <= limite ? valor : undefined;
  };
  const modalidade = typeof consulta.modalidade === "string" && modalidades.has(consulta.modalidade)
    ? consulta.modalidade as ModalidadeCatalogo : undefined;
  const outrasInicial = consulta.modalidade === "OUTRAS";
  const status = modalidade === "PTN" && typeof consulta.status === "string" && Object.hasOwn(situacaoPatente, consulta.status)
    ? consulta.status : undefined;
  const instituicao = typeof consulta.instituicao === "string" && /^[a-f0-9]{64}$/.test(consulta.instituicao)
    ? consulta.instituicao : undefined;
  const territorio = typeof consulta.territorio === "string" && consulta.territorio.length <= 100 ? consulta.territorio : undefined;
  const busca = typeof consulta.q === "string" ? consulta.q.trim().slice(0, 200) : undefined;
  const anoEvento = anoValido(consulta.ano_evento);
  const somenteAtos = consulta.medida === "ATOS" || (consulta.medida !== "PEDIDOS" && !!anoEvento);
  const semAno = consulta.cobertura === "SEM_ANO";
  const ano = semAno ? "SEM_ANO" : anoEvento ? undefined : consulta.ano === "SEM_ANO" ? consulta.ano : anoValido(consulta.ano);
  const de = anoValido(consulta.ano_de);
  const ate = anoValido(consulta.ano_ate);
  const intervaloValido = !de || !ate || de <= ate;
  const anoDe = intervaloValido ? de : undefined;
  const anoAte = intervaloValido ? ate : undefined;
  const ocultar = consulta.ocultar_instituicao;
  const instituicoesOcultas = (Array.isArray(ocultar) ? ocultar : ocultar ? [ocultar] : [])
    .filter(id => /^[a-f0-9]{64}$/.test(id)).slice(0, 100);
  const dimensao = texto("dimensao");
  const codigo = texto("codigo", 200);
  const dimensoesValidas = modalidade ? dimensoes[modalidade] : Object.values(dimensoes).flat();
  const classe = dimensao && codigo && dimensoesValidas.includes(dimensao)
    ? JSON.stringify([dimensao, codigo, texto("versao") ?? null]) : undefined;
  const municipio = texto("municipio", 7);
  const filtrosIniciais: FiltrosIniciaisPI = {
    instituicao, territorio, anoEvento, busca, anoDe, anoAte, instituicoesOcultas, status, somenteAtos, classe,
    municipio: municipio && /^\d{7}$/.test(municipio) ? municipio : undefined,
    evento: texto("evento"),
    natureza: modalidade === "MRC" ? texto("natureza") : undefined,
    apresentacao: modalidade === "MRC" ? texto("apresentacao") : undefined,
    tipoIG: modalidade === "IG" ? texto("tipo_ig") : undefined,
    servico: modalidade === "TCI" ? texto("servico") : undefined,
  };

  return <>
    <FaixaGeral titulo="Propriedade intelectual" />
    <ConsultaPI key={JSON.stringify([modalidade, outrasInicial, ano, filtrosIniciais])}
      painelId="consulta-pi" modalidadeInicial={modalidade} outrasInicial={outrasInicial} anoInicial={ano}
      filtrosIniciais={filtrosIniciais} />
  </>;
}
