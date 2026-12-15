"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { dataLegivel, dimensaoClassificacao, papelParticipacao, situacaoPatente } from "@/lib/apresentacao";
import { descricaoClassificacao, nomeCampoTecnologico, nomeDespachoPatente } from "@/lib/rotulos-patentes";
import { locarnoPorEdicao } from "@/lib/rotulos-locarno";
import type { DetalhePI, FonteClassificacaoIPC, FontePI, VinculoNitPI } from "@/lib/pi-types";
import { AjudaCampoPI, AjudaStatusPatente } from "./ajuda-campo-pi";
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

function urlEdicaoRpi(edicao: string, patente: boolean) {
  if (patente && /^\d+$/.test(edicao) && Number(edicao) >= 2404) {
    return `https://revistas.inpi.gov.br/pdf/Patentes${edicao}.pdf`;
  }
  return `https://revistas.inpi.gov.br/rpi/?revista.numerop=${encodeURIComponent(edicao)}`;
}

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

const tiposVinculoPatente: Record<string, string> = {
  A: "Certificado de adição",
  D: "Divisão de pedido",
  I: "Prioridade interna",
};

function FonteTecnica({ fonte }: { fonte: FontePI | FonteClassificacaoIPC }) {
  const campos = [
    { rotulo: "Linha no arquivo", valor: fonte.registro_logico, descricao: "Posição do registro no arquivo de origem." },
    { rotulo: "Identificador da ocorrência", valor: fonte.raw_id, descricao: "Código interno que identifica este registro no JD." },
    { rotulo: "Código de verificação da linha", valor: fonte.row_hash, descricao: "Confere se o conteúdo do registro corresponde ao que foi importado." },
    { rotulo: "Identificador da importação", valor: fonte.execucao_etl_id, descricao: "Identifica a execução que trouxe o registro para o JD." },
    { rotulo: "Código de verificação do arquivo", valor: fonte.membro_sha256, descricao: "Confere se o arquivo de origem corresponde ao que foi importado." },
    { rotulo: "Código de verificação do ZIP", valor: fonte.zip_sha256, descricao: "Confere se o pacote compactado corresponde ao usado na importação." },
  ];
  return <details className="jd-processo-origem">
    <summary>Dados técnicos da fonte · {fonte.arquivo}</summary>
    <dl>{campos.map(({ rotulo, valor, descricao }) => valor && <div key={rotulo}>
      <dt>{rotulo}</dt>
      <dd><small>{descricao}</small><br />{valor}</dd>
    </div>)}</dl>
    <a href={fonte.url_oficial} target="_blank" rel="noopener noreferrer">Fonte oficial do INPI</a>
  </details>;
}

function Andamentos({ url, inicial, patente, rastreabilidade = false }: {
  url: string; inicial: Detalhe["despachos"]; patente: boolean; rastreabilidade?: boolean;
}) {
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta<Detalhe>(pagina === 1 ? null : `${url}&pagina=${pagina}`);
  const eventos = pagina === 1 ? inicial : consulta.data?.despachos;
  const paginas = Math.ceil(inicial.total / 10);

  if (!inicial.total) return <p>Nenhum andamento associado nesta edição da fonte.</p>;

  return <>
    {!rastreabilidade && <p>Publicações da Revista da Propriedade Industrial (RPI). O histórico pode conter repetições da fonte.</p>}
    {consulta.erro && pagina > 1 ? <p role="alert">{consulta.erro} <button onClick={consulta.retry}>Tentar novamente</button></p>
      : eventos ? <ol className="jd-processo-eventos">{eventos.items.map(e => <li key={e.fonte.raw_id}>
        <strong>{(patente && nomeDespachoPatente(e.codigo_original)) || e.descricao_original?.trim() || "Publicação sem descrição na fonte"}</strong>
        <p>{dataLegivel(e.data_publicacao) ?? "Sem data utilizável"}{e.rpi_original?.trim() && <> · {rastreabilidade ? `RPI ${e.rpi_original.trim()}` :
          <a href={urlEdicaoRpi(e.rpi_original.trim(), patente)} target="_blank" rel="noopener noreferrer">RPI {e.rpi_original.trim()}</a>}
        </>}
          {e.codigo_original?.trim() && ` · Código ${e.codigo_original.trim()}`}</p>
        {rastreabilidade && <FonteTecnica fonte={e.fonte} />}
      </li>)}</ol> : <p role="status">Consultando andamentos…</p>}
    {paginas > 1 && <nav className="jd-pagination" aria-label={rastreabilidade ? "Paginação das fontes dos despachos" : "Paginação dos andamentos"}>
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
  const bibliografiaInpi = patente ? detalhe?.bibliografia_inpi : undefined;
  const sigilo = patente ? detalhe?.sigilo_inpi : undefined;
  const fimSigilo = dataLegivel(sigilo?.data_fim_sigilo);
  const extincao = patente ? detalhe?.extincao_publicada : undefined;
  const fonteIpc = patente ? detalhe?.classificacoes.find(c => c.fonte.dataset_id === "dados_abertos_inpi_ptn_ipc")?.fonte : undefined;
  const ipcs = (processo?.ipc ?? []).map(codigo => {
    const original = detalhe?.classificacoes.find(c => c.dimensao === "IPC" && c.codigo_original.trim() === codigo)?.descricao_original;
    return { codigo, descricao: descricaoClassificacao("IPC", codigo), original: original?.trim() };
  });
  const consultaIpc = new URLSearchParams(ipcs.filter(ipc => !ipc.descricao).map(ipc => ["codigo", ipc.codigo]));
  const catalogoIpc = useConsulta<{
    edicao: string;
    fonte: string;
    fonte_pt_br?: string;
    historicos?: Record<string, { edicao: string; fonte: string }>;
    descricoes: Record<string, string>;
    descricoes_pt_br: Record<string, string>;
  }>(
    consultaIpc.size ? `/api/ipc?${consultaIpc}` : null,
  );
  const historicoInpi = detalhe?.historico_inpi;
  const publicacaoPedido = dataLegivel(bibliografiaInpi?.data_publicacao);
  const marcaInpi = processo?.modalidade === "MRC" ? detalhe?.dados_inpi : null;
  const classesNice = new Map<string, { codigo: string; edicao: string; descricao: string }>();
  if (processo?.modalidade === "MRC") for (const classe of detalhe?.classificacoes ?? []) {
    const codigo = classe.codigo_original.trim();
    if (classe.dimensao !== "NICE" || !codigo) continue;
    const versao = classe.versao_original?.trim();
    const edicao = versao && versao !== "0" ? versao : "";
    const chave = `${codigo}/${edicao}`;
    const descricao = classe.descricao_original?.trim() ?? "";
    if (!classesNice.has(chave) || descricao) classesNice.set(chave, { codigo, edicao, descricao });
  }
  const desenhoInpi = processo?.modalidade === "DI" ? detalhe?.dados_desenho_inpi : null;
  const protocoloDesenho = dataLegivel(desenhoInpi?.data_protocolo);
  const locarnoBadepi = desenhoInpi && desenhoInpi.classificacoes_locarno.length === 0
    ? detalhe?.classificacoes.filter(c => c.dimensao === "LOCARNO" && c.codigo_original.trim()) ?? []
    : [];
  const datasMarca = [
    { rotulo: "Publicação do pedido", valor: dataLegivel(marcaInpi?.data_publicacao) },
    { rotulo: "Data de concessão", valor: dataLegivel(marcaInpi?.data_concessao) },
    { rotulo: "Data de vigência informada", valor: dataLegivel(marcaInpi?.data_vigencia) },
  ];
  const numeroPedido = processo?.numero_original.trim();
  const previaPublicacao = patente && numeroPedido ? previasPublicacao[numeroPedido] : undefined;
  const buscaGooglePatents = patente && numeroPedido
    ? `https://patents.google.com/?q=${encodeURIComponent(/^\d{12}$/.test(numeroPedido) ? `BR${numeroPedido}` : numeroPedido)}`
    : null;
  const publicacao = dataLegivel(etapa?.data);
  const instituicoes = detalhe?.participantes_confirmados ?? [];
  const tituloInstituicoes = instituicoes.length === 1 ? "Instituição vinculada" : "Instituições vinculadas";
  const historico = detalhe && <details className="jd-processo-secao">
    <summary>{patente ? "Linha do tempo no INPI" : "Histórico no INPI"} ({detalhe.despachos.total})
      <AjudaCampoPI campo={patente ? "a linha do tempo no INPI" : "o histórico no INPI"}>
        {patente ? "Mostra os despachos por data de publicação, do mais recente ao mais antigo. Despachos sem data aparecem no fim."
          : "Reúne os atos publicados sobre o pedido, como exigências e decisões, com a data e o código de cada um. Consulte o INPI para verificar a situação atual."}
      </AjudaCampoPI>
    </summary>
    <Andamentos url={url} inicial={detalhe.despachos} patente={patente} />
  </details>;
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
        <button className={`jd-button-secundario ${styles.fecharPainel}`} type="button" onClick={fechar}>Fechar detalhe</button>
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
            <span className={styles.status} data-estado={etapa.estado}>{situacao.rotulo}</span>
            <AjudaStatusPatente>
              <strong>{situacao.etapa}.</strong>{" "}{situacao.descricao}
            </AjudaStatusPatente>
          </p>
          {etapa.codigo && <p className="jd-muted">
            Despacho {etapa.codigo}{publicacao && ` publicado em ${publicacao}`}
            {etapa.rpi && <> · <a href={urlEdicaoRpi(etapa.rpi, true)} target="_blank" rel="noopener noreferrer">RPI {etapa.rpi}</a></>}.
          </p>}
          <p className="jd-muted">
            Fonte do status · Despachos da <a href="https://revistas.inpi.gov.br/rpi/" target="_blank" rel="noopener noreferrer">Revista da Propriedade Industrial (RPI)</a>
            {" · "}<a href="https://www.gov.br/inpi/pt-br/inpi-data/dados-e-series-temporais/badepi" target="_blank" rel="noopener noreferrer">BADEPI v12</a>
            {historicoInpi && historicoInpi.despachos_adicionais > 0 && <>
              {" · "}<a href={historicoInpi.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
              {` (${dataLegivel(historicoInpi.edicao) ?? historicoInpi.edicao})`}
            </>}
          </p>
        </>}
        {patente && !erro && historico}
      </section>
    {erro ? <p role="alert">{erro} <button onClick={retry}>Tentar novamente</button></p>
      : !detalhe ? <p role="status">Consultando detalhe…</p> : <>
        <section className={styles.ficha}>
        <h3>Ficha técnica</h3>
        <dl className="jd-processo-datas">
          {entrada && entrada === deposito ? <div><dt>Entrada e depósito no INPI</dt><dd>{entrada}</dd></div> : <>
            <div><dt>Entrada no INPI</dt><dd>{entrada ?? (detalhe.processo.ano_entrada || "Sem data utilizável")}</dd></div>
            {(deposito || !sigilo || !entrada) && <div><dt>Depósito no INPI</dt><dd>{deposito ?? "Sem data utilizável"}</dd></div>}
          </>}
          {marcaInpi ? <>
            <div><dt>Situação informada pelo INPI</dt><dd>{marcaInpi.descricao_situacao || "Descrição indisponível na fonte"}</dd></div>
            {datasMarca.map(({ rotulo, valor }) => valor && <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}
            {marcaInpi.descricao_apresentacao && <div><dt>Apresentação da marca</dt><dd>{marcaInpi.descricao_apresentacao}</dd></div>}
            {marcaInpi.descricao_natureza && <div><dt>Natureza da marca</dt><dd>{marcaInpi.descricao_natureza}</dd></div>}
          </> : extincao ? <div>
            <dt>Situação jurídica documentada</dt>
            <dd><strong>Extinção publicada</strong> · {extincao.motivo}</dd>
            <dd>Publicado em {dataLegivel(extincao.data_publicacao)} · Despacho {extincao.codigo}
              {" · "}<a href={extincao.url_rpi} target="_blank" rel="noopener noreferrer">RPI {extincao.rpi}</a></dd>
            {extincao.data_efetiva && <dd>Data efetiva da extinção · {dataLegivel(extincao.data_efetiva)}</dd>}
          </div> : <div><dt>Situação jurídica atual</dt><dd>Não verificada</dd></div>}
          {processo?.modalidade === "MRC" && <div>
            <dt>Classe de Nice (NCL)<AjudaCampoPI campo="a classe de Nice">
              Agrupa os produtos ou serviços indicados no pedido de marca. O número identifica a classe e a edição indica qual versão da classificação foi usada.
              {" "}<a href="https://www.gov.br/inpi/pt-br/servicos/marcas/classificacao-marcas/classificacao" target="_blank" rel="noopener noreferrer">Consultar classes no INPI</a>.
            </AjudaCampoPI></dt>
            {classesNice.size ? Array.from(classesNice, ([chave, classe]) => <dd key={chave}>
              {classe.edicao ? `NCL(${classe.edicao}) ${classe.codigo}` : `Classe ${classe.codigo}`}
              {classe.descricao && ` — ${classe.descricao}`}
            </dd>) : <dd>Não informada na fonte</dd>}
          </div>}
          {desenhoInpi && <>
            {protocoloDesenho && protocoloDesenho !== entrada && protocoloDesenho !== deposito && <div>
              <dt>Protocolo no INPI</dt><dd>{protocoloDesenho}</dd>
            </div>}
            <div><dt>Publicação do pedido</dt><dd>{dataLegivel(desenhoInpi.data_publicacao) ?? "Não informada nesta edição"}</dd></div>
            <div><dt>Classificação de Locarno<AjudaCampoPI campo="a classificação de Locarno">
              Agrupa desenhos industriais pelo tipo de produto e ajuda a encontrar registros semelhantes.
            </AjudaCampoPI></dt>
              {desenhoInpi.classificacoes_locarno.length ? desenhoInpi.classificacoes_locarno.map(c => <dd key={c.registro_logico}>
                {c.codigo}{c.descricao ? ` — ${c.descricao}` : " · Descrição indisponível"}
                {c.edicao_locarno && <><br /><small className="jd-muted">Edição informada: {c.edicao_locarno}</small></>}
                {c.fonte_descricao && <> · <a href={c.fonte_descricao} target="_blank" rel="noopener noreferrer">Conferir descrição</a></>}
                {c.fonte_divergencia && <><br /><small className="jd-muted">Código registrado no INPI. A <a href={c.fonte_divergencia} target="_blank" rel="noopener noreferrer">lista da OMPI</a> usa outra subdivisão nessa edição.</small></>}
              </dd>) : locarnoBadepi.length ? locarnoBadepi.map(c => {
                const codigo = c.codigo_original.trim();
                const edicao = c.versao_original?.trim();
                const conferencia = locarnoPorEdicao(edicao, codigo);
                const descricao = c.descricao_original?.trim() || conferencia?.descricao;
                return <dd key={c.fonte.raw_id}>
                  {codigo}{descricao ? ` — ${descricao}` : " · Descrição indisponível"}<br />
                  <small className="jd-muted">
                    <a href={c.fonte.url_oficial} target="_blank" rel="noopener noreferrer">BADEPI v12</a>
                    {edicao && ` · Edição informada: ${edicao}`}
                    {conferencia && !c.descricao_original?.trim() && <> · <a href={conferencia.fonte} target="_blank" rel="noopener noreferrer">Conferir descrição</a></>}
                  </small>
                </dd>;
              }) : <dd>Código indisponível nesta edição dos Dados Abertos</dd>}
            </div>
          </>}
          {patente && <>
            {sigilo && <div>
              <dt>Sigilo do pedido</dt>
              {sigilo.estado === "DIVERGENCIA_FONTES" ? <>
                <dd><strong>Divergência entre fontes</strong></dd>
                <dd>Os Dados Abertos indicam sigilo e a RPI registra um ato de publicação.
                  {sigilo.url_rpi && <>{" "}<a href={sigilo.url_rpi} target="_blank" rel="noopener noreferrer">RPI {sigilo.rpi}</a></>}
                </dd>
              </> : <>
                <dd><strong>Em sigilo na edição consultada</strong></dd>
                <dd>{fimSigilo ? <>Término do sigilo · {fimSigilo}</> : "O INPI não informa a data de término do sigilo."}</dd>
              </>}
              <dd><small><a href={sigilo.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
                {" · Edição de "}{dataLegivel(sigilo.edicao)}</small></dd>
            </div>}
            {publicacaoPedido && <div><dt>Publicação do pedido</dt><dd>{publicacaoPedido}</dd></div>}
            {!!bibliografiaInpi?.renumeracoes.length && <div>
              <dt>{bibliografiaInpi.renumeracoes.length === 1 ? "Número anterior do pedido" : "Números anteriores do pedido"}</dt>
              {bibliografiaInpi.renumeracoes.map(r => <dd key={r.registro_logico}><NumeroPedidoPI numero={r.numero_anterior} /></dd>)}
            </div>}
            <div><dt>Classificação Internacional de Patentes (IPC)<AjudaCampoPI campo="classificação IPC">
              Cada código identifica uma categoria técnica. Um pedido pode ter vários códigos.
              {ipcs.map(({ codigo, descricao, original }) => {
                const tituloPt = catalogoIpc.data?.descricoes_pt_br[codigo];
                const tituloEn = catalogoIpc.data?.descricoes[codigo];
                const historico = catalogoIpc.data?.historicos?.[codigo];
                return <Fragment key={codigo}><br /><strong>{codigo}</strong>{" — "}
                  {descricao || tituloPt || original || (tituloEn ? <span lang="en">{tituloEn}</span>
                    : catalogoIpc.erro ? "Catálogo local indisponível."
                    : catalogoIpc.data ? "Sem descrição na edição do catálogo local." : "Consultando catálogo local…")}
                  {historico && <>{ " · " }<a href={historico.fonte} target="_blank" rel="noopener noreferrer">
                    Tradução de título histórico · OMPI {historico.edicao}
                  </a></>}
                </Fragment>;
              })}
              {catalogoIpc.data?.fonte_pt_br && Object.keys(catalogoIpc.data.descricoes_pt_br).some(codigo => !catalogoIpc.data?.historicos?.[codigo]) && <><br />
                <a href={catalogoIpc.data.fonte_pt_br} target="_blank" rel="noopener noreferrer">Títulos em português · INPI</a>.
              </>}
              {catalogoIpc.data && ipcs.some(({ codigo, descricao, original }) => !descricao && !original &&
                catalogoIpc.data?.descricoes[codigo] && !catalogoIpc.data.descricoes_pt_br[codigo]) && <><br />
                <a href={catalogoIpc.data.fonte} target="_blank" rel="noopener noreferrer">Títulos em inglês · OMPI · IPC {catalogoIpc.data.edicao}</a>.
              </>}
              <br /><a href="https://www.gov.br/inpi/pt-br/servicos/patentes/classificacao" target="_blank" rel="noopener noreferrer">Consultar códigos no INPI</a>.
            </AjudaCampoPI></dt>
              <dd>{processo.ipc?.join(", ") || "Não informada na fonte"}
                {fonteIpc && "edicao" in fonteIpc && <><br /><small className="jd-muted">
                  <a href={fonteIpc.url_oficial} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
                  {" · Edição de "}{dataLegivel(fonteIpc.edicao)}
                </small></>}
                {detalhe.reclassificacao_ipc && <><br /><small className="jd-muted">
                  Alteração de classificação publicada em {dataLegivel(detalhe.reclassificacao_ipc.data_publicacao)}
                  {" · "}<a href={detalhe.reclassificacao_ipc.url_rpi} target="_blank" rel="noopener noreferrer">RPI {detalhe.reclassificacao_ipc.rpi} · Despacho {detalhe.reclassificacao_ipc.codigo}</a>
                </small></>}
              </dd></div>
            <div><dt>Campo tecnológico<AjudaCampoPI campo="campo tecnológico">Indica a área de tecnologia mais ampla, usada para agrupar processos nos filtros e indicadores.</AjudaCampoPI></dt>
              <dd>{processo.campos_tecnologicos?.map(nomeCampoTecnologico).join(", ") || "Não informado na fonte"}</dd></div>
          </>}
        </dl>
        {desenhoInpi && <p className="jd-muted">
          <a href={desenhoInpi.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
          {` · Edição de ${dataLegivel(desenhoInpi.edicao) ?? desenhoInpi.edicao}`}
        </p>}
        {bibliografiaInpi && (publicacaoPedido || bibliografiaInpi.titulo || bibliografiaInpi.renumeracoes.length > 0 || bibliografiaInpi.vinculos.length > 0) && <p className="jd-muted">
          <a href={bibliografiaInpi.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
          {` · Edição de ${dataLegivel(bibliografiaInpi.edicao) ?? bibliografiaInpi.edicao}`}
        </p>}
        {!!bibliografiaInpi?.vinculos.length && <details className="jd-processo-secao">
          <summary>Pedidos relacionados</summary>
          <ul>{bibliografiaInpi.vinculos.map(v => <li key={v.registro_logico}>
            <strong>{tiposVinculoPatente[v.tipo] || "Vínculo registrado"}</strong>
            <p>{v.papel === "origem" ? "Pedido derivado" : "Pedido de origem"}{" · "}
              {v.no_recorte ? <Link href={`/propriedade-intelectual?modalidade=PTN&q=${encodeURIComponent(v.numero_relacionado)}`}>{v.numero_relacionado}</Link>
                : <NumeroPedidoPI numero={v.numero_relacionado} />}
              {v.data && ` · ${dataLegivel(v.data) ?? v.data}`}
            </p>
          </li>)}</ul>
        </details>}
        {marcaInpi && <p className="jd-muted">
          <a href={marcaInpi.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
          {` · Edição de ${dataLegivel(marcaInpi.edicao) ?? marcaInpi.edicao}`}
        </p>}
        {!!marcaInpi?.classificacoes_viena.length && <details className="jd-processo-secao">
          <summary>Classificação de Viena</summary>
          <ul>{marcaInpi.classificacoes_viena.map(c => <li key={c.registro_logico}>
            {c.descricao || "Descrição indisponível na fonte"} ({c.simbolo}{c.revisao && ` · Revisão ${c.revisao}`})
          </li>)}</ul>
        </details>}
        </section>
        {patente && detalhe.resumo_oficial && <section className={styles.ficha}>
          <h3>Resumo oficial</h3>
          <p className={styles.resumoOficial}>{detalhe.resumo_oficial.texto}</p>
          <p className="jd-muted">
            <a href={detalhe.resumo_oficial.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
            {` · Edição de ${dataLegivel(detalhe.resumo_oficial.edicao) ?? detalhe.resumo_oficial.edicao}`}
          </p>
        </section>}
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
        </section>}
        {processo && (processo.modalidade === "PTN" || processo.modalidade === "PRG" || !!processo.autores_documentados?.length) && <section className={styles.ficha}>
          <h3>{patente ? "Criadores" : "Autores"}</h3>
          {processo.autores_documentados?.length
            ? <ul className={styles.autores}>{processo.autores_documentados.map(nome => <li key={nome}>{nome}</li>)}</ul>
            : <p>Nomes indisponíveis nesta consulta.</p>}
          {!!historicoInpi?.autorias_conferidas && <p className="jd-muted">
            {historicoInpi.autorias_conferidas === 1 ? "1 nome conferido nos " : `${historicoInpi.autorias_conferidas} nomes conferidos nos `}
            <a href={historicoInpi.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
            {` · Edição de ${dataLegivel(historicoInpi.edicao) ?? historicoInpi.edicao}`}
          </p>}
          {detalhe.fonte_autoria && <p className="jd-muted">
            <a href={detalhe.fonte_autoria.url_fonte} target="_blank" rel="noopener noreferrer">Dados Abertos do INPI</a>
            {` · Edição de ${dataLegivel(detalhe.fonte_autoria.edicao) ?? detalhe.fonte_autoria.edicao}`}
          </p>}
        </section>}
        <section className={`jd-processo-partes ${styles.ficha}`}>
          <h3>{tituloInstituicoes}</h3>
          {detalhe.compartilhado && <p>Processo compartilhado</p>}
          <ul>{instituicoes.map(p => {
            const fontesVinculo = new Map(p.fontes.filter(f => f.url_oficial).map(f => [f.url_oficial, f]));
            return <li key={p.id}>
              <Link href={`/instituicoes/${p.id}`}>{p.nome}</Link>
              <p>{p.papeis.map(papel => papelParticipacao(papel.toLowerCase())).join(", ")} · {p.municipio}/{p.uf}
                {!p.ancora_bahia && " · Coparticipante externa"}{p.territorio && ` · ${p.territorio.nome}`}</p>
              {fontesVinculo.size > 0 && <p className="jd-muted">
                Fonte do vínculo{Array.from(fontesVinculo, ([url, fonte]) => <span key={url}>
                  {" · "}<a href={url} target="_blank" rel="noopener noreferrer">
                    {fonte.dataset_id.startsWith("badepiv12_") ? "BADEPI v12 · INPI" : "Fonte oficial do INPI"}
                  </a>
                </span>)}
              </p>}
            </li>;
          })}</ul>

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
        {!patente && historico}
        <details className="jd-processo-secao"><summary>Classificações e dados do pedido
          <AjudaCampoPI campo="as classificações e os dados do pedido">Mostra como o pedido foi classificado. Os códigos indicam o assunto técnico, a área ou a categoria, conforme o tipo de propriedade intelectual.</AjudaCampoPI>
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
          {!!detalhe.reclassificacao_ipc?.anteriores.length && <>
            <h4>Classificação IPC anterior</h4>
            <ul>{detalhe.reclassificacao_ipc.anteriores.map(c => <li key={c.fonte.raw_id}>
              <strong>{c.codigo_original.trim()}</strong>
              {c.versao_original?.trim() && <small> · Versão {c.versao_original}</small>}
              <FonteTecnica fonte={c.fonte} />
            </li>)}</ul>
          </>}
          {!!detalhe.campos_especificos?.length && <dl>{detalhe.campos_especificos.map(c => <div key={c.campo}>
            <dt>{c.rotulo}</dt><dd>{c.valor?.trim() || "Sem informação na fonte"}</dd></div>)}</dl>}
        </details>
        <details className="jd-processo-secao"><summary>Fontes e rastreabilidade
          <AjudaCampoPI campo="as fontes e a rastreabilidade">Mostra de onde vieram o título, as datas, os despachos e os vínculos com instituições. As referências ajudam você a conferir os dados na fonte.</AjudaCampoPI>
        </summary>
          <h4>Dados do pedido</h4>
          <p>Entrada original: {detalhe.data_entrada_original || "Sem informação"}. Depósito original: {detalhe.data_deposito_original || "Sem informação"}.</p>
          <ul>{detalhe.processo.titulos_originais.map((t, i) => <li key={i}>{t.trim() || "Título ausente na ocorrência"}</li>)}</ul>
          {detalhe.fontes_centrais.map(f => <FonteTecnica key={f.raw_id} fonte={f} />)}
          {bibliografiaInpi?.registro_titulo && <p>Título complementado pelo INPI · PATENTES_CONTEUDO.csv · Registro {bibliografiaInpi.registro_titulo}.</p>}
          {publicacaoPedido && bibliografiaInpi && <p>Publicação do pedido · PATENTES_DADOS_BIBLIOGRAFICOS.csv · Registro {bibliografiaInpi.registro_bibliografia}.</p>}
          {desenhoInpi && <>
            <p>Datas · DI_DADOS_BIBLIOGRAFICOS.csv · Registro {desenhoInpi.registro_bibliografia}.</p>
            {!!desenhoInpi.classificacoes_locarno.length && <p>Locarno · DI_CLASSIFICACOES.csv · Registros {desenhoInpi.classificacoes_locarno.map(c => c.registro_logico).join(", ")}.</p>}
          </>}
          {marcaInpi && <p>Dados Abertos do INPI · MARCAS_DADOS_BIBLIOGRAFICOS.csv · Registro {marcaInpi.registro_logico}
            {marcaInpi.codigo_situacao && ` · Código da situação ${marcaInpi.codigo_situacao}`}.</p>}
          <h4>Vínculos institucionais</h4>
          <p>A participação documentada no processo sustenta a consulta. Parceria formal e titularidade atual exigem evidências próprias.</p>
          {detalhe.participantes_confirmados.map(p => <div key={p.id} className="jd-evidence">
            <strong>{p.nome}</strong><p><a href={p.fonte_identidade} target="_blank" rel="noopener noreferrer">Evidência de identidade</a></p>
            {p.territorio && <p>{p.territorio.ressalva} <a href={p.territorio.fonte} target="_blank" rel="noopener noreferrer">Fonte territorial</a></p>}
            {p.fontes.map(f => <FonteTecnica key={f.raw_id} fonte={f} />)}
          </div>)}
          {detalhe.despachos.total > 0 && <details className="jd-processo-origem">
            <summary>Fontes dos despachos ({detalhe.despachos.total})</summary>
            <Andamentos url={url} inicial={detalhe.despachos} patente={patente} rastreabilidade />
          </details>}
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
