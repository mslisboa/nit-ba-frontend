"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useConsulta } from "@/hooks/use-consulta";
import { nomeModalidade, numero, situacaoPatente } from "@/lib/apresentacao";
import type { EtapaPatente, ModPI } from "@/lib/pi-types";
import { AjudaCampoPI } from "./ajuda-campo-pi";
import styles from "./inicio.module.css";
import processos from "./processos-pi.module.css";

type Pedido = { id: string; numero: string; modalidade: ModPI; titulo: string | null };
type Mudanca = Pedido & { antes: EtapaPatente["estado"]; depois: EtapaPatente["estado"]; data_despacho: string | null };
type Atualizacoes = {
  atualizacao: string | null;
  carga: string | null;
  anterior: string | null;
  adicionados: Pedido[];
  mudancas: Mudanca[];
};

const dataBrasil = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo",
});

function Data({ valor }: { valor: string }) {
  const texto = /^\d{4}-\d{2}-\d{2}$/.test(valor)
    ? valor.split("-").reverse().join("/")
    : dataBrasil.format(new Date(valor)).replace(", ", " às ");
  return <time dateTime={valor}>{texto}</time>;
}

function passoDosCartoes(faixa: HTMLDivElement) {
  const primeiro = faixa.children[0]?.getBoundingClientRect();
  const segundo = faixa.children[1]?.getBoundingClientRect();
  return primeiro && segundo ? segundo.left - primeiro.left : 0;
}

function CartaoNovidade({ pedido, carga, ordem, repetido = false }: {
  pedido: Pedido | Mudanca; carga: string; ordem: number; repetido?: boolean;
}) {
  const mudanca = "antes" in pedido ? pedido : undefined;
  const consulta = new URLSearchParams({ modalidade: pedido.modalidade, q: `"${pedido.numero}"` });
  return <article className={`${processos.card} ${styles.cartaoAtualizacao}`} aria-hidden={repetido || undefined}>
    <div className={styles.topoCartaoAtualizacao}>
      <span className={processos.status} data-estado={mudanca?.depois}>
        {mudanca ? `Status: ${situacaoPatente[mudanca.depois].rotulo}` : "Pedido adicionado"}
      </span>
      <span className={styles.numeroNovidade} aria-hidden="true">{numero(ordem)}</span>
    </div>
    <h3 className={processos.tituloCard}>{pedido.titulo || pedido.numero}</h3>
    <dl className={processos.dadosCard}>
      <div><dt>Número do pedido no INPI</dt><dd>{pedido.numero}</dd></div>
      <div><dt>{mudanca ? "Mudança registrada no banco de dados" : "Adicionado ao portal em"}</dt><dd><Data valor={carga} /></dd></div>
      <div><dt><strong>Modalidade</strong></dt><dd><strong>{nomeModalidade(pedido.modalidade)}</strong></dd></div>
      {mudanca?.data_despacho && <div><dt>Publicação do despacho no INPI</dt><dd><Data valor={mudanca.data_despacho} /></dd></div>}
      {mudanca && <div className={processos.linhaCompleta}>
        <dt>Mudança de status</dt>
        <dd>De <strong>{situacaoPatente[mudanca.antes].rotulo}</strong> para <strong>{situacaoPatente[mudanca.depois].rotulo}</strong></dd>
      </div>}
    </dl>
    <Link className={processos.abrirCard} prefetch={false} href={`/propriedade-intelectual?${consulta}#consulta-pi`}
      tabIndex={repetido ? -1 : undefined} aria-label={`Ver pedido ${pedido.numero} no catálogo`}>Ver pedido</Link>
  </article>;
}

function CarrosselNovidades({ dados, carga }: { dados: Atualizacoes; carga: string }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [pausado, setPausado] = useState(false);
  const [sobPonteiro, setSobPonteiro] = useState(false);
  const [comFoco, setComFoco] = useState(false);
  const [posicao, setPosicao] = useState({ inicio: 0, visiveis: 3 });
  const pedidos: (Pedido | Mudanca)[] = [...dados.adicionados, ...dados.mudancas];
  const total = pedidos.length;

  const atualizarPosicao = useCallback((faixa: HTMLDivElement) => {
    const passo = passoDosCartoes(faixa);
    if (!passo) return;
    const inicio = Math.round(faixa.scrollLeft / passo) % total;
    const visiveis = Math.max(1, Math.round(faixa.clientWidth / passo));
    setPosicao(atual => atual.inicio === inicio && atual.visiveis === visiveis ? atual : { inicio, visiveis });
  }, [total]);
  const podeGirar = total > posicao.visiveis;

  useEffect(() => {
    const faixa = trilho.current;
    if (!faixa || total < 2) return;
    const observador = new ResizeObserver(() => atualizarPosicao(faixa));
    observador.observe(faixa);
    return () => observador.disconnect();
  }, [atualizarPosicao, total]);

  useEffect(() => {
    const elemento = trilho.current;
    if (!elemento || pausado || sobPonteiro || comFoco || !podeGirar) return;
    const faixa = elemento;
    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    let naTela = false;
    let quadro: number | undefined;
    let anterior: number | undefined;
    let deslocamento = faixa.scrollLeft;
    let posicaoAplicada = deslocamento;
    let passo = passoDosCartoes(faixa);

    function animar(agora: number) {
      if (faixa.scrollLeft !== posicaoAplicada) deslocamento = faixa.scrollLeft;
      if (passo > 0 && anterior !== undefined) {
        // No vídeo, a faixa percorre a largura de um cartão com seu espaçamento em cerca de quatro segundos.
        const decorrido = Math.min(agora - anterior, 64);
        deslocamento = (deslocamento + passo * decorrido / 4000) % (passo * total);
        faixa.scrollLeft = deslocamento;
        posicaoAplicada = faixa.scrollLeft;
      }
      anterior = agora;
      quadro = requestAnimationFrame(animar);
    }

    function parar() {
      if (quadro !== undefined) cancelAnimationFrame(quadro);
      quadro = undefined;
      anterior = undefined;
    }

    function controlarMovimento() {
      if (!naTela || document.hidden || movimentoReduzido.matches) parar();
      else if (quadro === undefined) quadro = requestAnimationFrame(animar);
    }

    const visibilidade = new IntersectionObserver(([area]) => {
      naTela = area.isIntersecting;
      controlarMovimento();
    });
    const tamanho = new ResizeObserver(() => { passo = passoDosCartoes(faixa); });
    visibilidade.observe(faixa);
    tamanho.observe(faixa);
    document.addEventListener("visibilitychange", controlarMovimento);
    movimentoReduzido.addEventListener("change", controlarMovimento);
    return () => {
      parar();
      visibilidade.disconnect();
      tamanho.disconnect();
      document.removeEventListener("visibilitychange", controlarMovimento);
      movimentoReduzido.removeEventListener("change", controlarMovimento);
    };
  }, [comFoco, pausado, podeGirar, sobPonteiro, total]);

  function navegar(direcao: -1 | 1) {
    const faixa = trilho.current;
    if (!faixa) return;
    const passo = passoDosCartoes(faixa);
    if (!passo) return;
    setPausado(true);
    const atual = faixa.scrollLeft / passo;
    let destino = direcao === 1 ? Math.floor(atual + .01) + 1 : Math.ceil(atual - .01) - 1;
    if (destino < 0) {
      faixa.scrollLeft = total * passo;
      destino = total - 1;
    } else if (destino > total) {
      faixa.scrollLeft = 0;
      destino = 1;
    }
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    faixa.scrollTo({ left: destino * passo, behavior: reduzido ? "instant" : "smooth" });
  }

  if (!pedidos.length) return <p>Nenhuma novidade nesta atualização.</p>;
  return <div className={styles.carrosselAtualizacoes} role="group" aria-label="Cartões de novidades">
    <p className={styles.contagemAtualizacoes}>
      Pedidos adicionados <strong>{numero(dados.adicionados.length)}</strong>
      <span aria-hidden="true"> · </span>
      Mudanças de status <strong>{numero(dados.mudancas.length)}</strong>
    </p>
    <div className={styles.trilhoAtualizacoes} ref={trilho} onScroll={event => atualizarPosicao(event.currentTarget)}
      onPointerEnter={event => { if (event.pointerType === "mouse") setSobPonteiro(true); }}
      onPointerLeave={event => { if (event.pointerType === "mouse") setSobPonteiro(false); }}
      onFocus={() => setComFoco(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setComFoco(false); }}
      onPointerDown={event => { if (event.pointerType === "touch") setPausado(true); }}>
      {pedidos.map((pedido, indice) => <CartaoNovidade key={pedido.id} pedido={pedido} carga={carga} ordem={indice + 1} />)}
      {podeGirar && pedidos.slice(0, posicao.visiveis).map((pedido, indice) =>
        <CartaoNovidade key={`repetido-${pedido.id}`} pedido={pedido} carga={carga} ordem={indice + 1} repetido />)}
    </div>
    {podeGirar && <div className={styles.controlesAtualizacoes}>
      <button type="button" className={styles.reproducaoAtualizacoes} onClick={() => setPausado(valor => !valor)}>
        {pausado ? "Retomar" : "Pausar"}
      </button>
      <button type="button" aria-label="Cartão anterior" onClick={() => navegar(-1)}>←</button>
      <span>{Array.from({ length: posicao.visiveis }, (_, i) => numero((posicao.inicio + i) % total + 1)).join(", ")} de {numero(total)}</span>
      <button type="button" aria-label="Próximo cartão" onClick={() => navegar(1)}>→</button>
    </div>}
  </div>;
}

const rotaAtualizacoes = "/api/jd/atualizacoes-pi";

export function AtualizacoesInicio() {
  const { data, erro, repetir } = useConsulta<Atualizacoes>(rotaAtualizacoes);
  const atualizacao = data?.atualizacao;
  return <section className={`jd-panel ${styles.atualizacoes}`} aria-labelledby="titulo-atualizacoes">
    <div className={styles.tituloAtualizacoes}>
      <h2 id="titulo-atualizacoes">Novidades nos NITs</h2>
      <AjudaCampoPI campo="as novidades nos NITs">
        A última carga é comparada com a anterior para mostrar os pedidos que entraram no catálogo e as patentes cujo status mudou.
      </AjudaCampoPI>
    </div>
    {erro && <p>Atualizações indisponíveis. <button type="button" onClick={repetir}>Tentar novamente</button></p>}
    {!data && !erro && <p role="status">Carregando atualizações…</p>}
    {atualizacao && <dl className={styles.dataAtualizacao}>
      <dt>{atualizacao.length === 10 ? "Data da cópia publicada" : "Última atualização da base"}</dt>
      <dd><Data valor={atualizacao} /></dd>
    </dl>}
    {data && !atualizacao && <p>A data da última atualização está indisponível.</p>}
    {atualizacao && !data.anterior && <p>As novidades aparecerão após a próxima carga registrada.</p>}
    {data?.carga && data.anterior && <CarrosselNovidades key={data.carga} dados={data} carga={data.carga} />}
  </section>;
}
