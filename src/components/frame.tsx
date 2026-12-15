"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState, type ReactNode } from "react";
import { navegacaoMvp, rotaAtiva } from "@/features/mvp/navigation";
import { Acessibilidade, VoltarAoTopo } from "./controles-leitura";
import { IconePanorama } from "./icone-panorama";
import { useSessaoGestao } from "./sessao-gestao";
import styles from "./frame.module.css";

const icones = {
  inicio: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />,
  guia: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3h.01" /></>,
  ia: <path d="M11 3c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8Zm8 0v4m-2-2h4M5 17v4m-2-2h4" />,
  fontes: <path d="M4 3v18h17M8 16v-5m5 5V7m5 9v-8" />,
};

function Icone({ nome }: { nome: keyof typeof icones | "nit" | "pessoas" | "pi" }) {
  if (nome === "nit") return <IconePanorama categoria="nit-n" />;
  if (nome === "pessoas") return <IconePanorama categoria="criadores" />;
  if (nome === "pi") return <IconePanorama categoria="ativos-pi" />;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" focusable="false">{icones[nome]}</svg>;
}

export function Frame({ children, comAmostra, dataAmostra }: { children: ReactNode; comAmostra: boolean; dataAmostra: string }) {
  const path = usePathname();
  const { sessao, carregando } = useSessaoGestao();
  const apiM = path === "/api-m";
  const inicio = apiM ? "/api-m" : "/";
  const [recolhida, setRecolhida] = useState(false);
  const [menuDaPagina, setMenuDaPagina] = useState<string | null>(null);
  const [versaoDaPagina, setVersaoDaPagina] = useState(0);
  const aberto = menuDaPagina === path;

  function abrirSecao(href: string, evento: { preventDefault: () => void }) {
    setMenuDaPagina(null);
    if (href !== path) return;

    const { search, hash } = window.location;
    if (!search && !hash) evento.preventDefault();
    setVersaoDaPagina(versao => versao + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  return <>
    <a className={styles.pular} href="#conteudo">Ir para o conteúdo</a>
    <header className={styles.cabecalho}>
      <Link id="inicio-jd" className={styles.marcas} href={inicio} aria-label="Observatório de CT&I da Bahia · Início">
        <Image className={styles.governo} src="/logos/governo-bahia.jpeg" alt="Governo da Bahia · Secretaria de Ciência, Tecnologia e Inovação" width={142} height={50} unoptimized />
        <span className={styles.divisor} aria-hidden="true" />
        <Image className={styles.observatorio} src="/logos/observatorio.png" alt="Observatório" width={126} height={38} unoptimized />
        <Image className={styles.cti} src="/logos/observatorio-cti.png" alt="Observatório de CT&I da Bahia" width={150} height={40} unoptimized />
      </Link>
      {!apiM && sessao && <div className={styles.usuario}>
        <span>{sessao.papel === "administrador" ? "Administrador" : "Gestão JD"}</span>
        <strong title={sessao.nome}>{sessao.nome}</strong>
      </div>}
      <div className={styles.acoes}>
        {!apiM && !comAmostra && !carregando && <Link className={styles.recorte} href="/admin/atualizacoes" prefetch={false}>
          <strong>{sessao ? "Console NITs" : "Entrar"}</strong>
        </Link>}
        {apiM ? <span className={styles.recorte}><strong>Base do Mateus</strong></span>
          : comAmostra ? <Link className={styles.recorte} href="/cobertura">
            <strong>Recorte público do JD</strong><small>{dataAmostra.split("-").reverse().join("/")}</small>
          </Link> : <span className={styles.recorte}><strong>Banco local completo</strong><small>BADEPI v12 · INPI</small></span>}
      </div>
    </header>

    <div className={styles.layout} data-recolhida={recolhida}>
      <aside className={styles.lateral}>
        <div className={styles.lateralTopo}>
          <Link href={inicio} className={styles.marcaNit} aria-label="Página inicial de NITs" title="Página inicial de NITs"
            onNavigate={evento => abrirSecao(inicio, evento)}>
            <Image src="/logos/nit-bahia-simbolo.png" alt="" width={38} height={38} />
            <strong>NITs</strong>
          </Link>
          <button type="button" className={styles.recolher} aria-expanded={!recolhida} aria-controls="navegacao-jd"
            aria-label={recolhida ? "Expandir barra lateral" : "Recolher barra lateral"}
            title={recolhida ? "Expandir barra lateral" : "Recolher barra lateral"}
            onClick={() => setRecolhida(!recolhida)}>
            <span aria-hidden="true">{recolhida ? "›" : "‹"}</span>
          </button>
          <button type="button" className={styles.menuMobile} aria-expanded={aberto} aria-controls="navegacao-jd"
            onClick={() => setMenuDaPagina(aberto ? null : path)}>Menu</button>
        </div>
        <nav id="navegacao-jd" className={styles.navegacao} aria-label="Navegação principal" data-aberto={aberto}>
          {apiM ? <div className={styles.grupo}>
            <Link href="/api-m" aria-current="page" onNavigate={evento => abrirSecao("/api-m", evento)}>
              <span className={styles.navIcone}><Icone nome="inicio" /></span>
              <span className={styles.navTexto}>Consulta API M</span>
            </Link>
          </div> : navegacaoMvp.map(grupo => <div key={grupo.titulo} className={styles.grupo}>
            <p>{grupo.titulo}</p>
            {grupo.links.filter(({ href }) => comAmostra || href !== "/cobertura").map(({ href, label, icone }) => <Link key={href} href={href} title={recolhida ? label : undefined}
              aria-label={label} aria-current={rotaAtiva(path, href) ? "page" : undefined}
              onNavigate={evento => abrirSecao(href, evento)}>
              <span className={styles.navIcone}><Icone nome={icone} /></span>
              <span className={styles.navTexto}>{label}</span>
            </Link>)}
          </div>)}
        </nav>
        <Acessibilidade />
        <nav className={styles.fontes} aria-label="Fonte dos dados">
          <Link href="/api-m" prefetch={false} aria-current={apiM ? "true" : undefined}
            onNavigate={evento => abrirSecao("/api-m", evento)}>API M</Link>
          <Link href="/" aria-current={!apiM ? "true" : undefined}
            onNavigate={evento => abrirSecao("/", evento)}>API JD</Link>
        </nav>
      </aside>
      <div className={`workspace ${styles.conteudo}`}>
        <main id="conteudo" tabIndex={-1}><Fragment key={versaoDaPagina}>{children}</Fragment></main>
        <footer className={`module-footer ${styles.rodape}`}>
          <div><strong>Observatório de CT&I da Bahia</strong><small>{apiM ? "Dados da API do Mateus" : "Consulta local · fontes e dados do JD"}</small></div>
          {!apiM && comAmostra && <Link href="/cobertura">Fontes e cobertura</Link>}
        </footer>
      </div>
    </div>
    <VoltarAoTopo />
  </>;
}
