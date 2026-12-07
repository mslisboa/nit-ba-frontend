"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./processos-pi.module.css";

export function AjudaCampoPI({ campo, children }: { campo: string; children: ReactNode }) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const [posicao, setPosicao] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);

  function abrir() {
    const ancora = botao.current?.getBoundingClientRect();
    if (!ancora) return;
    const largura = document.documentElement.clientWidth;
    const altura = document.documentElement.clientHeight;
    const width = Math.min(300, largura - 16);
    const left = Math.max(8, Math.min(ancora.left + ancora.width / 2 - width / 2, largura - width - 8));
    setPosicao({ left, width, ...(altura - ancora.bottom >= 130 ? { top: ancora.bottom } : { bottom: altura - ancora.top }) });
  }

  useEffect(() => {
    if (!posicao) return;
    const fechar = () => setPosicao(null);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      window.removeEventListener("scroll", fechar, true);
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
      onClick={() => posicao ? setPosicao(null) : abrir()}>!</button>
    <span id={id} className={styles.textoAjuda} style={posicao ?? undefined} hidden={!posicao}>{children}</span>
  </span>;
}
