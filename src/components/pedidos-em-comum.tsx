"use client";

import Link from "next/link";
import { useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { modalidadesGraficosPI, nomeInstituicao, numero, plural } from "@/lib/apresentacao";
import type { PerfilData } from "@/lib/types";
import { LogoInstitucional } from "./cartao-instituicao";
import { DetalheProcessoPI } from "./detalhe-processo-pi";
import { ListaProcessosPI, type ItemCatalogoPI } from "./lista-processos-pi";
import { baseCatalogoPI, type ModalidadeCatalogo } from "./patentes";
import styles from "./institucional.module.css";

type ResumoVinculos = {
  pedidos_por_vinculo: { total: number; instituicoes: string[] }[];
};
type Referencia = { id: string; nome: string; sigla: string };

export function PedidosEmComum({ instituicao }: { instituicao: string }) {
  const rota = (modalidade: ModalidadeCatalogo) => `${baseCatalogoPI(modalidade)}/resumo?por_instituicao=true`;
  const consultas = [
    useConsulta<ResumoVinculos>(rota("PTN")), useConsulta<ResumoVinculos>(rota("PRG")),
    useConsulta<ResumoVinculos>(rota("MRC")), useConsulta<ResumoVinculos>(rota("DI")),
    useConsulta<ResumoVinculos>(rota("IG")), useConsulta<ResumoVinculos>(rota("TCI")),
  ];
  const cadastro = useConsulta<{ instituicoes: Referencia[] }>("/api/jd/patentes/opcoes");
  const falhas = [...consultas, cadastro].filter(consulta => consulta.erro);
  const carregando = [...consultas, cadastro].some(consulta => !consulta.data);
  const totais = new Map<string, number>();
  for (const consulta of consultas) {
    for (const grupo of consulta.data?.pedidos_por_vinculo ?? []) {
      if (!grupo.instituicoes.includes(instituicao)) continue;
      for (const id of new Set(grupo.instituicoes)) {
        if (id !== instituicao) totais.set(id, (totais.get(id) ?? 0) + grupo.total);
      }
    }
  }
  const parceiras = (cadastro.data?.instituicoes ?? [])
    .map(ref => ({ ...ref, total: totais.get(ref.id) ?? 0 }))
    .filter(ref => ref.total > 0)
    .sort((a, b) => b.total - a.total || a.sigla.localeCompare(b.sigla, "pt-BR"));

  return <section className={styles.blocoPerfil} aria-label="Pedidos em comum">
    <h3>Pedidos em comum</h3>
    {falhas.length ? <p role="alert">Não foi possível consultar os pedidos em comum.{" "}
      <button type="button" onClick={() => falhas.forEach(consulta => consulta.repetir())}>Tentar novamente</button>
    </p> : carregando ? <p role="status">Consultando pedidos em comum…</p> : parceiras.length ? <ul className={styles.listaParceiras} role="list">
      {parceiras.map(({ id, sigla, nome, total }) =>
        <li key={id}>
          <Link className={styles.cartaoParceira} href={`/instituicoes/${instituicao}/pedidos-em-comum?com=${id}`} title={nome}
            aria-label={`Ver ${numero(total)} ${plural(total, "pedido em comum", "pedidos em comum")} com ${sigla}`}>
            <LogoInstitucional sigla={sigla} />
            <span><strong>{numero(total)}</strong> {plural(total, "pedido em comum", "pedidos em comum")}</span>
          </Link>
        </li>)}
    </ul> : <p>Nenhum pedido em comum encontrado no recorte.</p>}
  </section>;
}

const porPagina = 20;
type PaginaPedidos = { total: number; items: ItemCatalogoPI[] };

function ListaPorModalidade({ modalidade, rotulo, filtros, inicial }: {
  modalidade: ModalidadeCatalogo; rotulo: string; filtros: string; inicial: PaginaPedidos;
}) {
  const [pagina, setPagina] = useState(1);
  const [pedido, setPedido] = useState("");
  const base = baseCatalogoPI(modalidade);
  const consulta = useConsulta<PaginaPedidos>(pagina === 1 ? null :
    `${base}?${filtros}&pagina=${pagina}&por_pagina=${porPagina}`);
  const data = pagina === 1 ? inicial : consulta.data;

  return <section className="jd-panel" aria-label={rotulo}>
    <h2>{rotulo} ({numero(inicial.total)})</h2>
    {consulta.erro ? <p role="alert">Consulta indisponível. <button type="button" onClick={consulta.repetir}>Tentar novamente</button></p> :
      data ? <ListaProcessosPI itens={data.items} abrir={setPedido} rotulo={`${rotulo} em comum`} />
        : <p role="status">Consultando pedidos…</p>}
    {inicial.total > porPagina && <nav className="jd-pagination" aria-label={`Paginação de ${rotulo}`}>
      <button type="button" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
      <span>Página {pagina} de {Math.ceil(inicial.total / porPagina)}</span>
      <button type="button" disabled={pagina * porPagina >= inicial.total} onClick={() => setPagina(pagina + 1)}>Próxima</button>
    </nav>}
    {pedido && <DetalheProcessoPI key={pedido} pid={pedido} base={base} titulo={rotulo} filtros={filtros}
      fechar={() => {
        setPedido("");
        requestAnimationFrame(() => document.getElementById(`abrir-${pedido}`)?.focus());
      }} />}
  </section>;
}

export function ListaPedidosEmComum({ instituicao, parceiras, modalidade, de, ate }: {
  instituicao: string; parceiras: string[]; modalidade?: ModalidadeCatalogo; de: string; ate: string;
}) {
  const cadastro = useConsulta<{ items: PerfilData["instituicao"][] }>("/api/jd/instituicoes?todos=true");
  const ids = [instituicao, ...parceiras];
  const parametros = new URLSearchParams({ combinar_instituicoes: "TODAS" });
  ids.forEach(id => parametros.append("instituicoes", id));
  if (de) parametros.set("ano_de", de);
  if (ate) parametros.set("ano_ate", ate);
  const filtros = parametros.toString();
  const rota = (codigo: ModalidadeCatalogo) => !modalidade || codigo === modalidade
    ? `${baseCatalogoPI(codigo)}?${filtros}&por_pagina=${porPagina}` : null;
  const consultas = {
    PTN: useConsulta<PaginaPedidos>(rota("PTN")), PRG: useConsulta<PaginaPedidos>(rota("PRG")),
    MRC: useConsulta<PaginaPedidos>(rota("MRC")), DI: useConsulta<PaginaPedidos>(rota("DI")),
    IG: useConsulta<PaginaPedidos>(rota("IG")), TCI: useConsulta<PaginaPedidos>(rota("TCI")),
  };
  const resultados = modalidade ? [consultas[modalidade]] : Object.values(consultas);
  const falhas = [cadastro, ...resultados].filter(consulta => consulta.erro);
  const carregando = resultados.some(consulta => !consulta.data);
  const total = resultados.reduce((soma, consulta) => soma + (consulta.data?.total ?? 0), 0);
  const nomes = cadastro.data && ids.map(id => {
    const item = cadastro.data?.items.find(ref => ref.id === id);
    return item ? nomeInstituicao(item) : "";
  }).filter(Boolean);
  return <>
    <p><Link href={`/instituicoes/${instituicao}`}>Voltar ao perfil do NIT</Link></p>
    {!!nomes?.length && <p>{new Intl.ListFormat("pt-BR").format(nomes)}</p>}
    <p>Pedidos vinculados a todos os NITs selecionados.</p>
    {(de || ate) && <p>{de && ate ? (de === ate ? `Ano de entrada em ${de}` : `Anos de entrada de ${de} a ${ate}`) :
      de ? `Anos de entrada a partir de ${de}` : `Anos de entrada até ${ate}`}</p>}
    {falhas.length ? <p role="alert">Parte da consulta está indisponível.{" "}
      <button type="button" onClick={() => falhas.forEach(consulta => consulta.repetir())}>Tentar novamente</button></p>
      : carregando ? <p role="status">Consultando pedidos em comum…</p>
      : <p>{numero(total)} {plural(total, "pedido em comum", "pedidos em comum")} no recorte.</p>}
    {modalidadesGraficosPI.filter(([codigo]) => !modalidade || modalidade === codigo).map(([codigo, rotulo]) => {
      const inicial = consultas[codigo].data;
      return inicial?.total ? <ListaPorModalidade key={codigo} modalidade={codigo} {...{ rotulo, filtros, inicial }} /> : null;
    })}
  </>;
}
