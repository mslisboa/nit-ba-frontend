import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./visao-geral.module.css";

type CaminhoProps = {
  titulo: string;
  paginaMae?: { href: string; rotulo: string };
};

export function CaminhoGeral({ titulo, paginaMae }: CaminhoProps) {
  return <nav className={styles.caminho} aria-label="Localização da página">
    <Link href="/">Página inicial</Link>
    <span aria-hidden="true">/</span>
    {paginaMae && <>
      <Link href={paginaMae.href}>{paginaMae.rotulo}</Link>
      <span aria-hidden="true">/</span>
    </>}
    <span aria-current="page">{titulo}</span>
  </nav>;
}

export function FaixaGeral({ titulo, tituloNoCaminho = titulo, complementoTitulo, descricao, paginaMae }: CaminhoProps & {
  tituloNoCaminho?: string;
  complementoTitulo?: string;
  descricao?: string;
}) {
  return <section className={styles.faixa}>
    <CaminhoGeral titulo={tituloNoCaminho} paginaMae={paginaMae} />
    <div className={styles.titulo}>
      <div>
        <h1>{titulo}{complementoTitulo && <> <span className={styles.complementoTitulo}>{complementoTitulo}</span></>}</h1>
        {descricao && <p>{descricao}</p>}
      </div>
    </div>
  </section>;
}

export function MedidaGeral({ id, icone, valor, rotulo, detalhe }: {
  id?: string; icone: ReactNode; valor: string; rotulo: string; detalhe?: string;
}) {
  return <>
    <span className={styles.icone} aria-hidden="true">{icone}</span>
    <span className={styles.medidaTexto}>
      <strong id={id ? `${id}-valor` : undefined}>{valor}</strong>
      <b>{rotulo}</b>
      {detalhe && <span id={id ? `${id}-detalhe` : undefined}>{detalhe}</span>}
    </span>
  </>;
}
