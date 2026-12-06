"use client";

import Link from "next/link";
import { useConsulta } from "@/hooks/use-consulta";
import { nomeEstrutura, numero } from "@/lib/apresentacao";
import type { Lista } from "@/lib/types";
import type { ItemCatalogoPI } from "./lista-processos-pi";
import { baseCatalogoPI, type ModalidadeCatalogo } from "./patentes";

const modalidades = [
  ["PTN", "Patentes"], ["PRG", "Programas de computador"], ["MRC", "Marcas"], ["DI", "Desenhos industriais"],
  ["IG", "Indicações geográficas"], ["TCI", "Topografias de circuitos integrados"],
] as const;

function linkPI(modalidade: ModalidadeCatalogo, q: string) {
  return `/propriedade-intelectual?${new URLSearchParams({ modalidade, q })}#consulta-pi`;
}

function ResultadoPI({ modalidade, rotulo, termo }: { modalidade: ModalidadeCatalogo; rotulo: string; termo: string }) {
  const params = new URLSearchParams({ q: termo, por_pagina: "3" });
  const { data, erro, repetir } = useConsulta<{ total: number; items: ItemCatalogoPI[] }>(`${baseCatalogoPI(modalidade)}?${params}`);

  return <div>
    <h3>{rotulo}{data && ` (${numero(data.total)})`}</h3>
    {erro ? <p role="alert">Consulta indisponível. <button type="button" onClick={repetir}>Tentar novamente</button></p> :
      !data ? <p role="status">Buscando…</p> : data.items.length ? <>
        <ul>{data.items.map(item => <li key={item.processo_id}>
          <Link className="jd-source" href={linkPI(modalidade, item.numero_original)}>{item.titulo ?? item.numero_original}</Link>
        </li>)}</ul>
        <Link className="jd-source" href={linkPI(modalidade, termo)}>Ver resultados em {rotulo}</Link>
      </> : <p>Nenhum processo encontrado.</p>}
  </div>;
}

export function ResultadosBusca({ termo }: { termo: string }) {
  const params = new URLSearchParams({ q: termo, tipo: "INSTITUIÇÃO", buscar_campi: "true", todos: "true" });
  const { data, erro, repetir } = useConsulta<Lista>(`/api/jd/instituicoes?${params}`);

  return <>
    <section className="jd-panel">
      <h2>NITs e Instituições{data && ` (${numero(data.total)})`}</h2>
      {erro ? <p role="alert">Consulta indisponível. <button type="button" onClick={repetir}>Tentar novamente</button></p> :
        !data ? <p role="status">Buscando…</p> : data.items.length ? <>
          <ul>{data.items.slice(0, 3).map(item => <li key={item.id}>
            <Link className="jd-source" href={`/instituicoes/${item.id}`}>{item.nome}</Link>
            {item.estrutura.trim() && <> · {nomeEstrutura(item)}</>}
          </li>)}</ul>
          <Link className="jd-source" href={`/instituicoes?${new URLSearchParams({ q: termo })}`}>Ver resultados em NITs e Instituições</Link>
        </> : <p>Nenhuma instituição encontrada.</p>}
    </section>
    <section className="jd-panel">
      <h2>Propriedade intelectual</h2>
      {modalidades.map(([modalidade, rotulo]) => <ResultadoPI key={modalidade} {...{ modalidade, rotulo, termo }} />)}
    </section>
    <section className="jd-panel">
      <h2>Criadores</h2>
      <p>Catálogo em integração. <Link className="jd-source" href="/pesquisadores">Abrir Criadores</Link></p>
    </section>
  </>;
}
