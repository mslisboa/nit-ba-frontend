import type { Metadata } from "next";
import { CatalogoCriadores } from "@/components/catalogo-criadores";
import { FaixaGeral } from "@/components/visao-geral";
import { PerfilCriador } from "@/components/perfil-criador";

export const metadata: Metadata = { title: "Criadores · JD Local" };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; instituicao?: string | string[]; perfil?: string | string[] }>;
}) {
  const { q, instituicao, perfil } = await searchParams;
  const busca = typeof q === "string" ? q.trim().slice(0, 160) : "";
  const referencia = typeof instituicao === "string" && /^[a-f0-9]{64}$/.test(instituicao) ? instituicao : "";
  return <>
    <FaixaGeral titulo="Criadores" complementoTitulo="nos NITs" />
    {typeof perfil === "string" && perfil.trim() ?
      <PerfilCriador key={JSON.stringify([perfil, referencia])} id={perfil} instituicao={referencia} /> :
      <CatalogoCriadores key={JSON.stringify([busca, referencia])} buscaInicial={busca} instituicaoInicial={referencia} />}
  </>;
}
