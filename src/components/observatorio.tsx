"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { Lista, PerfilData, PresencaTerritorialData } from "@/lib/types";
import { useConsulta } from "@/hooks/use-consulta";
import { linksInstitucionais, type PoliticaInovacao } from "@/lib/links-institucionais";
import type { ModalidadeCatalogo } from "@/components/patentes";
import { anosDoPeriodo, FiltrosPeriodo, SeriePorModalidade, type IntervaloAnual } from "@/components/comparacao-institucional";
import { CartaoInstituicao, IdentificacaoNit, LogoInstitucional } from "@/components/cartao-instituicao";
import { CatalogoCriadores } from "@/components/catalogo-criadores";
import { PedidosEmComum } from "@/components/pedidos-em-comum";
import { BarraBusca } from "@/components/barra-busca";
import { FaixaIndicadoresPI } from "@/components/faixa-indicadores-pi";
import { CaminhoGeral, FaixaGeral } from "@/components/visao-geral";
import styles from "./institucional.module.css";

import { modalidades, modalidadesGraficosPI, numero, plural, papelLocalizacao, nomeEstrutura, nomeInstituicao, identidadeEstrutura, estadoMedida } from "@/lib/apresentacao";

function Mensagem({ erro, repetir }: { erro?: string; repetir: () => void }) {
  return <div className={erro ? "jd-error" : "jd-loading"} role={erro ? "alert" : "status"}>
    <h2>{erro ? "Consulta indisponível" : "Consultando os dados…"}</h2>
    <p>{erro ?? "Carregando as referências e suas fontes."}</p>
    {erro && <button className="jd-button" onClick={repetir}>Tentar novamente</button>}
  </div>;
}

function linkPublico(href?: string) {
  return href && /^https?:\/\/\S+$/i.test(href) ? href : undefined;
}

function Fonte({ href, children = "Consultar fonte", className = "jd-source" }: { href?: string; children?: ReactNode; className?: string }) {
  const url = linkPublico(href);
  return url ? <a className={className} href={url} target="_blank" rel="noopener noreferrer">{children}</a> : <span>Fonte não disponível</span>;
}

export function Catalogo({ buscaInicial = "", tipoInicial: tipo = "INSTITUIÇÃO", somenteNits = false }: {
  buscaInicial?: string;
  tipoInicial?: "INSTITUIÇÃO" | "UNIDADE";
  somenteNits?: boolean;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [q, setQ] = useState(buscaInicial.length >= 2 ? buscaInicial : "");
  const [municipio, setMunicipio] = useState("");
  const [modalidade, setModalidade] = useState("");
  const [nit, setNit] = useState("");
  const [visualizacao, setVisualizacao] = useState<"grande" | "lista">("grande");
  const termo = busca.trim();
  const termoValido = termo.length >= 2 ? termo : "";
  useEffect(() => {
    const espera = window.setTimeout(() => setQ(termoValido), termoValido ? 250 : 0);
    return () => window.clearTimeout(espera);
  }, [termoValido]);

  const params = new URLSearchParams({ tipo, todos: "true" });
  if (somenteNits) params.set("estrutura_documentada", "true");
  const opcoes = useConsulta<Lista>(`/api/jd/instituicoes?${params}`);
  if (q) {
    params.set("q", q);
    params.set("buscar_campi", "true");
  }
  if (municipio) params.set("municipio", municipio);
  if (modalidade) params.set("modalidade", modalidade);
  const filtrandoNaApi = Boolean(q || municipio || modalidade);
  const filtrados = useConsulta<Lista>(filtrandoNaApi ? `/api/jd/instituicoes?${params}` : null);
  const { data, erro, repetir } = filtrandoNaApi ? filtrados : opcoes;
  const resultado = nit ? data?.items.filter(item => item.id === nit) : data?.items;
  const total = resultado?.length ?? 0;
  const nits = opcoes.data?.items.filter(item =>
    item.estado_estrutura === "ESTRUTURA DOCUMENTADA NO PERÍODO DA FONTE" && item.estrutura.trim()
  ).sort((a, b) => nomeEstrutura(a).localeCompare(nomeEstrutura(b), "pt-BR"));
  const presenca = useConsulta<PresencaTerritorialData>("/api/jd/presenca-territorial").data;
  const criadores = useConsulta<Record<string, number>>("/api/jd/criadores?resumo=instituicoes");
  const porReferencia = new Map(presenca?.items.map(item => [item.id, item.territorio]));
  function limparFiltros() {
    setBusca("");
    setQ("");
    setMunicipio("");
    setModalidade("");
    setNit("");
  }
  return <>
    <FaixaGeral titulo="Núcleo de Inovação e Tecnologia - NIT" tituloNoCaminho="NITs" />
    <form className={styles.filtrosCatalogo} role="search" aria-label="NITs e instituições"
      onSubmit={e => { e.preventDefault(); setQ(termoValido); }}>
      <BarraBusca className={styles.buscaCatalogo} campo={{
        "aria-label": "Buscar instituição, NIT ou campus", placeholder: "Instituição, NIT, campus ou município",
        maxLength: 160, value: busca, onChange: e => setBusca(e.target.value),
      }} />
      <label>NIT ou estrutura
        <select value={nit} onChange={e => setNit(e.target.value)} disabled={!nits?.length}>
          <option value="">{nits?.length || !opcoes.data ? "Todos os NITs" : "Sem estrutura documentada"}</option>
          {nits?.map(item => <option key={item.id} value={item.id}>{nomeEstrutura(item)} · {item.sigla}</option>)}
        </select>
      </label>
      <label>Município da referência<select value={municipio} onChange={e => setMunicipio(e.target.value)}><option value="">Todos os municípios</option>{opcoes.data?.municipios.map(m => <option key={m}>{m}</option>)}</select></label>
      <label>Com pedidos de<select value={modalidade} onChange={e => setModalidade(e.target.value)}><option value="">Todas as modalidades</option>{modalidades.map(([mod, label]) => <option key={mod} value={mod}>{label}</option>)}</select></label>
      <button className="jd-button" type="button" onClick={limparFiltros}>Limpar filtros</button>
    </form>
    {!data ? <Mensagem erro={erro} repetir={repetir} /> : <section aria-label="Resultados da consulta">
      <div className="catalog-heading">
        <div>
          <h2>{tipo === "UNIDADE" ? "Campi e unidades referenciados" : "NITs por instituição"}</h2>
          <p role="status">{numero(total)} {plural(total, "referência", "referências")} neste filtro</p>
        </div>
        <div className={styles.visualizacao} role="group" aria-label="Visualização dos resultados">
          <button type="button" aria-pressed={visualizacao === "grande"} onClick={() => setVisualizacao("grande")}>Grande</button>
          <button type="button" aria-pressed={visualizacao === "lista"} onClick={() => setVisualizacao("lista")}>Lista</button>
        </div>
      </div>
      {!total ? <div className="catalog-empty"><h3>Nenhuma referência neste filtro</h3></div> : <div className={visualizacao === "lista" ? styles.lista : styles.cartoes}>
        {resultado?.map(item => <CartaoInstituicao key={item.id} item={item} territorio={porReferencia.get(item.id)}
          campi={data.campi_encontrados?.[item.id]} compacto={visualizacao === "lista"}
          totalCriadores={criadores.data ? criadores.data[item.id] ?? 0 : undefined} erroCriadores={Boolean(criadores.erro)} />)}
      </div>}
    </section>}
    <details className={styles.nota}><summary>Como interpretar o recorte BA</summary><p>A regra JD_BAHIA_1.0.0 usa o documento exato e o papel elegível da pessoa jurídica. Para uma sede de outro estado, o processo precisa ter vínculo comprovado com a Bahia.</p><p>Os cartões contam pedidos pelo recorte, e “—” indica uma lacuna de contagem. Um pedido compartilhado pode aparecer nos cartões de mais de uma instituição. A localização da referência e a carteira de PI do NIT exigem leituras próprias.</p></details>
  </>;
}

const abasPerfil = [
  ["sobre", "Sobre"], ["indicadores", "Dados Gráficos"], ["pesquisadores", "Criadores"],
  ["tecnologias", "Tecnologias"],
  ["servicos", "Serviços e equipe"], ["formacao", "Formação"], ["eventos", "Eventos"], ["fontes", "Fontes"],
] as const;

type AbaPerfil = (typeof abasPerfil)[number][0];

function consultaPiDaInstituicao(sigla: string, modalidade: ModalidadeCatalogo) {
  const params = new URLSearchParams({ modalidade, q: /\s/.test(sigla) ? `"${sigla}"` : sigla });
  return `/propriedade-intelectual?${params}#consulta-pi`;
}

function IndicadoresPerfil({ dados, periodo, alterarPeriodo }: {
  dados: PerfilData;
  periodo: IntervaloAnual;
  alterarPeriodo: (periodo: IntervaloAnual) => void;
}) {
  const { instituicao } = dados;
  const pontos = dados.series.map(({ modalidade, ano_entrada, processos }) => ({
    modalidade, ano: /^\d{4}$/.test(ano_entrada) ? Number(ano_entrada) : null, total: processos,
  }));
  const anos = anosDoPeriodo(pontos.flatMap(({ ano }) => ano === null ? [] : [ano]));
  const porModalidade = Object.fromEntries(modalidadesGraficosPI.map(([modalidade]) =>
    [modalidade, pontos.filter(ponto => ponto.modalidade === modalidade)]));
  const controlesPeriodo = <FiltrosPeriodo anos={anos} periodo={periodo} alterar={alterarPeriodo} />;

  return <section>
    <h2>Indicadores da instituição</h2>
    <FaixaIndicadoresPI indicador={modalidade => {
      const total = instituicao.totais.find(item => item.modalidade === modalidade && item.escopo === "RECORTE_BA");
      return {
        valor: total?.processos != null ? numero(total.processos) : "—",
        descricao: estadoMedida(total),
        href: `/propriedade-intelectual?${new URLSearchParams({ modalidade, instituicao: instituicao.id })}#consulta-pi`,
      };
    }} />
    {pontos.length > 0 && <p>Selecione um ano no gráfico para ver os pedidos.</p>}
    <section className={`jd-panel ${styles.seriesPerfil}`} aria-labelledby="serie-perfil-modalidades">
      <SeriePorModalidade tituloId="serie-perfil-modalidades" dados={porModalidade} periodo={periodo}
        controlesPeriodo={controlesPeriodo} consulta={(ano, modalidade) => {
          const params = new URLSearchParams({ instituicao: instituicao.id, ano: ano === null ? "SEM_ANO" : String(ano) });
          if (modalidade) params.set("modalidade", modalidade);
          return `/propriedade-intelectual?${params}#consulta-pi`;
        }} />
    </section>
  </section>;
}

function FontesPolitica({ politica }: { politica: PoliticaInovacao }) {
  return <>
    <Fonte href={politica.url}>{politica.rotulo}</Fonte>
    {politica.referencias?.map(fonte => <div key={fonte.url}><Fonte href={fonte.url}>{fonte.rotulo}</Fonte></div>)}
  </>;
}

function FontesPerfil({ dados, presenca }: { dados: PerfilData; presenca?: PresencaTerritorialData["items"][number] }) {
  const { instituicao, estruturas_historicas, pendencias } = dados;
  const cadastro = instituicao.cadastro_validado;
  const politica = linksInstitucionais[instituicao.sigla]?.politicaInovacao;
  const dataLocal = (data: string) => new Date(data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return <>
    <section>
      <h2>Fontes e atualização</h2>
      <div className={styles.gradeFontes}>
        <article><h3>Estrutura de inovação</h3><p>{instituicao.periodo_estrutura}</p><Fonte href={instituicao.fonte_estrutura} /></article>
        {politica && <article><h3>Política de inovação</h3><FontesPolitica politica={politica} /></article>}
        <article><h3>Município da referência</h3><p>{instituicao.periodo_municipio}</p><Fonte href={instituicao.fonte_municipio} /></article>
        {presenca && <article><h3>Vínculo territorial</h3><p>{presenca.territorio}</p><Fonte href={presenca.fonte} /></article>}
      </div>
    </section>
    {cadastro && <section className={styles.blocoPerfil}>
      <h3>Cadastro validado publicado</h3>
      <p>Versão aprovada em {dataLocal(cadastro.aprovado_em)} (São Paulo).</p>
      {cadastro.validacoes_publicas?.some(v => v.resultado === "Validado com ressalva") &&
        <p className="jd-notice"><strong>Validado com ressalvas.</strong> Consulte o período e os limites de cada evidência.</p>}
      {Object.entries(cadastro.dados).map(([campo, valor]) => {
        const revisao = cadastro.validacoes_publicas?.find(v => v.campo === campo);
        return <div className="jd-evidence" key={campo}>
          <strong>{campo}</strong><p className="jd-preserve">{valor}</p>
          {/^https?:\/\//.test(valor) && <Fonte href={valor} />}
          {revisao && <>
            <p><span className="jd-pill">{revisao.resultado}</span></p>
            {revisao.ressalva && <p><strong>Ressalva:</strong> {revisao.ressalva}</p>}
            <p className="jd-muted">Evidência utilizada: {revisao.evidencia}</p>
            <p className="jd-muted">Conferido em {dataLocal(revisao.validado_em)} (São Paulo).</p>
          </>}
        </div>;
      })}
    </section>}
    <section className={styles.blocoPerfil}>
      <h3>Histórico de estruturas</h3>
      {estruturas_historicas.length ? estruturas_historicas.map((item, n) => <div className="jd-evidence" key={n}>
        <strong>{item.nome}</strong><p>{item.periodo}</p><Fonte href={item.fonte} />
      </div>) : <p>Histórico não disponível para esta referência.</p>}
    </section>
    <section className={styles.blocoPerfil}>
      <h3>Pendências específicas</h3>
      {pendencias.length ? pendencias.map((item, n) => <details key={n}>
        <summary>{item.campo}</summary><p>{item.situacao}</p><p>{item.fonte_necessaria}</p>
      </details>) : <p>Nenhuma pendência listada no cadastro.</p>}
    </section>
  </>;
}

function PerfilConteudo({ dados, presenca }: { dados: PerfilData; presenca?: PresencaTerritorialData["items"][number] }) {
  const [aba, setAba] = useState<AbaPerfil>("sobre");
  const [periodoIndicador, setPeriodoIndicador] = useState<IntervaloAnual>({ inicial: "", final: "" });
  const abas = useRef<Array<HTMLButtonElement | null>>([]);
  const item = dados.instituicao;
  const nome = nomeInstituicao(item);
  const campus = item.tipo === "UNIDADE";
  const ifba = item.sigla === "IFBA" && !campus;
  const ufba = item.sigla === "UFBA";
  const ufob = item.sigla === "UFOB";
  const ufrb = item.sigla === "UFRB";
  const catalogo = campus ? "/instituicoes?tipo=UNIDADE" : "/instituicoes";
  const estrutura = nomeEstrutura(item);
  const cadastro = item.cadastro_validado?.dados;
  const links = linksInstitucionais[item.sigla];
  const politica = links?.politicaInovacao;
  const siteInstitucional = linkPublico(cadastro?.["Site oficial da instituição / unidade"]) ?? links?.instituicao;
  const paginaInovacao = linkPublico(dados.nit?.url) ?? linkPublico(cadastro?.["Página oficial do NIT / equivalente"]) ?? links?.inovacao;
  const paginaDestaque = links?.inicioInovacao ?? (item.sigla === "UESC" || ifba || ufob ? links?.inovacao : paginaInovacao);
  const fonteResumo = ufrb ? links?.inovacao : undefined;
  const lacunas = {
    tecnologias: "O catálogo de tecnologias está pendente de integração.",
    servicos: "Pendente",
    formacao: "Pendente",
    eventos: "Pendente",
  };
  const destaque = <IdentificacaoNit item={item} />;

  return <>
    <header className={styles.perfil}>
      <CaminhoGeral titulo={item.sigla} paginaMae={{ href: catalogo, rotulo: "NITs" }} />
      <div className={styles.conteudoPerfil}>
        <LogoInstitucional sigla={item.sigla} />
        <div>
          <h1>{nome} - {item.sigla}</h1>
          {paginaDestaque ? <Fonte href={paginaDestaque} className={styles.destaqueNit}>{destaque}</Fonte>
            : <div className={styles.destaqueNit}>{destaque}</div>}
          <div className={styles.localizacao}>
            <span>{papelLocalizacao(item.papel_localizacao)} · {item.municipio}/{item.uf}</span>
            {presenca && <span>{presenca.territorio}</span>}
          </div>
        </div>
        {siteInstitucional && <Fonte href={siteInstitucional}>{campus ? "Site da unidade" : "Site da instituição"}</Fonte>}
      </div>
    </header>

    <div className={styles.secoesPerfil}>
      <div className={styles.abasPerfil} role="tablist" aria-label="Seções do perfil institucional">
      {abasPerfil.map(([chave, rotulo], indice) => <Fragment key={chave}>
        <button type="button" role="tab"
          ref={elemento => { abas.current[indice] = elemento; }}
          id={`aba-perfil-${chave}`} aria-controls={`painel-perfil-${chave}`}
          aria-selected={aba === chave} tabIndex={aba === chave ? 0 : -1}
          onClick={() => setAba(chave)}
          onKeyDown={event => {
            const ultima = abasPerfil.length - 1;
            const destino = event.key === "ArrowRight" ? (indice + 1) % abasPerfil.length :
              event.key === "ArrowLeft" ? (indice + ultima) % abasPerfil.length :
                event.key === "Home" ? 0 : event.key === "End" ? ultima : null;
            if (destino === null) return;
            event.preventDefault();
            setAba(abasPerfil[destino][0]);
            abas.current[destino]?.focus();
          }}>{rotulo}</button>
        {chave === "indicadores" && <Link href={consultaPiDaInstituicao(item.sigla, "PTN")}>Propriedade intelectual</Link>}
      </Fragment>)}
      </div>
    </div>

    {abasPerfil.map(([chave, rotulo]) => <div key={chave} role="tabpanel" tabIndex={0}
      id={`painel-perfil-${chave}`} aria-labelledby={`aba-perfil-${chave}`}
      className={styles.painelPerfil} hidden={aba !== chave}>
      {aba === chave && chave === "sobre" && <>
        <div className={styles.detalhesPerfil}>
          <section>
            <h2>Núcleo de Inovação Tecnológica - NIT</h2>
            <h3>Estrutura responsável pela inovação</h3>
            <p><strong>{ufba ? identidadeEstrutura(item).descricao : estrutura}</strong></p>
            {links?.resumoNit && <p>{links.resumoNit}</p>}
            {fonteResumo && <p><Fonte href={fonteResumo}>Fonte do resumo institucional</Fonte></p>}
            {(politica || ufba) && <h3>Política de inovação</h3>}
            {politica && <>
              <p>{politica.resumo}</p>
              <FontesPolitica politica={politica} />
            </>}
            {campus && <p className="jd-notice">Campus com referência própria. A competência local da estrutura de inovação depende de evidência específica.</p>}
          </section>
          <section>
            <h3>Instituição</h3>
            <dl className={styles.fatosPerfil}>
              <div><dt>{campus ? "Campus / unidade" : "Instituição"}</dt><dd>{nome}</dd></div>
              <div><dt>Município da referência</dt><dd>{item.municipio}/{item.uf} · {papelLocalizacao(item.papel_localizacao)}</dd></div>
              <div><dt>Território de Identidade</dt><dd>{presenca?.territorio ?? (item.uf === "BA" ? "Vínculo territorial indisponível na consulta" : "Referência localizada fora da Bahia")}</dd></div>
              <div><dt>Cobertura de atendimento do NIT</dt><dd>Pendente de confirmação para esta referência</dd></div>
            </dl>
          </section>
        </div>
        <PedidosEmComum instituicao={item.id} />
      </>}
      {chave === "indicadores" && aba === chave && <IndicadoresPerfil dados={dados} periodo={periodoIndicador}
        alterarPeriodo={setPeriodoIndicador} />}
      {aba === chave && chave === "fontes" && <FontesPerfil dados={dados} presenca={presenca} />}
      {aba === chave && chave === "pesquisadores" &&
        <CatalogoCriadores key={item.id} instituicaoFixa={item.id} />}
      {aba === chave && chave in lacunas && <section className={styles.lacunaPerfil}>
        <h2>{rotulo}</h2><p>{lacunas[chave as keyof typeof lacunas]}</p>
      </section>}
    </div>)}
  </>;
}

export function Perfil({ id }: { id: string }) {
  const consulta = useConsulta<PerfilData>(`/api/jd/instituicoes/${id}`);
  const presenca = useConsulta<PresencaTerritorialData>("/api/jd/presenca-territorial").data;
  if (!consulta.data) return <Mensagem erro={consulta.erro} repetir={consulta.repetir} />;
  return <PerfilConteudo key={id} dados={consulta.data} presenca={presenca?.items.find(r => r.id === id)} />;
}
