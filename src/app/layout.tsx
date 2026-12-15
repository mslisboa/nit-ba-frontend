import type { Metadata } from "next";
import { connection } from "next/server";
import { Frame } from "@/components/frame";
import { SessaoGestao } from "@/components/sessao-gestao";
import { dataAmostra } from "@/lib/consulta-amostra";
import { usaBancoJdLocal } from "@/lib/modo-jd";
import "./globals.css";
import "./jd.css";
export const metadata: Metadata = { title: "Instituições e inovação · JD", description: "Consulta local das instituições e dados BADEPI analisados", robots: { index: false, follow: false } };
export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const comAmostra = !usaBancoJdLocal();
  return <html lang="pt-BR"><body><SessaoGestao habilitada={!comAmostra}>
    <Frame comAmostra={comAmostra} dataAmostra={dataAmostra}>{children}</Frame>
  </SessaoGestao></body></html>;
}
