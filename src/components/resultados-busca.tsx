"use client";

import Link from "next/link";
import { useConsulta } from "@/hooks/use-consulta";
import { nomeEstrutura, nomeInstituicao, numero } from "@/lib/apresentacao";
import type { Lista } from "@/lib/types";
import { TrechoBuscaPatente, type ItemCatalogoPI } from "./lista-processos-pi";
import { baseCatalogoPI, type ModalidadeCatalogo } from "./patentes";
import { IconeModalidade } from "./icone-modalidade";
import styles from "./resultados-busca.module.css";

const modalidades = [
  ["PTN", "Patentes"], ["PRG", "Programas de computador"], ["MRC", "Marcas"], ["DI", "Desenhos industriais"],
  ["IG", "Indicações geográficas"], ["TCI", "Topografias de circuitos integrados"],
] as const;

function linkPI(modalidade: ModalidadeCatalogo, q: string) {
  return `/propriedade-intelectual?${new URLSearchParams({ modalidade, q })}#consulta-pi`;
}

function ResultadoPI({ modalidade, rotulo, filtros, selecionar }: {
  modalidade: ModalidadeCatalogo; rotulo: string; filtros: string; selecionar?: (modalidade: ModalidadeCatalogo) => void;
}) {
  const params = new URLSearchParams(filtros);
  params.set("por_pagina", "3");
  const { data, erro, repetir } = useConsulta<{ total: number; items: ItemCatalogoPI[] }>(`${baseCatalogoPI(modalidade)}?${params}`);

  return <div>
    <div className={styles.cabecalho}>
      <h3><IconeModalidade modalidade={modalidade} inline />{rotulo}{data && ` (${numero(data.total)})`}</h3>
      {!!data?.items.length && (selecionar
        ? <button className={styles.verResultados} type="button"
          onClick={() => selecionar(modalidade)}>Ver resultados em {rotulo}</button>
        : <Link className={styles.verResultados} href={linkPI(modalidade, params.get("q") ?? "")}>Ver resultados em {rotulo}</Link>)}
    </div>
    {erro ? <p role="alert">Consulta indisponível. <button type="button" onClick={repetir}>Tentar novamente</button></p> :
      !data ? <p role="status">Buscando…</p> : data.items.length ?
        <ul>{data.items.map(item => <li key={item.processo_id}>
          <Link className="jd-source" href={linkPI(modalidade, item.numero_original)}>{item.titulo ?? item.numero_original}</Link>
          {item.trecho_resumo_busca && <TrechoBuscaPatente trecho={item.trecho_resumo_busca} />}
        </li>)}</ul>
      : <p>Nenhum processo encontrado.</p>}
  </div>;
}

export function ResultadosBusca({ termo }: { termo: string }) {
  const params = new URLSearchParams({ q: termo, tipo: "INSTITUIÇÃO", buscar_campi: "true", todos: "true" });
  const { data, erro, repetir } = useConsulta<Lista>(`/api/jd/instituicoes?${params}`);

  return <>
    <section className="jd-panel">
      <div className={styles.cabecalho}>
        <h2>NITs e Instituições{data && ` (${numero(data.total)})`}</h2>
        {!!data?.items.length && <Link className={styles.verResultados} href={`/instituicoes?${new URLSearchParams({ q: termo })}`}>
          Ver resultados em NITs e Instituições
        </Link>}
      </div>
      {erro ? <p role="alert">Consulta indisponível. <button type="button" onClick={repetir}>Tentar novamente</button></p> :
        !data ? <p role="status">Buscando…</p> : data.items.length ?
          <ul>{data.items.slice(0, 3).map(item => <li key={item.id}>
            <Link className="jd-source" href={`/instituicoes/${item.id}`}>{nomeInstituicao(item)}</Link>
            {item.estrutura.trim() && <> · {nomeEstrutura(item)}</>}
          </li>)}</ul>
        : <p>Nenhuma instituição encontrada.</p>}
    </section>
    <section className="jd-panel">
      <h2>Propriedade intelectual</h2>
      <ResultadosModalidadesPI filtros={new URLSearchParams({ q: termo }).toString()} />
    </section>
    <section className="jd-panel">
      <div className={styles.cabecalho}>
        <h2>Criadores</h2>
        <Link className={styles.verResultados} href={`/pesquisadores?${new URLSearchParams({ q: termo })}`}>Ver resultados em Criadores</Link>
      </div>
    </section>
  </>;
}

export function ResultadosModalidadesPI({ filtros, somenteOutras = false, selecionar }: {
  filtros: string; somenteOutras?: boolean; selecionar?: (modalidade: ModalidadeCatalogo) => void;
}) {
  const exibidas = somenteOutras ? modalidades.filter(([codigo]) => codigo === "DI" || codigo === "IG" || codigo === "TCI") : modalidades;
  return exibidas.map(([modalidade, rotulo]) => <ResultadoPI key={modalidade} {...{ modalidade, rotulo, filtros, selecionar }} />);
}
