"use client";

import { useRef, useState } from "react";
import { CaminhoGeral } from "./visao-geral";
import styles from "./pesquisa-maria.module.css";

const sugestoes = [
  "Como os NITs apoiam os criadores na proteção de suas invenções?",
  "Quais são os pedidos de patente mais recentes no recorte baiano?",
  "Em quais territórios da Bahia há NITs ou estruturas de inovação?",
  "Como evoluíram os pedidos de patentes e de registro de software na Bahia?",
];

export function PesquisaMaria() {
  const [pergunta, setPergunta] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);

  function editarPergunta(texto: string) {
    setPergunta(texto);
    campo.current?.focus();
  }

  return <>
    <CaminhoGeral titulo="Pesquisar com IA" />
    <section className={styles.painel} aria-labelledby="titulo-maria">
      <header className={styles.cabecalho}>
        <h1 id="titulo-maria">Pesquise com a <span>MarIA</span></h1>
        <p>Pergunte sobre NITs, instituições, territórios e propriedade intelectual na Bahia.</p>
      </header>
      <div className={styles.sugestoes}>
        <h2>Perguntas sugeridas</h2>
        <ul>
          {sugestoes.map(texto => <li key={texto}>
            <button type="button" onClick={() => editarPergunta(texto)}>{texto}</button>
          </li>)}
        </ul>
      </div>
      <div className={styles.editor}>
        <label htmlFor="pergunta-maria">Sua pergunta</label>
        <textarea ref={campo} id="pergunta-maria" value={pergunta} rows={3} maxLength={2000}
          aria-describedby="estado-maria" onChange={event => setPergunta(event.target.value)}
          placeholder="Pergunte sobre os NITs, criadores, patentes, entre outros." />
        <div className={styles.acoes}>
          <button type="button" className={styles.limpar} disabled={!pergunta} onClick={() => editarPergunta("")}>Limpar pergunta</button>
          <button type="button" className="jd-button" disabled>Enviar pergunta</button>
        </div>
        <p id="estado-maria">O envio será habilitado após a integração com a API da MarIA.</p>
      </div>
    </section>
  </>;
}
