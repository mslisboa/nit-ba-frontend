"use client";

import { useEffect, useState } from "react";
import styles from "./processos-pi.module.css";

export function NumeroPedidoPI({ numero }: { numero: string }) {
  const valor = numero.trim();
  const [estado, setEstado] = useState<"copiado" | "erro" | null>(null);
  const copiado = estado === "copiado";

  useEffect(() => {
    if (!copiado) return;
    const timer = window.setTimeout(() => setEstado(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiado]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setEstado("copiado");
    } catch {
      setEstado("erro");
    }
  }

  return <span className={styles.numeroPedido}>
    <span>{valor}</span>
    <button type="button" className={styles.copiarPedido} onClick={copiar}
      aria-label={`Copiar número do pedido ${valor}`} title={copiado ? "Número copiado" : "Copiar número do pedido"}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {copiado ? <path d="m5 12 4 4L19 6" /> : <>
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </>}
      </svg>
    </button>
    <span role="status" className={estado === "erro" ? styles.erroCopia : styles.statusCopia}>
      {copiado ? "Número copiado." : estado === "erro" ? "Não foi possível copiar." : ""}
    </span>
  </span>;
}
