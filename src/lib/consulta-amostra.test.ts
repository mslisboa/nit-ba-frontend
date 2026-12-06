import { describe, expect, it } from "vitest";
import { consultarAmostra } from "./consulta-amostra";

const consulta = (path: string[], params = "") => consultarAmostra(path, new URLSearchParams(params));

describe("amostra pública do JD", () => {
  it("entrega todo o recorte publicado, com os mesmos totais na lista e no resumo", async () => {
    const catalogos = [
      { rota: ["patentes"], total: 665 }, { rota: ["pi-catalogos", "PRG"], total: 482 },
      { rota: ["pi-catalogos", "MRC"], total: 137 }, { rota: ["pi-catalogos", "DI"], total: 52 },
      { rota: ["pi-catalogos", "IG"], total: 0 }, { rota: ["pi-catalogos", "TCI"], total: 0 },
    ];
    for (const { rota, total } of catalogos) {
      const lista = await consulta(rota, "por_pagina=100").json();
      const resumo = await consulta([...rota, "resumo"], "por_instituicao=true").json();
      expect(lista.total).toBe(total);
      expect(resumo.total).toBe(total);
      const ids = new Set<string>();
      for (let pagina = 1; pagina <= Math.ceil(total / 100); pagina++) {
        const lote = pagina === 1 ? lista : await consulta(rota, `por_pagina=100&pagina=${pagina}`).json();
        for (const item of lote.items) ids.add(item.processo_id);
      }
      expect(ids.size).toBe(total);
    }
    expect((await consulta(["cobertura"]).json()).processos).toBe(1336);
  });

  it("abre os perfis das 11 instituições e dos dois campi", async () => {
    const instituicoes = await consulta(["instituicoes"], "todos=true").json();
    const campi = await consulta(["instituicoes"], "tipo=UNIDADE&todos=true").json();
    expect(instituicoes.total).toBe(11);
    expect(campi.total).toBe(2);
    for (const item of [...instituicoes.items, ...campi.items]) {
      expect((await consulta(["instituicoes", item.id]).json()).instituicao.sigla).toBe(item.sigla);
    }
  });

  it("mantém a seleção do indicador anual no perfil, na lista, no detalhe e no CSV", async () => {
    const { items } = await consulta(["instituicoes"], "q=IFBA").json();
    const ifba = items.find((i: { sigla: string }) => i.sigla === "IFBA");
    const { series } = await consulta(["instituicoes", ifba.id]).json();
    const ano = series.find((s: { modalidade: string }) => s.modalidade === "PTN");
    const filtros = `instituicao=${ifba.id}&ano_de=${ano.ano_entrada}&ano_ate=${ano.ano_entrada}`;
    const lista = await consulta(["patentes"], filtros).json();
    expect(lista.total).toBe(ano.processos);
    expect((await consulta(["patentes", "resumo"], filtros).json()).total).toBe(lista.total);
    const csv = await consulta(["patentes", "exportar"], filtros).text();
    for (const pedido of lista.items) {
      expect(csv).toContain(pedido.numero_original);
      expect((await consulta(["patentes", pedido.processo_id], filtros).json()).processo.numero_original).toBe(pedido.numero_original);
    }
  });

  it("mostra o município do campus no perfil da instituição e preserva os pedidos da unidade", async () => {
    const { items } = await consulta(["instituicoes"], "q=IFBA").json();
    const ifba = items.find((i: { sigla: string }) => i.sigla === "IFBA");
    const perfil = await consulta(["instituicoes", ifba.id]).json();
    expect(perfil.presencas).toEqual([
      expect.objectContaining({ municipio: "Salvador", uf: "BA" }),
      expect.objectContaining({ municipio: "Santo Antônio de Jesus", tipo_localizacao: "CAMPUS", unidade: expect.any(Object) }),
    ]);
    const campusId = perfil.presencas[1].unidade.id;
    const campus = await consulta(["instituicoes", campusId]).json();
    const pedidos = await consulta(["patentes"], `instituicao=${campusId}`).json();
    expect(campus.instituicao.sigla).toBe("IFBA-SAJ");
    expect(campus.presencas).toHaveLength(1);
    expect(campus.series.filter((s: { modalidade: string }) => s.modalidade === "PTN")
      .reduce((total: number, s: { processos: number }) => total + s.processos, 0)).toBe(pedidos.total);
  });

  it("compara instituições sem duplicar pedidos compartilhados no total", async () => {
    const resumo = await consulta(["patentes", "resumo"], "por_instituicao=true").json();
    const grupos = resumo.pedidos_por_vinculo as { total: number; instituicoes: string[] }[];
    const compartilhado = grupos.find(g => g.instituicoes.length > 1)!;
    const [primeira, segunda] = compartilhado.instituicoes;
    expect(grupos.reduce((total, grupo) => total + grupo.total, 0)).toBe(resumo.total);
    expect(resumo.series_institucionais[primeira].pedidos.length).toBeGreaterThan(0);
    const filtrado = await consulta(["patentes", "resumo"], `por_instituicao=true&ocultar_instituicao=${primeira}`).json();
    expect(filtrado.series_institucionais[primeira].pedidos).toEqual([]);
    expect(filtrado.total).toBe(grupos.filter(g => g.instituicoes.some(id => id !== primeira)).reduce((total, g) => total + g.total, 0));
    const intersecao = await consulta(["patentes"], `instituicao=${primeira}&instituicao_adicional=${segunda}&combinar_instituicoes=TODAS`).json();
    expect(intersecao.total).toBe(grupos.filter(g => g.instituicoes.includes(primeira) && g.instituicoes.includes(segunda)).reduce((total, g) => total + g.total, 0));
  });
});
