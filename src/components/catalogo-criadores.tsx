"use client";

import Link from "next/link";
import { useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { modalidadesGraficosPI, numero } from "@/lib/apresentacao";
import { modalidadesCriadores, type CatalogoCriadoresData, type Criador, type ModalidadeCriador } from "@/lib/criadores";
import { IconeModalidade } from "./icone-modalidade";
import { IconePanorama } from "./icone-panorama";
import { MedidaGeral } from "./visao-geral";
import { AvatarCriador, PainelCriador } from "./perfil-criador";
import geral from "./visao-geral.module.css";
import estilos from "./catalogo-criadores.module.css";

const modalidades = Object.keys(modalidadesCriadores) as ModalidadeCriador[];

function CartaoCriador({ criador, abrir }: { criador: Criador; abrir: (criador: Criador) => void }) {
  return <li className={estilos.cartao}>
    <div className={estilos.fotoIndisponivel}>
      <AvatarCriador nome={criador.nome} />
      <span>Foto indisponível</span>
    </div>
    <div className={estilos.identidade}>
      <h3><button type="button" className={estilos.abrirPerfil} aria-haspopup="dialog"
        onClick={() => abrir(criador)}>{criador.nome}</button></h3>
      <ul className={estilos.siglas} aria-label="Instituições vinculadas aos pedidos">
        {criador.instituicoes.map(inst => <li key={inst.id} title={inst.nome}>{inst.sigla}</li>)}
      </ul>
      <p>{numero(criador.pedidos.length)} {criador.pedidos.length === 1 ? "pedido no recorte" : "pedidos no recorte"}</p>
    </div>
  </li>;
}

export function CatalogoCriadores({ buscaInicial = "", instituicaoInicial = "", instituicaoFixa }: {
  buscaInicial?: string; instituicaoInicial?: string; instituicaoFixa?: string;
}) {
  const [texto, setTexto] = useState(buscaInicial);
  const [busca, setBusca] = useState(buscaInicial);
  const [instituicao, setInstituicao] = useState(instituicaoInicial);
  const [modalidade, setModalidade] = useState<ModalidadeCriador | "">("");
  const [ordem, setOrdem] = useState("pedidos");
  const [pagina, setPagina] = useState(1);
  const [perfil, setPerfil] = useState<Criador | null>(null);
  const instituicaoDaConsulta = instituicaoFixa ?? instituicao;
  const params = new URLSearchParams({ pagina: String(pagina), ordem });
  if (busca) params.set("q", busca);
  if (instituicaoDaConsulta) params.set("instituicao", instituicaoDaConsulta);
  if (modalidade) params.set("modalidade", modalidade);
  const consulta = useConsulta<CatalogoCriadoresData>(`/api/jd/criadores?${params}`);
  const totais = consulta.data?.totais;
  const instituicoes = consulta.data?.instituicoes ?? [];
  const valor = (total?: number) => total === undefined ? "—" : numero(total);

  function limpar() {
    setTexto("");
    setBusca("");
    setInstituicao("");
    setModalidade("");
    setOrdem("pedidos");
    setPagina(1);
  }

  return <>
    <form className={estilos.filtros} data-instituicao-fixa={!!instituicaoFixa} onSubmit={event => {
      event.preventDefault();
      setBusca(texto.trim());
      setPagina(1);
    }}>
      <label>Buscar por nome
        <input type="search" placeholder="Digite o nome do criador" maxLength={160} value={texto}
          onChange={event => setTexto(event.target.value)} />
      </label>
      <button type="submit" className={estilos.buscar}>Buscar</button>
      {!instituicaoFixa && <label>Instituição vinculada ao pedido
        <select value={instituicao} onChange={event => { setInstituicao(event.target.value); setPagina(1); }}>
          <option value="">Todas as instituições</option>
          {instituicao && !instituicoes.some(item => item.id === instituicao) &&
            <option value={instituicao}>Instituição selecionada</option>}
          {instituicoes.map(inst => <option key={inst.id} value={inst.id}>{inst.sigla} · {inst.nome}</option>)}
        </select>
      </label>}
      <label>Modalidade
        <select value={modalidade} onChange={event => { setModalidade(event.target.value as ModalidadeCriador | ""); setPagina(1); }}>
          <option value="">Todas as modalidades</option>
          {modalidades.map(item => <option key={item} value={item}>{modalidadesCriadores[item]}</option>)}
        </select>
      </label>
      <button type="button" onClick={limpar}>Limpar filtros</button>
    </form>

    <section className={estilos.indicadores} aria-label="Indicadores de autoria">
      <div className={geral.gradeMedidas}>
        <div className={geral.medida}><MedidaGeral icone={<IconePanorama categoria="criadores" />}
          valor={valor(totais?.nomes)} rotulo="Criadores" /></div>
        <div className={geral.medida}><MedidaGeral icone={<IconePanorama categoria="ativos-pi" />}
          valor={valor(totais?.pedidos)} rotulo="Pedidos com autoria" /></div>
        <div className={geral.medida}><MedidaGeral icone={<IconePanorama categoria="instituicoes" />}
          valor={valor(totais?.instituicoes)} rotulo="Instituições vinculadas aos pedidos" /></div>
      </div>
      <ul className={estilos.modalidades} aria-label="Cobertura de autoria por modalidade">
        {modalidadesGraficosPI.map(([item, rotulo, sigla]) => {
          const modalidadeComAutoria = modalidades.find(codigo => codigo === item);
          const icone = <IconeModalidade modalidade={item} inline alternativa={sigla} />;
          return <li key={item}>
            {modalidadeComAutoria ? <>{icone} {rotulo} <strong>{valor(totais?.modalidades[modalidadeComAutoria])}</strong></> :
              <Link href={`/propriedade-intelectual?${new URLSearchParams({
                modalidade: item, ...(instituicaoFixa && { instituicao: instituicaoFixa }),
              })}#consulta-pi`}>
                {icone} {rotulo} <span>Sem autoria no recorte</span>
              </Link>}
          </li>;
        })}
      </ul>
    </section>

    <section className={estilos.resultados} aria-labelledby="titulo-resultados-criadores">
      <div className={estilos.cabecalho}>
        <h2 id="titulo-resultados-criadores">Criadores encontrados {totais && `(${numero(totais.nomes)})`}</h2>
        <label>Ordenar por
          <select value={ordem} onChange={event => { setOrdem(event.target.value); setPagina(1); }}>
            <option value="pedidos">Mais pedidos</option>
            <option value="nome">Nome (A–Z)</option>
          </select>
        </label>
      </div>
      {consulta.erro ? <div className="jd-error" role="alert"><p>{consulta.erro}</p>
        <button type="button" onClick={consulta.repetir}>Tentar novamente</button></div>
        : !consulta.data ? <p role="status">Consultando criadores…</p>
        : !consulta.data.items.length ? <p className={estilos.vazio}>Nenhum nome encontrado com esses filtros.</p>
        : <>
          <ul className={estilos.grade}>{consulta.data.items.map(criador =>
            <CartaoCriador key={criador.id} criador={criador} abrir={setPerfil} />)}</ul>
          {consulta.data.paginas > 1 && <nav className="jd-pagination" aria-label="Paginação de criadores">
            <button type="button" disabled={consulta.data.pagina === 1} onClick={() => setPagina(pagina - 1)}>Anterior</button>
            <span>Página {consulta.data.pagina} de {consulta.data.paginas}</span>
            <button type="button" disabled={consulta.data.pagina === consulta.data.paginas} onClick={() => setPagina(pagina + 1)}>Próxima</button>
          </nav>}
        </>}
    </section>
    {perfil && <PainelCriador id={perfil.id} nome={perfil.nome} instituicao={instituicaoFixa} fechar={() => setPerfil(null)} />}
  </>;
}
