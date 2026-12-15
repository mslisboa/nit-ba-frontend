import Link from "next/link";
import { modalidadesGraficosPI } from "@/lib/apresentacao";
import type { ModPI } from "@/lib/pi-types";
import { IconeModalidade } from "./icone-modalidade";
import styles from "./faixa-indicadores-pi.module.css";

export function FaixaIndicadoresPI({ indicador, modalidadeVisivel }: {
  indicador: (modalidade: ModPI) => { valor: string; href: string; descricao?: string };
  modalidadeVisivel?: ModPI | null;
}) {
  return <nav className={styles.cartoes} aria-label="Indicadores de propriedade intelectual">
    {modalidadesGraficosPI.map(([codigo, rotulo, icone]) => {
      const { valor, href, descricao } = indicador(codigo);
      const Atalho = href.startsWith("#") ? "a" : Link;
      return <Atalho key={codigo} className={styles.cartao} href={href} title={descricao}
        aria-current={codigo === modalidadeVisivel ? "location" : undefined}>
        <span className={styles.icone} aria-hidden="true"><IconeModalidade modalidade={codigo} alternativa={icone} /></span>
        <span><strong>{valor}</strong><b>{rotulo}</b></span>
      </Atalho>;
    })}
  </nav>;
}
