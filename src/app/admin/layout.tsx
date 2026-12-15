"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { apiGestao, useSessaoGestao } from "@/components/sessao-gestao";
import styles from "./layout.module.css";

const links = [
  { href: "/admin/atualizacoes", titulo: "Atualizações dos dados" },
  { href: "/admin/cobertura", titulo: "Fontes e cobertura" },
];

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { sessao, carregando, erroSessao, setSessao } = useSessaoGestao();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    setOcupado(true);
    setErro("");
    try {
      const usuario = await apiGestao<NonNullable<typeof sessao>>("login", {
        login: dados.get("login"), senha: dados.get("senha") || null,
      });
      setSessao(usuario);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function sair() {
    setOcupado(true);
    setErro("");
    try {
      await apiGestao("sair", {});
      setSessao(null);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  if (carregando) return <p className={styles.aviso} role="status">Verificando sessão…</p>;

  if (!sessao) return <div className={"admin-page " + styles.login}>
    <h1>Entrar</h1>
    <form className="admin-section" onSubmit={entrar}>
      <h2>Acesso ao Console NITs</h2>
      {(erro || erroSessao) && <p role="alert" className="admin-notice">{erro || erroSessao}</p>}
      <label>Usuário<input name="login" autoComplete="username" required maxLength={80} /></label>
      <label>Senha<input name="senha" type="password" autoComplete="current-password" maxLength={256} /></label>
      <button type="submit" disabled={ocupado}>Entrar</button>
    </form>
  </div>;

  return <div className={styles.console}>
    <aside className={styles.lateral} aria-label="Console NITs">
      <div className={styles.titulo}>Console NITs</div>
      <nav aria-label="Menu do console">
        {links.map(({ href, titulo }) => <Link prefetch={false} key={href} href={href}
          aria-current={path === href ? "page" : undefined}>{titulo}</Link>)}
      </nav>
      <button type="button" disabled={ocupado} onClick={sair}>Sair</button>
      {erro && <p role="alert">{erro}</p>}
    </aside>
    <div className={styles.conteudo}>{children}</div>
  </div>;
}
