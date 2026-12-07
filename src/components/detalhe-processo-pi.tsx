"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { dataLegivel, dimensaoClassificacao, papelParticipacao, situacaoPatente } from "@/lib/apresentacao";
import { descricaoClassificacao, nomeCampoTecnologico, nomeDespachoPatente } from "@/lib/rotulos-patentes";
import type { DetalhePI, FontePI, VinculoNitPI } from "@/lib/pi-types";
import { AjudaCampoPI } from "./ajuda-campo-pi";
import { NumeroPedidoPI } from "./numero-pedido-pi";
import type { ItemCatalogoPI } from "./lista-processos-pi";
import styles from "./processos-pi.module.css";

type Participante = {
  id: string; nome: string; municipio: string; uf: string; ancora_bahia: boolean;
  papeis: string[]; fonte_identidade: string; fontes: FontePI[];
  territorio: { nome: string; fonte: string; ressalva: string } | null;
};

type PreviaPublicacao = {
  referencia: string;
  rpi: string;
  url: string;
  deferimento?: { referencia: string; url: string };
};

const previasPublicacao: Partial<Record<string, PreviaPublicacao>> = {
  "102019022158": {
    referencia: "BR 10 2019 022158-5 B1 · 18/02/2026", rpi: "2876",
    url: "https://revistas.inpi.gov.br/pdf/Patentes2876.pdf#page=569",
  },
  "102019013903": {
    referencia: "Despacho 16.1 · 05/11/2024", rpi: "2809",
    url: "https://revistas.inpi.gov.br/pdf/Patentes2809.pdf",
    deferimento: {
      referencia: "BR 10 2019 013903-0 A2 · Despacho 9.1 · 10/09/2024",
      url: "https://revistas.inpi.gov.br/pdf/Patentes2801.pdf#page=499",
    },
  },
};

type Detalhe = DetalhePI & {
  processo: ItemCatalogoPI;
  compartilhado: boolean;
  participantes_confirmados: Participante[];
  vinculos_nit_pi?: VinculoNitPI[];
  campos_especificos?: { campo: string; rotulo: string; valor: string | null }[];
};

const estadosNit: Record<VinculoNitPI["status_validacao"], string> = {
  PENDENTE: "Aguardando validação",
  CONFIRMADA: "Confirmado",
  NAO_CONFIRMADA: "Não confirmado pela validação",
  INCONCLUSIVA: "Inconclusivo",
};
const metodosNit: Record<VinculoNitPI["metodo_identificacao"], string> = {
  VINCULO_PESQUISADOR: "Identificado pelo vínculo do pesquisador",
  NOME_INVENTOR: "Identificado por comparação de nomes de criadores",
  VINCULO_INSTITUICAO: "Identificado pelo vínculo da PI com a instituição",
};

function FonteTecnica({ fonte }: { fonte: FontePI }) {
  return <details className="jd-processo-origem">
    <summary>Dados técnicos da fonte · {fonte.arquivo}</summary>
    <dl><dt>Linha no arquivo</dt><dd>{fonte.registro_logico}</dd><dt>Identificador da ocorrência</dt><dd>{fonte.raw_id}</dd>
      {fonte.row_hash && <><dt>Código de verificação da linha</dt><dd>{fonte.row_hash}</dd></>}
      {fonte.execucao_etl_id && <><dt>Identificador da importação</dt><dd>{fonte.execucao_etl_id}</dd></>}
      {fonte.membro_sha256 && <><dt>Código de verificação do arquivo</dt><dd>{fonte.membro_sha256}</dd></>}
      {fonte.zip_sha256 && <><dt>Código de verificação do ZIP</dt><dd>{fonte.zip_sha256}</dd></>}</dl>
    <a href={fonte.url_oficial} target="_blank" rel="noopener noreferrer">Fonte oficial do INPI</a>
  </details>;
}

function Andamentos({ url, inicial, patente }: { url: string; inicial: Detalhe["despachos"]; patente: boolean }) {
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta<Detalhe>(pagina === 1 ? null : `${url}&pagina=${pagina}`);
  const eventos = pagina === 1 ? inicial : consulta.data?.despachos;
  const paginas = Math.ceil(inicial.total / 10);

  if (!inicial.total) return <p>Nenhum andamento associado nesta edição da fonte.</p>;

  return <>
    <p>Publicações da Revista da Propriedade Industrial (RPI). O histórico pode conter repetições da fonte.</p>
    {consulta.erro && pagina > 1 ? <p role="alert">{consulta.erro} <button onClick={consulta.retry}>Tentar novamente</button></p>
      : eventos ? <ol className="jd-processo-eventos">{eventos.items.map(e => <li key={e.fonte.raw_id}>
        <strong>{(patente && nomeDespachoPatente(e.codigo_original)) || e.descricao_original?.trim() || "Publicação sem descrição na fonte"}</strong>
        <p>{dataLegivel(e.data_publicacao) ?? "Sem data utilizável"}{e.rpi_original?.trim() && ` · RPI ${e.rpi_original.trim()}`}
          {e.codigo_original?.trim() && ` · Código ${e.codigo_original.trim()}`}</p>
        <FonteTecnica fonte={e.fonte} />
      </li>)}</ol> : <p role="status">Consultando andamentos…</p>}
    {paginas > 1 && <nav className="jd-pagination" aria-label="Paginação dos andamentos">
      <button disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>Anteriores</button>
      <span>Página {pagina} de {paginas}</span>
      <button disabled={pagina >= paginas} onClick={() => setPagina(p => p + 1)}>Próximos</button>
    </nav>}
  </>;
}

export function DetalheProcessoPI({ pid, fechar, base, titulo, filtros }: {
  pid: string; fechar: () => void; base: string; titulo: string; filtros: string;
}) {
  const url = `${base}/${encodeURIComponent(pid)}?${filtros}`;
  const { data: detalhe, erro, retry } = useConsulta<Detalhe>(url);
  const [expandido, setExpandido] = useState(false);
  const painel = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  useEffect(() => {
    const dialogo = painel.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  const entrada = dataLegivel(detalhe?.data_entrada_original ?? null);
  const deposito = dataLegivel(detalhe?.data_deposito_original ?? null);
  const processo = detalhe?.processo;
  const etapa = processo?.etapa_inpi;
  const situacao = etapa && situacaoPatente[etapa.estado];
  const patente = processo?.modalidade === "PTN";
  const numeroPedido = processo?.numero_original.trim();
  const previaPublicacao = patente && numeroPedido ? previasPublicacao[numeroPedido] : undefined;
  const buscaGooglePatents = patente && numeroPedido
    ? `https://patents.google.com/?q=${encodeURIComponent(/^\d{12}$/.test(numeroPedido) ? `BR${numeroPedido}` : numeroPedido)}`
    : null;
  const publicacao = dataLegivel(etapa?.data);
  const instituicoes = detalhe?.participantes_confirmados ?? [];
  const tituloInstituicoes = instituicoes.length === 1 ? "Instituição vinculada" : "Instituições vinculadas";
  return <dialog className={styles.painel} data-expandido={expandido} ref={painel} aria-labelledby={idTitulo}
    onCancel={event => { event.preventDefault(); fechar(); }}
    onClick={event => {
      if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) fechar();
    }}>
    <header className={styles.barraPainel}>
      <strong>{titulo}</strong>
      <div className={styles.acoesPainel}>
        <button className={`jd-button-secundario ${styles.expandirPainel}`} type="button" onClick={() => setExpandido(atual => !atual)}>
          {expandido ? "Voltar ao painel lateral" : "Expandir detalhe"}
        </button>
        <button className="jd-button-secundario" type="button" onClick={fechar}>Fechar detalhe</button>
      </div>
    </header>
    <article className={`jd-processo ${styles.conteudoPainel}`}>
      <section className={styles.ficha}>
        {processo && <>
          <p>
            <strong>Número do pedido no INPI</strong>:{" "}<NumeroPedidoPI numero={processo.numero_original} />
            {buscaGooglePatents && <> · <a href={buscaGooglePatents} target="_blank" rel="noopener noreferrer"><strong>Google Patents</strong></a></>}
          </p>
          <p className="section-eyebrow">{patente ? "Título da invenção" : "Título do pedido"}</p>
        </>}
        <h2 id={idTitulo}>{processo ? processo.titulo || "Título indisponível na fonte" : "Detalhe do processo"}</h2>
        {etapa && situacao && <>
          <p><strong>Status:</strong>{" "}
            <span className={styles.status} data-estado={etapa.estado}>{situacao.rotulo}</span>{" "}
            (<strong>{situacao.etapa}</strong>: {situacao.descricao})
          </p>
          {etapa.codigo && <p className="jd-muted">
            Despacho {etapa.codigo}{publicacao && ` publicado em ${publicacao}`}.
          </p>}
        </>}
      </section>
    {erro ? <p role="alert">{erro} <button onClick={retry}>Tentar novamente</button></p>
      : !detalhe ? <p role="status">Consultando detalhe…</p> : <>
        <section className={styles.ficha}>
        <h3>Ficha técnica</h3>
        <dl className="jd-processo-datas">
          {entrada && entrada === deposito ? <div><dt>Entrada e depósito no INPI</dt><dd>{entrada}</dd></div> : <>
            <div><dt>Entrada no INPI</dt><dd>{entrada ?? (detalhe.processo.ano_entrada || "Sem data utilizável")}</dd></div>
            <div><dt>Depósito no INPI</dt><dd>{deposito ?? "Sem data utilizável"}</dd></div>
          </>}
          <div><dt>Situação jurídica atual</dt><dd>Não verificada</dd></div>
          {patente && <>
            <div><dt>Classificação Internacional de Patentes (IPC)<AjudaCampoPI campo="classificação IPC">Indica o assunto técnico e ajuda a encontrar patentes semelhantes. <a href="https://www.gov.br/inpi/pt-br/servicos/patentes/classificacao" target="_blank" rel="noopener noreferrer">Consultar códigos no INPI</a>.</AjudaCampoPI></dt>
              <dd>{processo.ipc?.map(codigo => {
                const original = detalhe.classificacoes.find(c => c.dimensao === "IPC" && c.codigo_original.trim() === codigo)?.descricao_original;
                const descricao = descricaoClassificacao("IPC", codigo, original);
                return descricao ? `${codigo} — ${descricao}` : codigo;
              }).join("; ") || "Não informada na fonte"}</dd></div>
            <div><dt>Campo tecnológico<AjudaCampoPI campo="campo tecnológico">Indica a área de tecnologia mais ampla, usada para agrupar processos nos filtros e indicadores.</AjudaCampoPI></dt>
              <dd>{processo.campos_tecnologicos?.map(nomeCampoTecnologico).join(", ") || "Não informado na fonte"}</dd></div>
          </>}
        </dl>
        </section>
        {previaPublicacao && <section className={styles.ficha}>
          <h3>Publicações e fontes</h3>
          <dl className="jd-processo-datas">
            <div>
              <dt>Pedido no banco local · BADEPI / INPI</dt>
              <dd>{numeroPedido}</dd>
            </div>
            {previaPublicacao.deferimento && <div>
              <dt>Publicação do deferimento · RPI / INPI</dt>
              <dd>{previaPublicacao.deferimento.referencia}</dd>
              <dd><a href={previaPublicacao.deferimento.url} target="_blank" rel="noopener noreferrer">
                Ver deferimento na RPI
              </a></dd>
            </div>}
            <div>
              <dt>Publicação de concessão · RPI / INPI</dt>
              <dd>{previaPublicacao.referencia}</dd>
              <dd><a href={previaPublicacao.url} target="_blank" rel="noopener noreferrer">
                Ver publicação na RPI {previaPublicacao.rpi}
              </a></dd>
            </div>
          </dl>
          <p className="jd-muted">Consulta ao BigQuery pendente.</p>
        </section>}
        {processo && (processo.modalidade === "PTN" || processo.modalidade === "PRG" || !!processo.autores_documentados?.length) && <section className={styles.ficha}>
          <h3>{patente ? "Criadores" : "Autores"}</h3>
          {processo.autores_documentados?.length
            ? <ul className={styles.autores}>{processo.autores_documentados.map(nome => <li key={nome}>{nome}</li>)}</ul>
            : <p>Nomes indisponíveis nesta consulta.</p>}
        </section>}
        <section className={`jd-processo-partes ${styles.ficha}`}>
          <h3>{tituloInstituicoes}</h3>
          {detalhe.compartilhado && <p>Processo compartilhado</p>}
          <ul>{instituicoes.map(p => <li key={p.id}>
            <Link href={`/instituicoes/${p.id}`}>{p.nome}</Link>
            <p>{p.papeis.map(papel => papelParticipacao(papel.toLowerCase())).join(", ")} · {p.municipio}/{p.uf}
              {!p.ancora_bahia && " · Coparticipante externa"}{p.territorio && ` · ${p.territorio.nome}`}</p>
          </li>)}</ul>

        </section>
        <section className="jd-processo-partes">
          <h3>Vínculos com NITs</h3>
          {detalhe.vinculos_nit_pi?.length
            ? <ul>{detalhe.vinculos_nit_pi.map(vinculo => <li key={vinculo.id_nit}>
              <strong>{vinculo.nome_nit} · {estadosNit[vinculo.status_validacao]}</strong>
              <p>{metodosNit[vinculo.metodo_identificacao]}</p>
              {vinculo.referencia_evidencia && <p>Evidência da validação: {vinculo.referencia_evidencia}</p>}
            </li>)}</ul>
            : <p className="jd-muted">Esta consulta não informa validação do vínculo com um NIT para este processo.</p>}
        </section>
        <details className="jd-processo-secao"><summary>Histórico no INPI ({detalhe.despachos.total})
          <small className={styles.descricaoSecao}>Veja os atos publicados pelo INPI, com a data e o código de cada um. A situação atual exige consulta ao INPI.</small>
        </summary>
          <Andamentos url={url} inicial={detalhe.despachos} patente={patente} />
        </details>
        <details className="jd-processo-secao"><summary>Classificações e dados do pedido
          <small className={styles.descricaoSecao}>Veja os códigos que identificam o assunto técnico e os campos tecnológicos do pedido.</small>
        </summary>
          {detalhe.classificacoes.length ? <ul>{detalhe.classificacoes.map(c => {
            const descricao = descricaoClassificacao(c.dimensao, c.codigo_original, c.descricao_original);
            return <li key={c.fonte.raw_id+c.dimensao}>
              <strong>{dimensaoClassificacao(c.dimensao)} · {c.codigo_original.trim() || "Sem código"}</strong>
              {descricao && <p>{descricao}</p>}
              {c.versao_original?.trim() && <small>Versão {c.versao_original}</small>}
              <FonteTecnica fonte={c.fonte} />
            </li>;
          })}</ul> : <p>Sem classificação associada nesta edição.</p>}
          {!!detalhe.campos_especificos?.length && <dl>{detalhe.campos_especificos.map(c => <div key={c.campo}>
            <dt>{c.rotulo}</dt><dd>{c.valor?.trim() || "Sem informação na fonte"}</dd></div>)}</dl>}
        </details>
        <details className="jd-processo-secao"><summary>Fontes e rastreabilidade
          <small className={styles.descricaoSecao}>Confira a origem do título, das datas e dos vínculos institucionais.</small>
        </summary>
          <h4>Dados do pedido</h4>
          <p>Entrada original: {detalhe.data_entrada_original || "Sem informação"}. Depósito original: {detalhe.data_deposito_original || "Sem informação"}.</p>
          <ul>{detalhe.processo.titulos_originais.map((t, i) => <li key={i}>{t.trim() || "Título ausente na ocorrência"}</li>)}</ul>
          {detalhe.fontes_centrais.map(f => <FonteTecnica key={f.raw_id} fonte={f} />)}
          <h4>Vínculos institucionais</h4>
          <p>A participação documentada no processo sustenta a consulta. Parceria formal e titularidade atual exigem evidências próprias.</p>
          {detalhe.participantes_confirmados.map(p => <div key={p.id} className="jd-evidence">
            <strong>{p.nome}</strong><p><a href={p.fonte_identidade} target="_blank" rel="noopener noreferrer">Evidência de identidade</a></p>
            {p.territorio && <p>{p.territorio.ressalva} <a href={p.territorio.fonte} target="_blank" rel="noopener noreferrer">Fonte territorial</a></p>}
            {p.fontes.map(f => <FonteTecnica key={f.raw_id} fonte={f} />)}
          </div>)}
          <h4>Lacunas da fonte</h4>
          <ul>{detalhe.processo.achados.map((a,i) => <li key={i}>{a.codigo.replaceAll("_", " ")} · {a.campo}</li>)}
            {detalhe.lacunas.map((l,i) => <li key={i}>{l.dataset_filho}: {l.estado.replaceAll("_", " ")}</li>)}
            {Object.entries(detalhe.pendencias_por_estado).map(([k,n]) => <li key={k}>{k.replaceAll("_", " ")}: {n} ocorrências</li>)}</ul>
          {detalhe.participantes_resumo.map(p => <p key={p.papel}>{papelParticipacao(p.papel.toLowerCase())}: {p.ocorrencias} ocorrências na fonte.</p>)}
        </details>
      </>}
    </article>
  </dialog>;
}
