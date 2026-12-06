"use client";

import Link from "next/link";
import { useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { numero } from "@/lib/apresentacao";
import type { PresencaTerritorialData } from "@/lib/types";
import mapa from "@/lib/territorios-mapa.json";
import { baseCatalogoPI, type ModalidadeCatalogo, type ResumoCatalogoPI } from "./patentes";
import { ComparacaoInstitucional, FiltrosPeriodo, pontosNoPeriodo, type IntervaloAnual, type SeriesInstitucionais } from "./comparacao-institucional";
import styles from "./indicadores-jd.module.css";

const modalidades = [
  ["PTN", "Patentes", "PT"], ["PRG", "Programas de computador", "SW"], ["MRC", "Marcas", "MR"],
  ["DI", "Desenhos industriais", "DI"], ["IG", "Indicações geográficas", "IG"], ["TCI", "Topografias de circuitos integrados", "TCI"],
] as const;

const coresInstituicoes = ["#2156d9", "#a33f17", "#087861", "#8a398e", "#993b63", "#766100", "#52677b",
  "#6824af", "#006f9d", "#b82e28", "#526814", "#aa5700", "#37438a"];

type AnoPI = ResumoCatalogoPI["series"][number];
type OpcoesPI = { instituicoes: { id: string; sigla: string; nome: string }[] };
type ResumoIndicadores = ResumoCatalogoPI & {
  series_institucionais?: SeriesInstitucionais;
  pedidos_por_vinculo?: { ano: number | null; total: number; instituicoes: string[] }[];
};
type Presenca = PresencaTerritorialData["items"][number];

function consultaPI(modalidade: ModalidadeCatalogo, filtros: URLSearchParams, ano?: AnoPI["ano"], publicacao = false) {
  const params = new URLSearchParams(filtros);
  params.set("modalidade", modalidade);
  if (ano !== undefined) {
    if (publicacao && ano !== null) params.set("ano_evento", String(ano));
    else params.set("ano", ano === null ? "SEM_ANO" : String(ano));
  }
  return `/propriedade-intelectual?${params}#consulta-pi`;
}

function agruparPresenca(itens: Presenca[], campo: "territorio" | "municipio") {
  const grupos = new Map<string, { instituicoes: number; unidades: number }>();
  for (const item of itens) {
    const grupo = grupos.get(item[campo]) ?? { instituicoes: 0, unidades: 0 };
    if (item.tipo === "UNIDADE") grupo.unidades++;
    else grupo.instituicoes++;
    grupos.set(item[campo], grupo);
  }
  return [...grupos].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
}

function QuadroPresenca({ dados, campo, titulo }: {
  dados: Presenca[]; campo: "territorio" | "municipio"; titulo: string;
}) {
  const grupos = agruparPresenca(dados, campo);
  return <div className="jd-panel">
    <h3>{titulo}</h3>
    <div className="jd-table-wrap">
      <table className={styles.tabela} aria-label={titulo}>
        <thead><tr><th scope="col">{campo === "territorio" ? "Território" : "Município"}</th>
          <th scope="col">Instituições</th><th scope="col">Campi / unidades</th></tr></thead>
        <tbody>{grupos.map(([nome, grupo]) => <tr key={nome}>
          <th scope="row">{nome}</th><td>{numero(grupo.instituicoes)}</td><td>{numero(grupo.unidades)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!grupos.length && <p>Nenhum vínculo territorial publicado.</p>}
  </div>;
}

function PresencaNosIndicadores() {
  const { data, erro, repetir } = useConsulta<PresencaTerritorialData>("/api/jd/presenca-territorial");
  const totalTerritorios = data && new Set(data.items.map(item => item.territorio)).size;
  return <section aria-labelledby="titulo-presenca-indicadores">
    <h2 id="titulo-presenca-indicadores">Presença institucional</h2>
    {erro ? <p role="alert">{erro} <button type="button" onClick={repetir}>Tentar novamente</button></p> :
      data ? <>
        <p><strong>{numero(totalTerritorios ?? 0)} de {numero(mapa.length)} territórios</strong> têm vínculos publicados.
          As tabelas contam referências cadastradas de sede, campus ou unidade.</p>
        <div className={styles.paineis}>
          <QuadroPresenca dados={data.items} campo="territorio" titulo="Por território" />
          <QuadroPresenca dados={data.items} campo="municipio" titulo="Por município" />
        </div>
        <p><Link className="jd-source" href="/#presenca-territorial">Abrir mapa de presença institucional</Link></p>
      </> : <p role="status">Consultando a presença institucional…</p>}
  </section>;
}

export function IndicadoresJD() {
  const [periodo, setPeriodo] = useState<IntervaloAnual>({ inicial: "", final: "" });
  const [ocultas, setOcultas] = useState<string[]>([]);
  const opcoes = useConsulta<OpcoesPI>("/api/jd/patentes/opcoes");
  const instituicoes = opcoes.data?.instituicoes.map((item, indice) => ({
    ...item, cor: coresInstituicoes[indice] ?? `hsl(${indice * 137.5} 65% 32%)`,
  }));
  const rota = (codigo: ModalidadeCatalogo) => `${baseCatalogoPI(codigo)}/resumo?por_instituicao=true`;
  const patentes = useConsulta<ResumoIndicadores>(rota("PTN"));
  const programas = useConsulta<ResumoIndicadores>(rota("PRG"));
  const marcas = useConsulta<ResumoIndicadores>(rota("MRC"));
  const desenhos = useConsulta<ResumoIndicadores>(rota("DI"));
  const indicacoes = useConsulta<ResumoIndicadores>(rota("IG"));
  const topografias = useConsulta<ResumoIndicadores>(rota("TCI"));
  const consultas = { PTN: patentes, PRG: programas, MRC: marcas, DI: desenhos, IG: indicacoes, TCI: topografias };
  const anosRegistrados = Object.values(consultas).flatMap(({ data }) =>
    data ? [...data.series, ...(data.atos_observados?.series ?? [])].flatMap(({ ano }) => ano === null ? [] : [ano]) : []);
  const primeiroAno = Math.min(...anosRegistrados);
  const anos = anosRegistrados.length ? Array.from({ length: Math.max(...anosRegistrados) - primeiroAno + 1 },
    (_, indice) => String(primeiroAno + indice)) : [];
  const filtros = new URLSearchParams();
  if (periodo.inicial) filtros.set("ano_de", periodo.inicial);
  if (periodo.final) filtros.set("ano_ate", periodo.final);
  ocultas.forEach(id => filtros.append("ocultar_instituicao", id));
  const falhas = Object.values(consultas).filter(consulta => consulta.erro);

  return <div className={styles.conteudo}>
    <h2 id="titulo-pi-indicadores">Propriedade intelectual</h2>
    <div className={styles.faixaFixa}>
      <nav className={styles.cartoes} aria-label="Indicadores de propriedade intelectual">
        {modalidades.map(([codigo, rotulo, icone]) => {
          const consulta = consultas[codigo];
          const contagem = consulta.data;
          const pendente = contagem?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
          const serie = ocultas.length ? contagem?.pedidos_por_vinculo?.filter(grupo =>
            grupo.instituicoes.some(id => !ocultas.includes(id))) : contagem?.series;
          const total = serie && pontosNoPeriodo(serie, periodo).reduce((soma, ponto) => soma + ponto.total, 0);
          const valor = consulta.erro ? "Indisponível" : total === undefined ? "…" : pendente ? "A confirmar" : numero(total);
          return <Link key={codigo} className={styles.cartao} href={consultaPI(codigo, filtros)}>
            <span className={styles.icone} aria-hidden="true">{icone}</span>
            <span><strong>{valor}</strong><b>{rotulo}</b></span>
          </Link>;
        })}
      </nav>
    </div>
    <section aria-labelledby="titulo-pi-indicadores">
      {opcoes.erro && <p role="alert">{opcoes.erro} <button type="button" onClick={opcoes.repetir}>Tentar novamente</button></p>}
      {falhas.length > 0 && <p role="alert">Parte dos dados gráficos está indisponível.{" "}
        <button type="button" onClick={() => falhas.forEach(consulta => consulta.repetir())}>Tentar novamente</button></p>}
      <div className={styles.seriesAnuais}>
        {modalidades.map(([codigo, rotulo]) => {
          const { data: dados, erro } = consultas[codigo];
          const atos = dados?.atos_observados;
          const pendente = dados?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
          const tituloId = `titulo-serie-${codigo}`;

          return <section className="jd-panel" key={codigo} aria-labelledby={tituloId}>
            {erro || opcoes.erro || !dados || !instituicoes ? <>
              <h3 id={tituloId}>{rotulo}</h3>
              {erro || opcoes.erro ? <p>As séries desta modalidade estão indisponíveis nesta consulta.</p> :
                <p role="status">Consultando séries…</p>}
            </> :
                <ComparacaoInstitucional instituicoes={instituicoes} dados={dados.series_institucionais ?? {}} modalidade={rotulo}
                  tituloId={tituloId} periodo={periodo} controlesPeriodo={<FiltrosPeriodo anos={anos} periodo={periodo} alterar={setPeriodo} />}
                  ocultas={ocultas} alternarInstituicao={id => setOcultas(atuais => atuais.includes(id) ? atuais.filter(atual => atual !== id) : [...atuais, id])}
                  pedidosPendentes={pendente} rotuloAtos={atos?.total != null ? atos.rotulo : undefined}
                  destino={(id, ano, publicacao) => consultaPI(codigo, new URLSearchParams({ instituicao: id }), ano, publicacao)} />}
          </section>;
        })}
      </div>
      <p><Link className="jd-source" href="/cobertura">Consultar fontes e cobertura</Link></p>
    </section>
    <PresencaNosIndicadores />
    <section className={styles.lacunas} aria-label="Integrações pendentes">
      <p><strong>Criadores</strong> · A integrar</p>
      <p><strong>Tecnologias</strong> · A integrar</p>
    </section>
  </div>;
}
