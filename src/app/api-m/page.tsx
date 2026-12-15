import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { BarraBusca } from "@/components/barra-busca";
import { dataLegivel } from "@/lib/apresentacao";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "API M · Observatório de CT&I da Bahia" };

const catalogos = {
  instituicoes: { titulo: "Instituições", busca: "Nome da instituição", campos: { sigla: "Sigla", tipo: "Tipo", natureza: "Natureza" } },
  nits: { titulo: "NITs", busca: "Nome do NIT", campos: { sigla: "Sigla", situacao: "Situação" } },
  pesquisadores: { titulo: "Criadores", busca: "Nome do criador", campos: { id_lattes: "Lattes", orcid: "ORCID" } },
  "propriedades-intelectuais": { titulo: "Propriedade intelectual", busca: "Título do pedido", campos: {
    tipo_pi: "Tipo", numero_processo: "Número do processo", data_deposito: "Depósito", situacao: "Situação",
  } },
  territorios: { titulo: "Territórios", busca: "Nome do território", campos: { codigo: "Código" } },
} as const;
type Catalogo = keyof typeof catalogos;
type Registro = { id: number } & Record<string, string | number | null | undefined>;
type Resultado = { data: Registro[]; pagination: { total: number; total_pages: number } };

const totais = [
  ["total_instituicoes", "Instituições"], ["total_nits", "NITs"], ["total_pesquisadores", "Criadores"],
  ["total_propriedade_intelectual", "Propriedade intelectual"], ["total_territorios", "Territórios"],
  ["total_municipios", "Municípios"],
] as const;
const numero = new Intl.NumberFormat("pt-BR");

function destino(catalogo: Catalogo, q = "", pagina = 1) {
  const params = new URLSearchParams({ catalogo });
  if (q) params.set("q", q);
  if (pagina > 1) params.set("pagina", String(pagina));
  return `/api-m?${params}`;
}

async function consultar<T>(caminho: Catalogo | "indicadores/resumo", params = new URLSearchParams()): Promise<T | null> {
  try {
    const base = new URL(process.env.M_API_URL ?? "http://127.0.0.1:8000/api/v1");
    if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) return null;
    base.pathname = `${base.pathname.replace(/\/+$/, "")}/${caminho}`;
    base.search = params.toString();
    const resposta = await fetch(base, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
    return resposta.ok ? await resposta.json() : null;
  } catch {
    return null;
  }
}

export default async function PaginaApiM({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const consulta = await searchParams;
  const catalogo = typeof consulta.catalogo === "string" && Object.hasOwn(catalogos, consulta.catalogo)
    ? consulta.catalogo as Catalogo : "instituicoes";
  const q = typeof consulta.q === "string" ? consulta.q.trim().slice(0, 250) : "";
  const numeroPagina = Number(consulta.pagina);
  const pagina = Number.isSafeInteger(numeroPagina) && numeroPagina > 0 ? numeroPagina : 1;
  const params = new URLSearchParams({ page: String(pagina), page_size: "20" });
  if (q) params.set("q", q);
  const [resumo, resultado] = await Promise.all([
    consultar<Record<string, number>>("indicadores/resumo"), consultar<Resultado>(catalogo, params),
  ]);
  const { titulo, busca, campos } = catalogos[catalogo];

  return <div className={styles.pagina}>
    <header><h1>Dados da API M</h1></header>
    {resumo && <div className={`jd-year-grid ${styles.totais}`} aria-label="Indicadores da API M">
      {totais.map(([chave, rotulo]) => <div key={chave}><strong>{Number.isFinite(resumo[chave]) ? numero.format(resumo[chave]) : "—"}</strong><span>{rotulo}</span></div>)}
    </div>}
    <nav className="jd-perfil-atalhos" aria-label="Catálogos da API M">
      {(Object.keys(catalogos) as Catalogo[]).map(chave => <Link key={chave} href={destino(chave)} prefetch={false}
        aria-current={catalogo === chave ? "page" : undefined}>{catalogos[chave].titulo}</Link>)}
    </nav>
    <section className="jd-panel" aria-labelledby="catalogo-m">
      <h2 id="catalogo-m">{titulo}</h2>
      <Form action="/api-m" className={styles.busca} role="search" aria-label={titulo}>
        <input type="hidden" name="catalogo" value={catalogo} />
        <BarraBusca key={`${catalogo}:${q}`} className={styles.barraBusca}
          campo={{ name: "q", "aria-label": `Buscar em ${titulo.toLowerCase()}`, placeholder: busca, defaultValue: q, maxLength: 250 }} />
        {q && <Link href={destino(catalogo)} prefetch={false}>Limpar busca</Link>}
      </Form>
      {!Array.isArray(resultado?.data) || !resultado.pagination ? <p role="status">A API M está indisponível. Confira se o backend do Mateus está rodando e se o endereço está configurado.</p>
        : <>
          <p>{numero.format(resultado.pagination.total)} registros</p>
          {resultado.data.length ? <div className="jd-grid">
            {resultado.data.map(registro => <article className="jd-card" key={registro.id}>
              <h3>{registro.nome || registro.titulo || registro.identificador_badepi || "Título indisponível"}</h3>
              <dl className={styles.campos}>{Object.entries(campos).map(([chave, rotulo]) => {
                const valor = registro[chave];
                if (valor == null || valor === "") return null;
                return <div key={chave}><dt>{rotulo}</dt><dd>{chave === "data_deposito" ? dataLegivel(String(valor)) ?? valor : valor}</dd></div>;
              })}</dl>
            </article>)}
          </div> : <p>Nenhum registro nesta página da API M.</p>}
          {(pagina > 1 || resultado.pagination.total_pages > 1) && <nav className="jd-pagination" aria-label="Paginação da API M">
            {pagina > 1 && <Link href={destino(catalogo, q, pagina - 1)} prefetch={false}>Anterior</Link>}
            <span>Página {pagina}</span>
            {pagina < resultado.pagination.total_pages && <Link href={destino(catalogo, q, pagina + 1)} prefetch={false}>Próxima</Link>}
          </nav>}
        </>}
    </section>
  </div>;
}
