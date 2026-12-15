"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Sessao = { nome: string; login: string; papel: string };

export class ErroGestao extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}

export async function apiGestao<T>(operacao: string, dados?: object): Promise<T> {
  const resposta = await fetch("/api/admin/" + operacao, dados ? {
    method: "POST", headers: { "Content-Type": "application/json", "X-JD-Requested-With": "gestao" },
    body: JSON.stringify(dados),
  } : { cache: "no-store" });
  const corpo = await resposta.json();
  if (!resposta.ok) throw new ErroGestao(resposta.status, typeof corpo.detail === "string" ? corpo.detail : "Confira os campos informados.");
  return corpo as T;
}

type ContextoSessao = {
  sessao: Sessao | null;
  carregando: boolean;
  erroSessao: string;
  setSessao: (sessao: Sessao | null) => void;
};
const Contexto = createContext<ContextoSessao | null>(null);

export function SessaoGestao({ habilitada, children }: { habilitada: boolean; children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [carregando, setCarregando] = useState(habilitada);
  const [erroSessao, setErroSessao] = useState("");

  useEffect(() => {
    if (!habilitada) return;
    let vigente = true;
    apiGestao<Sessao>("sessao").then(valor => { if (vigente) setSessao(valor); })
      .catch(erro => { if (vigente && erro.status !== 401) setErroSessao(erro.message); })
      .finally(() => { if (vigente) setCarregando(false); });
    return () => { vigente = false; };
  }, [habilitada]);

  return <Contexto.Provider value={{ sessao, carregando, erroSessao, setSessao }}>{children}</Contexto.Provider>;
}

export function useSessaoGestao() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("Sessão de gestão indisponível.");
  return contexto;
}
