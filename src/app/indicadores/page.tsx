import type { Metadata } from "next";
import { IndicadoresJD } from "@/components/indicadores-jd";
import { FaixaGeral } from "@/components/visao-geral";

export const metadata: Metadata = { title: "Dados Gráficos · JD Local" };

export default function Page() {
  return <>
    <FaixaGeral titulo="Dados Gráficos" />
    <IndicadoresJD />
  </>;
}
