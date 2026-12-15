import { notFound } from "next/navigation";
import { ListaPedidosEmComum } from "@/components/pedidos-em-comum";
import { FaixaGeral } from "@/components/visao-geral";
import { modalidadesGraficosPI } from "@/lib/apresentacao";

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, { com, modalidade, ano_de, ano_ate }] = await Promise.all([params, searchParams]);
  const referencia = /^[a-f0-9]{64}$/;
  const parceiras = Array.isArray(com) ? com : com ? [com] : [];
  if (!referencia.test(id) || !parceiras.length || parceiras.some(ref => !referencia.test(ref) || ref === id) ||
    new Set(parceiras).size !== parceiras.length) notFound();
  const filtroModalidade = modalidadesGraficosPI.find(([codigo]) => codigo === modalidade)?.[0];
  const anoValido = (valor: string | string[] | undefined) =>
    typeof valor === "string" && /^[1-9]\d{3}$/.test(valor) ? valor : "";
  const de = anoValido(ano_de);
  const ate = anoValido(ano_ate);
  if (de && ate && de > ate) notFound();

  return <>
    <FaixaGeral titulo="Pedidos em comum" />
    <ListaPedidosEmComum instituicao={id} parceiras={parceiras} modalidade={filtroModalidade} de={de} ate={ate} />
  </>;
}
