import Image from "next/image";
import styles from "./icone-modalidade.module.css";

export type CategoriaPanorama = "nit-n" | "instituicoes" | "territorios" | "criadores" | "ativos-pi" | "dados-graficos";

const contornos: Partial<Record<CategoriaPanorama, string>> = {
  instituicoes: "M3 9h18L12 4 3 9Zm1 11h16M6 17v-5m4 5v-5m4 5v-5m4 5v-5",
  criadores: "M2.75 9 12 4.5 21.25 9 12 13.5 2.75 9ZM6.5 11v5c3 2.5 8 2.5 11 0v-5M21.25 9v6",
  "ativos-pi": "M9 16c0-2.25-3-3-3-6a6 6 0 0 1 12 0c0 3-3 3.75-3 6H9Zm0 3h6m-4 3h2M12 15v-3m0 0-1.5-1.5M12 12l1.5-1.5M3 10H1.75m20.5 0H21M4.5 3.5 5.6 4.6m12.8 0 1.1-1.1",
  "dados-graficos": "M4 3v18h17M8 16v-5m5 5V7m5 9v-8",
};

export function IconePanorama({ categoria, inline = false }: { categoria: CategoriaPanorama; inline?: boolean }) {
  const classe = inline ? `${styles.icone} ${styles.inline}` : styles.icone;
  const contorno = contornos[categoria];
  if (contorno) {
    return <svg className={`${classe} ${styles.contorno}`} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={contorno} />
    </svg>;
  }
  const arquivo = categoria === "nit-n" ? "nits-traco-azul.svg" : `${categoria}.webp`;
  return <Image className={classe} src={`/logos/panorama/${arquivo}`} alt="" width={18} height={18} unoptimized />;
}
