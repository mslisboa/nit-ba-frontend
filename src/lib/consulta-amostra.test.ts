import { describe, expect, it } from "vitest";
import { consultarAmostra } from "./consulta-amostra";
import { situacaoPatente } from "./apresentacao";

const consulta = (path: string[], params = "") => consultarAmostra(path, new URLSearchParams(params));

describe("amostra pública do JD", () => {
  it("filtra a lista e o resumo pelo status exibido nos cartões", async () => {
    const agrupadas = await consulta(["patentes", "resumo"], "ano_de=2010&por_status=true").json();
    let total = 0;
    for (const estado of Object.keys(situacaoPatente)) {
      const params = new URLSearchParams({ status: estado, ano_de: "2010" }).toString();
      const lista = await consulta(["patentes"], params).json();
      const resumo = await consulta(["patentes", "resumo"], params).json();
      expect(lista.total).toBe(resumo.total);
      expect(agrupadas.series_por_status[estado] ?? []).toEqual(resumo.series);
      for (const item of lista.items) expect(item.etapa_inpi.estado).toBe(estado);
      total += lista.total;
    }
    expect(total).toBe(agrupadas.total);
    expect(total).toBe((await consulta(["patentes"], "ano_de=2010").json()).total);
  });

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
        for (const item of lote.items) {
          ids.add(item.processo_id);
          if (rota[0] === "patentes" || rota[1] === "PRG" || rota[1] === "DI") {
            expect(item.autores_documentados.length).toBeGreaterThan(0);
          }
        }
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
    const opcoes = await consulta(["patentes", "opcoes"], `instituicao=${ifba.id}`).json();
    const anosPatentes = series
      .filter((s: { modalidade: string; ano_entrada: string | null }) => s.modalidade === "PTN" && s.ano_entrada !== null)
      .map((s: { ano_entrada: string }) => Number(s.ano_entrada)).sort((a: number, b: number) => a - b);
    expect(opcoes.anos_entrada).toEqual(anosPatentes);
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

  it("busca parcerias por operadores ou seletores e mantém o escopo do perfil", async () => {
    const { instituicoes } = await consulta(["patentes", "opcoes"]).json();
    const uesb = instituicoes.find((i: { sigla: string }) => i.sigla === "UESB").id;
    const ifbaiano = instituicoes.find((i: { sigla: string }) => i.sigla === "IF BAIANO").id;
    const parceria = await consulta(["patentes"], 'q=UESB+AND+%22IF+Baiano%22').json();
    expect(parceria.items).toEqual(expect.arrayContaining([expect.objectContaining({ numero_original: "102025004413" })]));
    const ids = `instituicoes=${uesb}&instituicoes=${ifbaiano}`;
    expect((await consulta(["patentes"], `${ids}&combinar_instituicoes=TODAS`).json()).total).toBe(parceria.total);
    const ou = await consulta(["patentes"], 'q=UESB+OR+%22IF+Baiano%22').json();
    expect(await consulta(["patentes"], 'q=UESB+e+%22IF+Baiano%22').json()).toEqual(parceria);
    expect(await consulta(["patentes"], 'q=UESB+ou+%22IF+Baiano%22').json()).toEqual(ou);
    expect((await consulta(["patentes"], ids).json()).total).toBe(ou.total);
    expect((await consulta(["patentes"], `instituicao=${uesb}&instituicoes=${ifbaiano}`).json()).total).toBe(parceria.total);
  });

  it("busca frases e classificações e filtra os criadores com nomes públicos", async () => {
    const { items: [pedido] } = await consulta(["patentes"], "q=102019013903").json();
    const frase = new URLSearchParams({ q: '"dispositivo coletor" AND "C12M 1/22"' });
    const encontrado = await consulta(["patentes"], frase.toString()).json();
    expect(encontrado.items).toEqual(expect.arrayContaining([expect.objectContaining({ processo_id: pedido.processo_id })]));
    expect((await consulta(["patentes"], 'q=%22coletor+dispositivo%22').json()).total).toBe(0);
    const detalhe = await consulta(["patentes", pedido.processo_id]).json();
    expect(detalhe.processo.autores_documentados).toEqual(pedido.autores_documentados);
    expect(pedido.autores_documentados.length).toBeGreaterThanOrEqual(2);
    const [primeiro, segundo] = pedido.autores_documentados;
    const coautoria = new URLSearchParams([["criadores", primeiro], ["criadores", segundo], ["combinar_criadores", "TODAS"]]);
    const todos = await consulta(["patentes"], coautoria.toString()).json();
    expect(todos.items).toEqual(expect.arrayContaining([expect.objectContaining({ processo_id: pedido.processo_id })]));
    coautoria.append("criadores", "Nome sem correspondência");
    expect((await consulta(["patentes"], coautoria.toString()).json()).total).toBe(0);
    coautoria.set("combinar_criadores", "QUALQUER");
    expect((await consulta(["patentes"], coautoria.toString()).json()).total).toBeGreaterThanOrEqual(todos.total);
    const porNome = new URLSearchParams({ q: `"${primeiro}"` });
    expect((await consulta(["patentes"], porNome.toString()).json()).total).toBeGreaterThanOrEqual(1);
  });
});
