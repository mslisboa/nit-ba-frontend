"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { modalidadesGraficosPI as modalidades, numero } from "@/lib/apresentacao";
import type { Lista, PresencaTerritorialData } from "@/lib/types";
import mapa from "@/lib/territorios-mapa.json";
import { baseCatalogoPI, type ModalidadeCatalogo, type ResumoCatalogoPI } from "./patentes";
import { IconeModalidade } from "./icone-modalidade";
import { AjudaCampoPI } from "./ajuda-campo-pi";
import { FaixaIndicadoresPI } from "./faixa-indicadores-pi";
import { anosDoPeriodo, ComparacaoInstitucional, FiltrosPeriodo, pontosNoPeriodo, SeriePorModalidade, type IntervaloAnual, type SeriesInstitucionais } from "./comparacao-institucional";
import styles from "./indicadores-jd.module.css";

const coresInstituicoes = ["#2156d9", "#a33f17", "#087861", "#8a398e", "#993b63", "#766100", "#52677b",
  "#6824af", "#006f9d", "#b82e28", "#526814", "#aa5700", "#37438a"];

type AnoPI = ResumoCatalogoPI["series"][number];
type OpcoesPI = { instituicoes: { id: string; sigla: string; nome: string }[] };
type ResumoIndicadores = ResumoCatalogoPI & {
  series_institucionais?: SeriesInstitucionais;
  pedidos_por_vinculo?: { ano: number | null; total: number; instituicoes: string[] }[];
};
type Presenca = PresencaTerritorialData["items"][number];

const idGrafico = (modalidade: ModalidadeCatalogo) => `grafico-${modalidade.toLowerCase()}`;

function consultaPI(modalidade: ModalidadeCatalogo | undefined, ano: AnoPI["ano"], instituicao?: string, ocultas: string[] = []) {
  const params = new URLSearchParams({ ano: ano === null ? "SEM_ANO" : String(ano) });
  if (modalidade) params.set("modalidade", modalidade);
  if (instituicao) params.set("instituicao", instituicao);
  ocultas.forEach(id => params.append("ocultar_instituicao", id));
  return `/propriedade-intelectual?${params}#consulta-pi`;
}

function CompararNits({ referencias, consultas, anos, periodo, alterarPeriodo }: {
  referencias: OpcoesPI["instituicoes"];
  consultas: Record<ModalidadeCatalogo, { data?: ResumoIndicadores; erro?: string }>;
  anos: string[];
  periodo: IntervaloAnual;
  alterarPeriodo: (periodo: IntervaloAnual) => void;
}) {
  const selecaoPadrao = referencias.filter(item => item.sigla === "UFBA" || item.sigla === "UNEB").map(item => item.id);
  const [selecionadas, setSelecionadas] = useState(selecaoPadrao);
  const [modalidade, setModalidade] = useState<ModalidadeCatalogo | "">("");
  const opcoes = [...referencias].sort((a, b) => a.sigla.localeCompare(b.sigla, "pt-BR"));
  const escolhidas = opcoes.filter(item => selecionadas.includes(item.id));

  return <section className="jd-panel" aria-labelledby="titulo-comparar-nits">
    <div className={styles.tituloComparacao}>
      <h2 id="titulo-comparar-nits">Cooperação entre NITs</h2>
      <AjudaCampoPI campo="os pedidos em comum">
        Um pedido conta uma vez se estiver vinculado a todos os NITs selecionados. Se nenhum atender a esse critério, o total é zero.
      </AjudaCampoPI>
    </div>
    <fieldset className={styles.nitsComparacao}>
      <legend>NITs selecionados</legend>
      <div className={styles.opcoesComparacao}>
        {opcoes.map(item => <label key={item.id} title={item.nome}>
          <input type="checkbox" checked={selecionadas.includes(item.id)} onChange={event => {
            const marcado = event.target.checked;
            setSelecionadas(atuais => marcado ? [...atuais, item.id] : atuais.filter(id => id !== item.id));
          }} />
          {item.sigla}
        </label>)}
      </div>
    </fieldset>
      <div className={styles.filtrosComparacao}>
        <label>Modalidade
          <select value={modalidade} onChange={event => setModalidade(event.target.value as ModalidadeCatalogo | "")}>
            <option value="">Todas as modalidades</option>
            {modalidades.map(([codigo, rotulo]) => <option key={codigo} value={codigo}>{rotulo}</option>)}
          </select>
        </label>
        <FiltrosPeriodo anos={anos} periodo={periodo} alterar={alterarPeriodo} />
        <button className={`jd-button ${styles.limparComparacao}`} type="button" onClick={() => {
          setSelecionadas(selecaoPadrao);
          setModalidade("");
          alterarPeriodo({ inicial: "", final: "" });
        }}>Limpar filtros</button>
      </div>
      {escolhidas.length < 2 ? <p role="status">Selecione pelo menos dois NITs para ver os pedidos em comum.</p> : <>
      <div className="jd-table-wrap" tabIndex={0} role="region" aria-label="Tabela de cooperação entre NITs">
        <table className={styles.tabela} aria-labelledby="titulo-comparar-nits">
          <thead><tr><th scope="col">Modalidade</th>
            {escolhidas.map(item => <th scope="col" key={item.id} title={item.nome}>{item.sigla}</th>)}
            <th scope="col">Pedidos em comum</th></tr></thead>
          <tbody>{modalidades.filter(([codigo]) => !modalidade || codigo === modalidade).map(([codigo, rotulo]) => {
            const { data, erro } = consultas[codigo];
            const lacuna = erro ? "Indisponível" : !data ? "Consultando…" :
              data.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA" ? "A confirmar" :
              !data.pedidos_por_vinculo ? "Indisponível" : null;
            if (lacuna) return <tr key={codigo}><th scope="row">{rotulo}</th><td colSpan={escolhidas.length + 1}>{lacuna}</td></tr>;

            const totais = new Map<string, number>();
            let emComum = 0;
            for (const grupo of pontosNoPeriodo(data?.pedidos_por_vinculo ?? [], periodo)) {
              const vinculadas = escolhidas.filter(item => grupo.instituicoes.includes(item.id));
              for (const { id } of vinculadas) totais.set(id, (totais.get(id) ?? 0) + grupo.total);
              if (vinculadas.length === escolhidas.length) emComum += grupo.total;
            }
            const filtros = new URLSearchParams({ modalidade: codigo });
            if (periodo.inicial) filtros.set("ano_de", periodo.inicial);
            if (periodo.final) filtros.set("ano_ate", periodo.final);
            const catalogo = (id: string) =>
              `/propriedade-intelectual?${filtros}&instituicao=${id}#consulta-pi`;
            const filtrosEmComum = new URLSearchParams(filtros);
            escolhidas.slice(1).forEach(item => filtrosEmComum.append("com", item.id));
            return <tr key={codigo}>
              <th scope="row"><IconeModalidade modalidade={codigo} inline />{rotulo}</th>
              {escolhidas.map(({ id, sigla }) => {
                const total = totais.get(id) ?? 0;
                return <td key={id}>{total ? <Link href={catalogo(id)}
                  aria-label={`Ver ${rotulo} de ${sigla} (${numero(total)})`}>{numero(total)}</Link> : 0}</td>;
              })}
              <td>{emComum ? <Link href={`/instituicoes/${escolhidas[0].id}/pedidos-em-comum?${filtrosEmComum}`}
                aria-label={`Ver ${rotulo} em comum (${numero(emComum)})`}>{numero(emComum)}</Link> : 0}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </>}
  </section>;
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
  const [modalidadeVisivel, setModalidadeVisivel] = useState<ModalidadeCatalogo | null>(null);
  const faixaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const faixa = faixaRef.current;
    const conteudo = faixa?.parentElement;
    if (!faixa || !conteudo) return;
    const secoes = modalidades.map(([codigo]) => ({
      codigo, elemento: conteudo.querySelector<HTMLElement>(`#${idGrafico(codigo)}`),
    }));
    let quadro: number | undefined;

    const agendarDestaque = () => {
      if (quadro !== undefined) return;
      quadro = requestAnimationFrame(() => {
        quadro = undefined;
        const alturaVisivel = window.innerHeight;
        const topo = Math.max(0, faixa.getBoundingClientRect().bottom);
        const centro = (topo + alturaVisivel) / 2;
        const atual = topo < alturaVisivel && secoes.find(({ elemento }) => {
          const limites = elemento?.getBoundingClientRect();
          return limites && limites.top <= centro && limites.bottom > centro;
        });
        setModalidadeVisivel(atual ? atual.codigo : null);
      });
    };

    const ajustarEspaco = () => {
      conteudo.style.setProperty("--altura-faixa-indicadores", `${faixa.offsetHeight}px`);
      agendarDestaque();
    };
    ajustarEspaco();
    const observador = new ResizeObserver(ajustarEspaco);
    observador.observe(faixa);
    for (const { elemento } of secoes) if (elemento) observador.observe(elemento);
    window.addEventListener("scroll", agendarDestaque, { passive: true });
    window.addEventListener("resize", agendarDestaque);
    return () => {
      observador.disconnect();
      window.removeEventListener("scroll", agendarDestaque);
      window.removeEventListener("resize", agendarDestaque);
      if (quadro !== undefined) cancelAnimationFrame(quadro);
    };
  }, []);
  const opcoes = useConsulta<OpcoesPI>("/api/jd/patentes/opcoes");
  const cadastro = useConsulta<Pick<Lista, "items">>("/api/jd/instituicoes?todos=true");
  const idsLegenda = cadastro.data && new Set(cadastro.data.items.map(item => item.id));
  const falhasReferencias = [opcoes, cadastro].filter(consulta => consulta.erro);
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
    data?.series.flatMap(({ ano }) => ano === null ? [] : [ano]) ?? []);
  const anos = anosDoPeriodo(anosRegistrados);
  const falhas = Object.values(consultas).filter(consulta => consulta.erro);
  const seriesModalidades: Partial<Record<ModalidadeCatalogo, AnoPI[]>> = {};
  for (const [codigo] of modalidades) {
    const resumo = consultas[codigo].data;
    if (!resumo || resumo.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA") continue;
    if (!ocultas.length) {
      seriesModalidades[codigo] = resumo.series;
      continue;
    }
    const totais = new Map<number | null, number>();
    for (const { ano, total, instituicoes } of resumo.pedidos_por_vinculo ?? []) {
      if (instituicoes.some(id => !ocultas.includes(id))) totais.set(ano, (totais.get(ano) ?? 0) + total);
    }
    seriesModalidades[codigo] = [...totais].map(([ano, total]) => ({ ano, total }));
  }

  return <div className={styles.conteudo}>
    <h2 id="titulo-pi-indicadores">Propriedade intelectual</h2>
    <div ref={faixaRef} className={styles.faixaFixa}>
      <FaixaIndicadoresPI modalidadeVisivel={modalidadeVisivel} indicador={codigo => {
        const consulta = consultas[codigo];
        const contagem = consulta.data;
        const pendente = contagem?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
        const serie = ocultas.length ? contagem?.pedidos_por_vinculo?.filter(grupo =>
          grupo.instituicoes.some(id => !ocultas.includes(id))) : contagem?.series;
        const total = serie && pontosNoPeriodo(serie, periodo).reduce((soma, ponto) => soma + ponto.total, 0);
        const valor = consulta.erro ? "Indisponível" : total === undefined ? "…" : pendente ? "A confirmar" : numero(total);
        return { valor, href: `#${idGrafico(codigo)}` };
      }} />
    </div>
    <section aria-labelledby="titulo-pi-indicadores">
      {!!falhasReferencias.length && <p role="alert">As referências institucionais estão indisponíveis.{" "}
        <button type="button" onClick={() => falhasReferencias.forEach(consulta => consulta.repetir())}>Tentar novamente</button></p>}
      {falhas.length > 0 && <p role="alert">Parte dos dados gráficos está indisponível.{" "}
        <button type="button" onClick={() => falhas.forEach(consulta => consulta.repetir())}>Tentar novamente</button></p>}
      <div className={styles.seriesAnuais}>
        <section className="jd-panel" aria-labelledby="grafico-modalidades">
          {Object.values(consultas).every(({ data, erro }) => data || erro) ?
            <SeriePorModalidade tituloId="grafico-modalidades" dados={seriesModalidades} periodo={periodo}
              controlesPeriodo={<FiltrosPeriodo anos={anos} periodo={periodo} alterar={setPeriodo} />}
              consulta={(ano, modalidade) => consultaPI(modalidade, ano, undefined, ocultas)} /> :
            <><h3 id="grafico-modalidades">Pedidos por ano de entrada e modalidade</h3><p role="status">Consultando séries…</p></>}
        </section>
        {modalidades.map(([codigo, rotulo]) => {
          const { data: dados, erro } = consultas[codigo];
          const pendente = dados?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
          const tituloId = `titulo-serie-${codigo}`;
          const titulo = `${rotulo} (Pedidos por ano de entrada)`;

          return <section className="jd-panel" key={codigo} id={idGrafico(codigo)} tabIndex={-1} aria-labelledby={tituloId}>
            {erro || falhasReferencias.length || !dados || !instituicoes || !idsLegenda ? <>
              <h3 id={tituloId}><IconeModalidade modalidade={codigo} inline />{titulo}</h3>
              {erro || falhasReferencias.length ? <p>As séries desta modalidade estão indisponíveis nesta consulta.</p> :
                <p role="status">Consultando séries…</p>}
            </> :
                <ComparacaoInstitucional instituicoes={instituicoes} idsLegenda={idsLegenda} dados={dados.series_institucionais ?? {}} titulo={titulo} modalidade={codigo}
                  tituloId={tituloId} periodo={periodo} controlesPeriodo={<FiltrosPeriodo anos={anos} periodo={periodo} alterar={setPeriodo} />}
                  ocultas={ocultas} alternarInstituicao={id => setOcultas(atuais => atuais.includes(id) ? atuais.filter(atual => atual !== id) : [...atuais, id])}
                  pedidosPendentes={pendente}
                  destino={(id, ano) => consultaPI(codigo, ano, id)}
                  destinoAno={ano => consultaPI(codigo, ano)} />}
          </section>;
        })}
      </div>
      <p><Link className="jd-source" href="/cobertura">Consultar fontes e cobertura</Link></p>
    </section>
    {cadastro.data && <CompararNits referencias={cadastro.data.items} {...{ consultas, anos, periodo }} alterarPeriodo={setPeriodo} />}
    <PresencaNosIndicadores />
    <section className={styles.lacunas} aria-label="Integrações pendentes">
      <p><strong>Criadores</strong> · A integrar</p>
      <p><strong>Tecnologias</strong> · A integrar</p>
    </section>
  </div>;
}
