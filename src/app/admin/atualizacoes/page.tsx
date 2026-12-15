"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiGestao, ErroGestao, useSessaoGestao } from "@/components/sessao-gestao";
import { AjudaCampoPI } from "@/components/ajuda-campo-pi";
import { situacaoPatente } from "@/lib/apresentacao";
import styles from "./page.module.css";

const fontes = { badepi: "BADEPI", rpi: "RPI", dados_abertos: "Dados Abertos do INPI" } as const;
type Fonte = keyof typeof fontes;
type Mudanca = { pedido: string; campo: string; antes: unknown; depois: unknown; situacao?: string };
type Responsavel = { nome: string; login: string | null } | null;
type Resultado = {
  publicada?: string; data_fonte?: string; origem_fonte?: "Manual" | "Automática";
  estado: string; situacao: "Normal" | "Atenção" | "Erro";
  detalhe: string; mudancas: Mudanca[];
};
type Revisao = {
  decisao: "revisar" | "aprovar";
  observacoes: string;
  pendencias: string;
  responsavel: Responsavel;
  registrada_em: string;
};
type Relatorio = {
  id: string; iniciada_em: string; concluida_em: string; modo: "Manual" | "Agendada"; responsavel: Responsavel;
  resultados: Partial<Record<Fonte, Resultado>>;
  revisoes?: Revisao[];
};
type Painel = {
  em_execucao: { iniciada_em: string; modo: string; responsavel: Responsavel } | null;
  relatorios: Relatorio[]; fontes: Record<Fonte, string>; intervalo_horas: number;
  edicoes_no_jd?: { badepi: string | null; rpi: string | null; data_rpi?: string; dados_abertos: Record<string, string> };
  publicacoes_no_jd?: Partial<Record<"badepi" | "rpi", { instante: string; responsavel: string; tipo: string }>>;
  proxima_conferencia: string | null;
};

const chaves = Object.keys(fontes) as Fonte[];
const escopo: Record<Fonte, string> = {
  badepi: "Busca novas versões da base. Quando há recorte candidato, compara pedidos e vínculos com instituições da Bahia.",
  rpi: "Busca edições de patentes ainda pendentes e antecipa novos despachos e mudanças de status.",
  dados_abertos: "Acompanhe as quatro modalidades do catálogo do JD.",
};
const modalidades = [
  { nome: "Patentes", caminho: "patentes", escopo: "Títulos, resumos, IPC, sigilo e despachos por pedido.", ativa: true },
  { nome: "Marcas", caminho: "marcas", escopo: "Dados bibliográficos, classificações e despachos." },
  { nome: "Programas de computador", caminho: "programas_de_computador", escopo: "Dados do registro, autores e despachos." },
  { nome: "Desenhos industriais", caminho: "desenhos_industriais", escopo: "Dados bibliográficos, classificações e despachos." },
];
const catalogoDadosAbertos = "https://dadosabertos.inpi.gov.br/";
const pedidosHistoricos = "https://www.gov.br/inpi/pt-br/acesso-a-informacao/dados-abertos/arquivos/documentos/pedidos-de-patentes";
const campos: Record<string, string> = {
  "PATENTES_CLASSIFICACAO_IPC.csv": "Classificação IPC",
  "PATENTES_DESPACHOS.csv": "Despachos",
  "PATENTES_CONTEUDO.csv": "Título e resumo",
  "PATENTES_DADOS_BIBLIOGRAFICOS.csv": "Bibliografia",
};

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function edicao(dado?: string | null) {
  return dado && /^\d{4}-\d{2}-\d{2}$/.test(dado) ? dado.split("-").reverse().join("/") : dado ?? "—";
}

function dataFonte(data: string) {
  const [dia, horario] = data.split("T");
  return edicao(dia) + (horario ? ` às ${horario.slice(0, 5)}` : "");
}

function nomeResponsavel(pessoa: Responsavel) {
  if (!pessoa) return "Autor não registrado";
  return pessoa.login && pessoa.nome.toLowerCase() !== pessoa.login.toLowerCase()
    ? `${pessoa.nome} (${pessoa.login})` : pessoa.nome;
}

function ResultadoExecucao({ dado }: { dado: Resultado }) {
  return <span className={styles.situacao} data-situacao={dado.situacao}>{dado.situacao} · {dado.estado}</span>;
}

function valor(dado: unknown): string {
  if (dado == null) return "—";
  if (typeof dado === "string") {
    return situacaoPatente[dado as keyof typeof situacaoPatente]?.rotulo ?? dado;
  }
  if (Array.isArray(dado)) return dado.length ? dado.map(valor).join(" · ") : "—";
  if (typeof dado === "object") {
    if ("simbolo" in dado) return String(dado.simbolo);
    if ("numero_rpi" in dado && "codigo_despacho" in dado)
      return "RPI " + String(dado.numero_rpi) + " · Código " + String(dado.codigo_despacho);
    return Object.entries(dado).filter(([, v]) => v).map(([k, v]) => k.replaceAll("_", " ") + " — " + String(v)).join(" · ");
  }
  return String(dado);
}

type SimulacaoRpi = {
  rpi: number;
  pedidos_conferidos: number;
  atos_ja_no_jd: number;
  atos_novos: number;
  mudancas_status: number;
  pedidos_atualizados: { pedido: string; codigos: string[];
    status_anterior: { estado: string }; status_apos: { estado: string } }[];
};

function SimularRpi({ edicao }: { edicao?: string | null }) {
  const [numeroRpi, setNumeroRpi] = useState<string>();
  const [resultado, setResultado] = useState<SimulacaoRpi>();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  return <details className={styles.resultado} id="simular-carga-rpi">
    <summary>Simular carga da RPI</summary>
    <p>Compare um ZIP de patentes disponível no JD com os despachos da base ativa. A simulação consulta o banco em modo de leitura.</p>
    <form onSubmit={async e => {
      e.preventDefault();
      setOcupado(true);
      setErro("");
      setResultado(undefined);
      try {
        setResultado(await apiGestao<SimulacaoRpi>(`simulacao-rpi?edicao=${encodeURIComponent(numeroRpi ?? edicao ?? "")}`));
      } catch (e) {
        setErro((e as Error).message);
      } finally {
        setOcupado(false);
      }
    }}>
      <label>Número da revista
        <input type="number" min={1} max={99999} step={1} required value={numeroRpi ?? edicao ?? ""}
          onChange={e => setNumeroRpi(e.target.value)} disabled={ocupado} />
      </label>
      <button type="submit" disabled={ocupado}>{ocupado ? "Simulando…" : "Simular carga"}</button>
    </form>
    {erro && <p role="alert">{erro}</p>}
    {resultado && <>
      <p role="status"><strong>RPI {resultado.rpi}</strong> · {resultado.pedidos_conferidos} pedidos conferidos · {resultado.atos_ja_no_jd} atos já no JD · {resultado.atos_novos} atos novos · {resultado.mudancas_status} mudanças de status</p>
      {resultado.atos_novos === 0 ? <p>Nenhuma gravação necessária para esta edição.</p> : <div className="admin-table-scroll"><table>
        <thead><tr><th scope="col">Pedido</th><th scope="col">Despachos novos</th><th scope="col">Status no JD</th><th scope="col">Status após a carga</th></tr></thead>
        <tbody>{resultado.pedidos_atualizados.map(pedido => <tr key={pedido.pedido}>
          <th scope="row">{pedido.pedido}</th><td>{pedido.codigos.join(" · ")}</td>
          <td>{valor(pedido.status_anterior.estado)}</td><td>{valor(pedido.status_apos.estado)}</td>
        </tr>)}</tbody>
      </table></div>}
    </>}
  </details>;
}

function DecisaoRegistrada({ revisao, resumida = false }: { revisao: Revisao; resumida?: boolean }) {
  const aprovacao = revisao.decisao === "aprovar";
  const situacao = aprovacao ? (revisao.pendencias ? "Aprovado com pendências" : "Aprovado") : "Em revisão";
  return <>
    <p><strong className={styles.situacao} data-situacao={aprovacao ? "Normal" : undefined}>{situacao}</strong>{" "}
      · {aprovacao ? "Por" : "Revisado por"} {nomeResponsavel(revisao.responsavel)}{" "}
      · <time dateTime={revisao.registrada_em}>{dataHora(revisao.registrada_em)}</time></p>
    {revisao.observacoes && (resumida ? <details>
      <summary>Observações da aprovação</summary>
      <p className={styles.textoRevisao}>{revisao.observacoes}</p>
    </details> : <p className={styles.textoRevisao}>{revisao.observacoes}</p>)}
    {(!resumida || revisao.pendencias) && <p className={styles.textoRevisao}>
      <strong>Pendências</strong> · {revisao.pendencias || "Nenhuma registrada."}
    </p>}
  </>;
}

function RevisaoDoRelatorio({ relatorio, papel, recarregar, atualizar }: {
  relatorio: Relatorio;
  papel?: string;
  recarregar: () => Promise<void>;
  atualizar: (id: string, revisoes: Revisao[]) => void;
}) {
  const [rascunho, setRascunho] = useState<{ versao: number; observacoes: string; pendencias: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const revisoes = relatorio.revisoes ?? [];
  const ultima = revisoes.at(-1);
  const aprovado = ultima?.decisao === "aprovar";
  const campos = rascunho ?? {
    versao: revisoes.length, observacoes: ultima?.observacoes ?? "", pendencias: ultima?.pendencias ?? "",
  };
  const desatualizada = campos.versao < revisoes.length;

  async function registrar(decisao: Revisao["decisao"]) {
    setSalvando(true);
    setMensagem("");
    setErro("");
    try {
      const resposta = await apiGestao<{ revisoes: Revisao[] }>("revisao-relatorio-inpi", {
        relatorio_id: relatorio.id, decisao, ...campos,
      });
      atualizar(relatorio.id, resposta.revisoes);
      setRascunho(null);
      if (decisao === "revisar") setMensagem("Revisão registrada.");
    } catch (e) {
      setErro((e as Error).message);
      if (e instanceof ErroGestao && (e.status === 409 || e.status === 401)) await recarregar();
    } finally {
      setSalvando(false);
    }
  }

  const editor = papel && papel !== "auditor" && <>
      <p>Registre o que foi conferido e quais itens ainda precisam de validação, indicando o pedido ou a fonte. A aprovação vale para a revisão do relatório. Itens anotados como pendentes continuam em aberto e a carga fica para uma etapa posterior.</p>
      <label>Observações da revisão
        <textarea value={campos.observacoes} maxLength={1000} rows={3} disabled={salvando}
          onChange={e => setRascunho({ ...campos, observacoes: e.target.value })} />
      </label>
      <label>Pendências
        <textarea value={campos.pendencias} maxLength={1000} rows={3} disabled={salvando}
          onChange={e => setRascunho({ ...campos, pendencias: e.target.value })} />
      </label>
      {desatualizada && <p role="status">Há uma decisão mais recente. Confira o registro acima e{" "}
        <button type="button" onClick={() => setRascunho(null)}>Carregar a revisão mais recente</button>.</p>}
      <div className={styles.acoesRevisao}>
        <button type="button" disabled={salvando || desatualizada} onClick={() => registrar("revisar")}>Salvar revisão</button>
        {papel === "administrador" && <button type="button" className={styles.principal}
          disabled={salvando || desatualizada} onClick={() => registrar("aprovar")}>Aprovar relatório</button>}
      </div>
      {erro && <p role="alert" className="admin-notice">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
  </>;

  return <section className={styles.resultado} id="revisao-do-relatorio" aria-labelledby="titulo-revisao-relatorio">
    <h3 id="titulo-revisao-relatorio">Revisão e aprovação do relatório</h3>
    <div aria-live="polite">
      {ultima ? <DecisaoRegistrada revisao={ultima} resumida={aprovado} /> : <p>Aguardando revisão.</p>}
    </div>
    {revisoes.length > 1 && <details>
      <summary>Histórico de decisões ({revisoes.length})</summary>
      <ol>{revisoes.slice(0, -1).reverse().map((revisao, i) => <li key={`${revisao.registrada_em}-${i}`}>
        <DecisaoRegistrada revisao={revisao} />
      </li>)}</ol>
    </details>}
    {editor && (aprovado ? <details key={ultima.registrada_em}>
      <summary>Editar revisão</summary>
      {editor}
    </details> : editor)}
  </section>;
}

export default function Atualizacoes() {
  const { sessao, setSessao } = useSessaoGestao();
  const [painel, setPainel] = useState<Painel | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState("");
  const [atualizacaoBadepi, setAtualizacaoBadepi] = useState("");
  const [selecionado, setSelecionado] = useState("");

  const lerPainel = useCallback(() => apiGestao<Painel>("atualizacoes-inpi")
    .then(atual => {
      setPainel(atual);
      setErro("");
    })
    .catch((e: Error) => {
      if (e instanceof ErroGestao && e.status === 401) setSessao(null);
      else setErro(e.message);
    }), [setSessao]);
  useEffect(() => { if (sessao) void lerPainel(); }, [sessao, lerPainel]);

  useEffect(() => {
    if (!sessao) return;
    const intervalo = window.setInterval(lerPainel, painel?.em_execucao ? 3000 : 15000);
    return () => window.clearInterval(intervalo);
  }, [sessao, painel?.em_execucao, lerPainel]);

  async function conferir(fonte: Fonte | "todas") {
    setOcupado(true); setErro("");
    try {
      const manual = versao.trim() && (fonte === "todas" || fonte === "badepi");
      await apiGestao("atualizacoes-inpi", { fonte, ...(manual ? {
        versao_badepi: versao.trim(), ...(atualizacaoBadepi ? { atualizacao_badepi: atualizacaoBadepi } : {}),
      } : {}) });
      setSelecionado("");
      await lerPainel();
    } catch (e) { setErro((e as Error).message); }
    finally { setOcupado(false); }
  }

  const relatorio = painel?.relatorios.find(r => r.id === selecionado) ?? painel?.relatorios[0];
  const relatorioComMudancas = painel?.relatorios.find(r => Object.values(r.resultados)
    .some(resultado => resultado.mudancas.length > 0));
  const bloqueado = ocupado || !!painel?.em_execucao || sessao?.papel === "auditor";

  function atualizarRevisoes(id: string, revisoes: Revisao[]) {
    setPainel(atual => atual && ({ ...atual, relatorios: atual.relatorios.map(r =>
      r.id === id ? { ...r, revisoes } : r) }));
  }

  return <div className={"admin-page " + styles.pagina}>
    <header className={styles.cabecalho}>
      <h1>Atualizações dos dados</h1>
      <AjudaCampoPI campo="as atualizações dos dados">
        Compare as edições do INPI com os dados publicados no JD. A conferência gera uma prévia para revisar antes de aplicar uma carga.
      </AjudaCampoPI>
    </header>
    {erro && <p role="alert" className="admin-notice">{erro}</p>}
    {!painel && !erro && <p role="status">Carregando fontes e relatórios…</p>}
    {painel && <>
        <div className={styles.acoes}>
          <button className={styles.principal} disabled={bloqueado} onClick={() => conferir("todas")}>Conferir as três fontes</button>
          <div role="status">
            {painel.em_execucao ? <p>Conferência em andamento · {nomeResponsavel(painel.em_execucao.responsavel)} · {dataHora(painel.em_execucao.iniciada_em)}</p>
              : <p>Próxima conferência programada · {painel.proxima_conferencia ? dataHora(painel.proxima_conferencia) : "—"}</p>}
            <p>Prévia automática a cada {painel.intervalo_horas} horas, com o JD em execução.</p>
          </div>
        </div>
        <div className={styles.fontes}>
          {chaves.map(chave => {
            const ultima = painel.relatorios.find(r => r.resultados[chave]);
            const dado = ultima?.resultados[chave];
            const publicada = painel.relatorios.find(r => r.resultados[chave]?.publicada);
            const fontePublicada = publicada?.resultados[chave];
            const dataPublicada = fontePublicada?.publicada
              ? painel.relatorios.find(r => r.resultados[chave]?.publicada === fontePublicada.publicada && r.resultados[chave]?.data_fonte)?.resultados[chave]
              : undefined;
            const manual = painel.relatorios.find(r => r.modo === "Manual" && r.resultados[chave]);
            const agendada = painel.relatorios.find(r => r.modo === "Agendada" && r.resultados[chave]);
            const noJd = painel.edicoes_no_jd?.[chave];
            const carga = chave === "dados_abertos" ? undefined : painel.publicacoes_no_jd?.[chave];
            return <section className="admin-section" key={chave}>
              <div className={styles.cabecalhoCard}>
                <h2>{fontes[chave]}</h2>
                <a className={styles.linkOficial} href={chave === "dados_abertos" ? catalogoDadosAbertos : painel.fontes[chave]}
                  aria-label={`Link oficial · ${fontes[chave]}`} target="_blank" rel="noreferrer">Link oficial</a>
              </div>
              <p className={styles.escopo}>{escopo[chave]}</p>
              {chave === "dados_abertos" && <ul className={styles.modalidades}>
                {modalidades.map(modalidade => <li key={modalidade.caminho}>
                  <div><strong>{modalidade.nome}</strong>
                    <a className={styles.linkOficial} href={`${catalogoDadosAbertos}index/${modalidade.caminho}/`} target="_blank" rel="noreferrer"
                      aria-label={`Fonte oficial · ${modalidade.nome}`}>Fonte oficial</a>
                  </div>
                  <small>{modalidade.ativa ? "Vistoria ativa" : "Vistoria a preparar"} · {modalidade.escopo}</small>
                </li>)}
              </ul>}
              {chave === "dados_abertos" && <div className={styles.outrasFontes}>
                <h3>Outras fontes</h3>
                <ul>
                  <li><a className={styles.linkOficial} href={pedidosHistoricos} target="_blank" rel="noreferrer">Arquivos anuais de pedidos de patentes (2018–2020)</a></li>
                  <li><a className={styles.linkOficial} href="https://busca.inpi.gov.br/pePI/jsp/patentes/PatenteSearchBasico.jsp" target="_blank" rel="noreferrer">Busca de documentos de patentes</a></li>
                  <li><a className={styles.linkOficial} href="https://revistas.inpi.gov.br/rpi/" target="_blank" rel="noreferrer">Publicações e despachos na RPI</a></li>
                </ul>
              </div>}
              <div className={styles.edicoes}>
                <div><strong>{chave === "dados_abertos" ? "Patentes no JD" : "Publicada no JD"}</strong>
                  {noJd && typeof noJd === "object"
                    ? <dl>{Object.entries(noJd).map(([nome, data]) => <div key={nome}><dt>{nome}</dt><dd>{edicao(data)}</dd></div>)}</dl>
                    : <p>{edicao(noJd)}</p>}
                  {chave === "rpi" && painel.edicoes_no_jd?.data_rpi && <small>Edição de {edicao(painel.edicoes_no_jd.data_rpi)}</small>}
                  {chave !== "dados_abertos" && <small className={styles.metaFonte}>
                    Última publicação no JD · {carga ? dataHora(carga.instante) : "Sem registro"}
                    {carga && <><br />Responsável · {carga.tipo === "SERVICO" && "Serviço "}{carga.responsavel}</>}
                  </small>}
                </div>
                <div><strong>{chave === "dados_abertos" ? "Patentes na fonte" : "Na fonte oficial"}</strong><p>{edicao(fontePublicada?.publicada)}</p>
                  {chave !== "dados_abertos" && <small className={styles.metaFonte}>
                    {chave === "badepi" ? "Página atualizada em" : "Data da revista"} ·{" "}
                    {dataPublicada?.data_fonte ? dataFonte(dataPublicada.data_fonte) : "Sem registro"}
                    {dataPublicada?.origem_fonte === "Manual" && <><br />Data informada manualmente</>}
                  </small>}
                  {publicada && <small className={styles.metaFonte}>Conferida em {dataHora(publicada.concluida_em)}</small>}
                </div>
              </div>
              <dl className={styles.execucoes}>
                <div><dt>Última manual</dt><dd>{manual ? `${dataHora(manual.concluida_em)} · ${nomeResponsavel(manual.responsavel)}` : "Sem registro"}</dd></div>
                <div><dt>Última programada</dt><dd>{agendada ? `${dataHora(agendada.concluida_em)} · ${nomeResponsavel(agendada.responsavel)}` : "Sem registro"}</dd></div>
              </dl>
              {dado ? <ResultadoExecucao dado={dado} /> : <p>Aguardando conferência</p>}
              {dado && <p>{dado.detalhe}</p>}
              {chave === "badepi" && <>
                <details className={styles.conferenciaManual}>
                  <summary>Informar versão manualmente</summary>
                  <p>Use se a consulta automática ao INPI estiver indisponível. Informe a versão que você viu no portal para registrar a conferência.</p>
                  <label>Versão conferida no portal (opcional)
                    <input value={versao} placeholder="Ex.: 12.0" inputMode="decimal" maxLength={16} onChange={e => setVersao(e.target.value)} />
                  </label>
                  {versao.trim() && <label>Data e hora exibidas no portal (opcional)
                    <input type="datetime-local" value={atualizacaoBadepi} onChange={e => setAtualizacaoBadepi(e.target.value)} />
                  </label>}
                </details>
                <p><a className={styles.linkOficial} href="https://www.gov.br/inpi/pt-br/inpi-data/dados-e-series-temporais/tabelas-completas-dos-indicadores-de-pi"
                  target="_blank" rel="noreferrer">Consultar tabelas históricas por ano</a></p>
              </>}
              {chave === "rpi" && <p>Para edições antigas, abra o <strong>Link oficial</strong> e escolha <strong>Buscar Patentes</strong> abaixo da tabela. Pesquise pelo número da revista ou por um período.</p>}
              <button disabled={bloqueado} onClick={() => conferir(chave)}>{chave === "dados_abertos" ? "Conferir Patentes" : `Conferir ${fontes[chave]}`}</button>
              {chave === "rpi" && <SimularRpi edicao={fontePublicada?.publicada ?? painel.edicoes_no_jd?.rpi} />}
            </section>;
          })}
        </div>
        <section className="admin-section" id="relatorios-de-conferencia">
          <h2>Relatórios de conferência</h2>
          {!relatorio ? <p>Os relatórios das conferências manuais e agendadas aparecem aqui.</p> : <>
            <label>Execução
              <select value={relatorio.id} onChange={e => setSelecionado(e.target.value)}>
                {painel.relatorios.map(r => <option key={r.id} value={r.id}>{dataHora(r.concluida_em)} · {r.modo === "Manual" ? "Manual" : "Programada"} · {nomeResponsavel(r.responsavel)} · {chaves.filter(c => r.resultados[c]).map(c => fontes[c]).join(", ")}</option>)}
              </select>
            </label>
            <dl className={styles.metadados}>
              <div><dt>Responsável</dt><dd>{nomeResponsavel(relatorio.responsavel)}</dd></div>
              <div><dt>Iniciada em</dt><dd>{dataHora(relatorio.iniciada_em)}</dd></div>
              <div><dt>Concluída em</dt><dd>{dataHora(relatorio.concluida_em)}</dd></div>
            </dl>
            {chaves.map(chave => {
              const dado = relatorio.resultados[chave];
              return dado && <section key={chave} className={styles.resultado}>
                <h3>{fontes[chave]}</h3>
                <ResultadoExecucao dado={dado} />
                {dado.publicada && <p><strong>Edição conferida</strong> {edicao(dado.publicada)}</p>}
                <p>{dado.detalhe}</p>
                {dado.mudancas.length > 0 && <div className="admin-table-scroll"><table>
                  <thead><tr><th scope="col">Pedido</th><th scope="col">Campo</th><th scope="col">Antes / removidos</th><th scope="col">Depois / adicionados</th><th scope="col">No JD</th></tr></thead>
                  <tbody>{dado.mudancas.map((item, i) => <tr key={item.pedido + item.campo + i}>
                    <th scope="row">{item.pedido}</th><td>{campos[item.campo] ?? item.campo}</td>
                    <td>{valor(item.antes)}</td><td>{valor(item.depois)}</td><td>{item.situacao ?? "—"}</td>
                  </tr>)}</tbody>
                </table></div>}
              </section>;
            })}
            <RevisaoDoRelatorio key={relatorio.id} relatorio={relatorio} papel={sessao?.papel}
              recarregar={lerPainel} atualizar={atualizarRevisoes} />
          </>}
        </section>
        <section className="admin-section" id="depois-da-conferencia">
          <h2>Depois da conferência</h2>
          <p>Ao clicar em <strong>Conferir</strong>, o JD compara a fonte oficial com a edição de referência e salva uma prévia. Use o relatório para decidir se há algo a atualizar no site.</p>
          <h3>1. Revise o relatório</h3>
          <ol>
            <li>Abra <a href="#relatorios-de-conferencia">Relatórios de conferência</a> e selecione a <strong>Execução</strong> pela data e pela fonte. Confira a edição e o resultado de cada fonte.</li>
            <li>Na tabela, anote o <strong>Pedido</strong> e o <strong>Campo</strong>. As colunas <strong>Antes / removidos</strong> e <strong>Depois / adicionados</strong> mostram o que mudou entre as edições comparadas. Um código de IPC na coluna de removidos saiu daquela classificação no arquivo novo. O pedido continua existindo.</li>
            <li>Confira a coluna <strong>No JD</strong> e abra a ficha pelo número do pedido em <strong>Propriedade intelectual</strong>. Se o valor novo já aparece na ficha, registre que a mudança está contemplada. Se o valor difere, confira o número do pedido, a data e o ato no INPI antes de decidir.</li>
          </ol>
          {relatorioComMudancas && <p><a className={styles.linkOficial} href="#relatorios-de-conferencia"
            onClick={() => setSelecionado(relatorioComMudancas.id)}>Ver relatório com mudanças</a></p>}
          <h3>O que fazer com cada resultado</h3>
          <ul>
            <li><strong>Em dia ou sem edição posterior.</strong> A edição consultada já está coberta pela referência do JD. Aguarde a próxima conferência.</li>
            <li><strong>Prévia ou comparação concluída.</strong> Revise as diferenças. Se a ficha já contém a mudança, registre a evidência e evite reimportar o mesmo item. Se houver diferença confirmada que ainda falta no JD, encaminhe-a para aprovação. Se a fonte e a ficha entrarem em conflito, deixe o item pendente até esclarecer.</li>
            <li><strong>Nova versão da BADEPI com recorte pendente.</strong> Peça ao responsável pela carga que prepare o recorte baiano da nova versão. Depois, repita a conferência para ver quais processos ou vínculos mudaram.</li>
            <li><strong>Arquivo anterior pendente nos Dados Abertos.</strong> Localize o ZIP da edição atualmente usada como referência, guarde-o no caminho indicado no relatório e repita a conferência.</li>
            <li><strong>BADEPI requer conferência manual.</strong> Abra o <strong>Link oficial</strong>, anote a versão e a data da página, se disponível, e use <strong>Informar versão manualmente</strong>. Depois, clique em <strong>Conferir BADEPI</strong>.</li>
            <li><strong>Conferência indisponível.</strong> Leia o erro no relatório, verifique se a fonte oficial está acessível e tente conferir novamente. Se o erro persistir, encaminhe o relatório ao responsável pela rotina.</li>
          </ul>
          <h3>2. Registre a aprovação</h3>
          <p>Abra a seção <strong>Revisão e aprovação do relatório</strong> na execução escolhida. Indique quais mudanças podem seguir para carga, quais já estão no JD e quais continuam pendentes. Clique em <strong>Salvar revisão</strong> para registrar sua análise. Um administrador pode clicar em <strong>Aprovar relatório</strong>. O console registra automaticamente o responsável e a data.</p>
          <h3>3. Simule a carga da RPI</h3>
          <p>No card da RPI, abra <a href="#simular-carga-rpi">Simular carga da RPI</a>, informe a edição e clique em <strong>Simular carga</strong>. Veja quantos atos já constam no JD, quais seriam novos e quais pedidos mudariam de status.</p>
          <h3>4. Aplicação da carga aprovada</h3>
          <p><strong>Etapa futura.</strong> O botão <strong>Aplicar carga</strong> ainda não está disponível no console. Hoje, <strong>Aprovar relatório</strong> registra a decisão, e as cargas são executadas pelos importadores do JD.</p>
          <ol>
            <li>O administrador verá a fonte, a edição e as mudanças aprovadas que ainda faltam no JD. Pendências e itens já presentes ficarão fora da carga.</li>
            <li>Ao escolher <strong>Aplicar carga</strong>, a API conferirá se os arquivos e a base ativa correspondem ao relatório aprovado. Se algo mudou, será preciso revisar uma nova prévia. Se a comparação continuar válida, o importador da fonte gravará as mudanças no PostgreSQL.</li>
            <li>O console registrará quem executou a carga, a data, o que entrou e eventuais erros. Depois de ativada, a edição e os arquivos usados aparecerão em{" "}
              <Link href="/admin/cobertura#cobertura-tecnica">Fontes e cobertura</Link>.</li>
          </ol>
        </section>
      </>}
  </div>;
}
