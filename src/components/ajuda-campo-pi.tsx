"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./processos-pi.module.css";

export function AjudaCampoPI({ campo, children }: { campo: string; children: ReactNode }) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const texto = useRef<HTMLSpanElement>(null);
  const [posicao, setPosicao] = useState<CSSProperties | null>(null);

  function abrir() {
    const ancora = botao.current?.getBoundingClientRect();
    if (!ancora) return;
    const largura = document.documentElement.clientWidth;
    const altura = document.documentElement.clientHeight;
    const width = Math.min(300, largura - 16);
    const left = Math.max(8, Math.min(ancora.left + ancora.width / 2 - width / 2, largura - width - 8));
    const espacoAbaixo = altura - ancora.bottom;
    const abaixo = espacoAbaixo >= 240 || espacoAbaixo >= ancora.top;
    const maxHeight = Math.max(0, (abaixo ? espacoAbaixo : ancora.top) - 8);
    setPosicao({ left, width, maxHeight, overflowY: "auto", overscrollBehavior: "contain",
      ...(abaixo ? { top: ancora.bottom } : { bottom: altura - ancora.top }) });
  }

  useEffect(() => {
    if (!posicao) return;
    const fechar = () => setPosicao(null);
    const fecharAoRolar = (event: Event) => {
      if (!(event.target instanceof Node && texto.current?.contains(event.target))) fechar();
    };
    window.addEventListener("scroll", fecharAoRolar, true);
    window.addEventListener("resize", fechar);
    return () => {
      window.removeEventListener("scroll", fecharAoRolar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [posicao]);

  return <span className={styles.ajudaCampo}
    onPointerEnter={event => { if (event.pointerType === "mouse") abrir(); }}
    onPointerLeave={event => {
      if (event.pointerType === "mouse" && !event.currentTarget.querySelector(":focus-visible")) setPosicao(null);
    }}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPosicao(null); }}
    onKeyDown={event => {
      if (event.key === "Escape" && posicao) {
        event.preventDefault();
        event.stopPropagation();
        botao.current?.focus();
        setPosicao(null);
      }
    }}>
    <button ref={botao} type="button" className={styles.botaoAjuda} aria-label={`Explicação sobre ${campo}`}
      aria-expanded={!!posicao} aria-controls={id}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) abrir(); }}
      onClick={event => {
        event.preventDefault();
        if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "mouse") abrir();
        else if (posicao) setPosicao(null);
        else abrir();
      }}>!</button>
    <span ref={texto} id={id} className={styles.textoAjuda} style={posicao ?? undefined} hidden={!posicao}>{children}</span>
  </span>;
}

export function AjudaStatusPatente({ children }: { children?: ReactNode }) {
  return <AjudaCampoPI campo="o status da patente">
    {children ?? "O status resume os avisos e decisões do INPI disponíveis para o pedido."}
  </AjudaCampoPI>;
}
