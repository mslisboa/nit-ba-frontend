"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { numero, plural } from "@/lib/apresentacao";
import { modalidadesCriadores, type CatalogoCriadoresData, type ModalidadeCriador } from "@/lib/criadores";
import { SeriePorModalidade } from "./comparacao-institucional";
import { IconeModalidade } from "./icone-modalidade";
import { baseCatalogoPI } from "./patentes";
import { DetalheProcessoPI } from "./detalhe-processo-pi";
import { ListaProcessosPI } from "./lista-processos-pi";
import estilos from "./catalogo-criadores.module.css";

const modalidades = Object.keys(modalidadesCriadores) as ModalidadeCriador[];
const nomesDosPedidos = {
  todos: ["pedido de propriedade intelectual", "pedidos de propriedade intelectual"],
  PTN: ["pedido de patente", "pedidos de patente"],
  PRG: ["programa de computador", "programas de computador"],
  DI: ["desenho industrial", "desenhos industriais"],
} as const;

export function AvatarCriador({ nome }: { nome: string }) {
  const partes = nome.trim().split(/\s+/);
  const iniciais = partes.length > 1 ? partes[0].slice(0, 1) + partes[partes.length - 1].slice(0, 1) : partes[0].slice(0, 2);
  return <span className={estilos.iniciais} aria-hidden="true">{iniciais.toUpperCase()}</span>;
}

export function PerfilCriador({ id, instituicao, tituloId, nomeInicial, acoes }: {
  id: string; instituicao?: string; tituloId?: string; nomeInicial?: string; acoes?: ReactNode;
}) {
  const params = new URLSearchParams({ perfil: id, por_pagina: "1" });
  if (instituicao) params.set("instituicao", instituicao);
  const { data, erro, repetir } = useConsulta<CatalogoCriadoresData>(`/api/jd/criadores?${params}`);
  const [modalidade, setModalidade] = useState<ModalidadeCriador | "">("");
  const [modalidadeDoGrafico, setModalidadeDoGrafico] = useState<ModalidadeCriador | "">("");
  const [anoInicial, setAnoInicial] = useState("");
  const [anoFinal, setAnoFinal] = useState("");
  const [pedidoAberto, setPedidoAberto] = useState("");
  const tituloGrafico = useId();
  const tituloPedidos = useId();
  const criador = data?.items[0];
  const nome = criador?.nome ?? nomeInicial;
  const pedidosModalidade = criador?.pedidos.filter(pedido => !modalidade || pedido.modalidade === modalidade) ?? [];
  const contagens = new Map<ModalidadeCriador, Map<number | null, number>>();
  for (const pedido of criador?.pedidos ?? []) {
    if (modalidadeDoGrafico && pedido.modalidade !== modalidadeDoGrafico) continue;
    const porAno = contagens.get(pedido.modalidade) ?? new Map<number | null, number>();
    porAno.set(pedido.ano, (porAno.get(pedido.ano) ?? 0) + 1);
    contagens.set(pedido.modalidade, porAno);
  }
  const series = Object.fromEntries([...contagens].map(([codigo, porAno]) =>
    [codigo, [...porAno].map(([ano, total]) => ({ ano, total }))]));
  const anosDosPedidos = new Set(pedidosModalidade.map(pedido => pedido.ano));
  const anos = [...anosDosPedidos].filter((ano): ano is number => ano !== null).sort((a, b) => b - a);
  const pedidos = pedidosModalidade.filter(({ ano }) => {
    if (anoInicial === "sem-ano") return ano === null;
    if (!anoInicial && !anoFinal) return true;
    return ano !== null && (!anoInicial || ano >= Number(anoInicial)) && (!anoFinal || ano <= Number(anoFinal));
  });
  const fichas = pedidos.flatMap(pedido => pedido.ficha ? [pedido.ficha] : []);
  const pedidoDetalhe = pedidos.find(pedido => pedido.processo_id === pedidoAberto);
  const periodo = anoInicial === "sem-ano" ? " sem ano informado" :
    anoInicial && anoFinal ? (anoInicial === anoFinal ? ` de ${anoInicial}` : ` de ${anoInicial} a ${anoFinal}`) :
    anoInicial ? ` a partir de ${anoInicial}` : anoFinal ? ` até ${anoFinal}` : "";
  const [singular, varios] = nomesDosPedidos[modalidade || "todos"];
  const quantidade = `${numero(pedidos.length)} ${plural(pedidos.length, singular, varios)}`;

  function filtrarModalidade(item: ModalidadeCriador | "") {
    setModalidade(item);
    setModalidadeDoGrafico(item);
    setAnoInicial("");
    setAnoFinal("");
  }

  function selecionarPedidosDoAno(ano: number | null, categoria: ModalidadeCriador | "" = "") {
    setModalidade(categoria);
    if (!categoria) setModalidadeDoGrafico("");
    setAnoInicial(ano === null ? "sem-ano" : String(ano));
    setAnoFinal(ano === null ? "" : String(ano));
  }

  return <article className={estilos.perfil} data-modal={!!acoes}>
    <header className={estilos.perfilCabecalho}>
      {acoes && <>
        <span className={estilos.fundoPerfil} aria-hidden="true" />
        <div className={estilos.acoesPerfil}>{acoes}</div>
      </>}
      {nome && <div className={estilos.retratoPerfil}>
        <AvatarCriador nome={nome} />
        <small>Foto indisponível</small>
      </div>}
      <h2 id={tituloId}>{nome ?? "Perfil do criador"}</h2>
      {!!criador?.instituicoes.length && <ul className={estilos.vinculosCabecalho} aria-label="Instituições vinculadas aos pedidos">
        {criador.instituicoes.map(inst => <li key={inst.id}>
          <Link href={`/instituicoes/${inst.id}`}>{inst.nome}</Link>
        </li>)}
      </ul>}
    </header>
    <div className={estilos.rolagemPerfil}>
    <div className={estilos.conteudoPerfil}>
    {!acoes && <Link className="jd-source" href={instituicao
      ? `/pesquisadores?${new URLSearchParams({ instituicao })}` : "/pesquisadores"}>Voltar para Criadores</Link>}
    {erro ? <div role="alert"><p>{erro}</p><button type="button" onClick={repetir}>Tentar novamente</button></div>
      : !data ? <p role="status">Consultando perfil…</p>
      : !criador ? <p>Nenhum registro encontrado para este perfil.</p>
      : <>
      <section className={estilos.demonstracao} aria-label="Seção acadêmica demonstrativa">
        <h3 className={estilos.tituloDemo}>Perfil acadêmico <span>Demonstrativo</span></h3>
        <dl className={estilos.fichasAcademicas}>
          <div><dt>Formação</dt><dd>Aguardando SIMCC</dd></div>
          <div><dt>Programa de pós-graduação</dt><dd>Aguardando SIMCC</dd></div>
          <div><dt>Currículo Lattes</dt><dd>Aguardando SIMCC</dd></div>
          <div><dt>ORCID</dt><dd>Aguardando SIMCC</dd></div>
        </dl>
        <a className={estilos.simcc} target="_blank" rel="noopener noreferrer"
          href={`https://observatoriocti.secti.ba.gov.br/simcc/busca?${new URLSearchParams({ q: criador.nome })}`}>
          Consultar criador no SIMCC
        </a>
        <details className={estilos.resumoPerfil} open>
          <summary>Resumo demonstrativo</summary>
          <p>Este espaço vai reunir a trajetória acadêmica, as áreas de atuação e as linhas de pesquisa quando o perfil for integrado ao SIMCC.</p>
        </details>
      </section>
      <div className={estilos.perfilGrade}>
        <section>
          <div className={estilos.filtroModalidade} role="group" aria-label="Filtrar pedidos por modalidade">
            <button type="button" aria-pressed={!modalidade} onClick={() => filtrarModalidade("")}>Todos</button>
            {modalidades.map(item => <button key={item} type="button" aria-pressed={modalidade === item}
              onClick={() => filtrarModalidade(item)}>
              <IconeModalidade modalidade={item} inline />{modalidadesCriadores[item]} · {numero(data.totais.modalidades[item])}
            </button>)}
          </div>
          <div className={`${estilos.cabecalho} ${estilos.periodoPerfil}`}>
            <label>Ano inicial
              <select value={anoInicial} onChange={event => {
                setAnoInicial(event.target.value);
                if (event.target.value === "sem-ano") setAnoFinal("");
              }}>
                <option value="">Todos</option>
                {anos.map(item => <option key={item} value={item} disabled={!!anoFinal && item > Number(anoFinal)}>{item}</option>)}
                {anosDosPedidos.has(null) && <option value="sem-ano">Sem ano informado</option>}
              </select>
            </label>
            <label>Ano final
              <select value={anoFinal} disabled={anoInicial === "sem-ano"} onChange={event => setAnoFinal(event.target.value)}>
                <option value="">Todos</option>
                {anos.map(item => <option key={item} value={item} disabled={!!anoInicial && item < Number(anoInicial)}>{item}</option>)}
              </select>
            </label>
          </div>
          {contagens.size > 0 && <section className={estilos.graficoPerfil} aria-labelledby={tituloGrafico}>
            <SeriePorModalidade tituloId={tituloGrafico} dados={series} mostrarLacunas totaisNaLegenda
              consulta={() => `#${tituloPedidos}`}
              selecionarAno={(ano, categoria) => selecionarPedidosDoAno(ano, modalidades.find(item => item === categoria))} />
          </section>}
          <h3 className={estilos.tituloPedidos} id={tituloPedidos} aria-live="polite">
            {modalidade || periodo ? `Você está vendo ${quantidade}${periodo}` :
              `Pedidos de PI documentados no INPI (${numero(pedidos.length)})`}
          </h3>
          {!pedidos.length && <p>Nenhum pedido com esses filtros.</p>}
          {fichas.length > 0 && <ListaProcessosPI itens={fichas} abrir={setPedidoAberto} rotulo="Pedidos do criador" />}
          {pedidos.some(pedido => !pedido.ficha) && <ul className={estilos.listaPerfil} aria-label="Pedidos para consulta no catálogo">
            {pedidos.filter(pedido => !pedido.ficha).map(pedido => <li key={pedido.processo_id}>
              <small><IconeModalidade modalidade={pedido.modalidade} inline />{modalidadesCriadores[pedido.modalidade]}
                {pedido.ano && ` · ${pedido.ano}`}</small>
              <Link className="jd-source" href={`/propriedade-intelectual?${new URLSearchParams({
                modalidade: pedido.modalidade, q: pedido.numero,
              })}#consulta-pi`}>{pedido.titulo ?? pedido.numero}</Link>
            </li>)}
          </ul>}
          {pedidoDetalhe && <DetalheProcessoPI key={pedidoDetalhe.processo_id} pid={pedidoDetalhe.processo_id}
            base={baseCatalogoPI(pedidoDetalhe.modalidade)} titulo={modalidadesCriadores[pedidoDetalhe.modalidade]} filtros=""
            fechar={() => {
              setPedidoAberto("");
              requestAnimationFrame(() => document.getElementById(`abrir-${pedidoDetalhe.processo_id}`)?.focus());
            }} />}
        </section>
        <aside>
          <h3>Informações gerais</h3>
          <dl className={estilos.medidasPerfil}>
            <div><dt>Total de pedidos</dt><dd>{numero(data.totais.pedidos)}</dd></div>
            {modalidades.map(item => <div key={item}><dt>{modalidadesCriadores[item]}</dt>
              <dd>{numero(data.totais.modalidades[item])}</dd></div>)}
          </dl>
          <p className={estilos.fonte}>Fonte INPI. A autoria é agrupada por nome e pode reunir homônimos.</p>
        </aside>
      </div></>}
    </div>
    </div>
  </article>;
}

export function PainelCriador({ id, nome, instituicao, fechar }: {
  id: string; nome: string; instituicao?: string; fechar: () => void;
}) {
  const painel = useRef<HTMLDialogElement>(null);
  const iniciouNoFundo = useRef(false);
  const titulo = useId();
  useEffect(() => {
    const dialogo = painel.current;
    const anterior = document.activeElement;
    dialogo?.showModal();
    return () => {
      dialogo?.close();
      if (anterior instanceof HTMLElement) anterior.focus({ preventScroll: true });
    };
  }, []);
  function clicouNoFundo({ target, currentTarget }: SyntheticEvent<HTMLDialogElement>) {
    return target === currentTarget || (target instanceof HTMLElement && target.classList.contains(estilos.fundoPerfil));
  }
  return <dialog ref={painel} className={estilos.painelPerfil} aria-labelledby={titulo}
    onPointerDown={event => { iniciouNoFundo.current = event.isPrimary && clicouNoFundo(event); }}
    onPointerCancel={() => { iniciouNoFundo.current = false; }}
    onClick={event => {
      if (iniciouNoFundo.current && clicouNoFundo(event)) fechar();
      iniciouNoFundo.current = false;
    }}
    onCancel={event => { event.preventDefault(); fechar(); }}>
    <PerfilCriador id={id} instituicao={instituicao} nomeInicial={nome} tituloId={titulo} acoes={<>
      <Link className="jd-source" href={`/pesquisadores?${new URLSearchParams({
        perfil: id, ...(instituicao && { instituicao }),
      })}`}>Abrir página completa</Link>
      <button type="button" aria-label="Fechar perfil" title="Fechar perfil" onClick={fechar}>×</button>
    </>} />
  </dialog>;
}
