import { describe, expect, it } from "vitest";
import { nomesPublicosInpi } from "./autoria-inpi";
import { pedidosCriadoresAmostra } from "./criadores-amostra";
import { consultarCriadores, contarCriadoresPorInstituicao, normalizarNomeCriador } from "./criadores";

const pedidos = pedidosCriadoresAmostra();
const autorias = pedidos.flatMap(pedido => nomesPublicosInpi(pedido.processo_id).map(nome => ({
  chave: `inpi:${normalizarNomeCriador(nome)}`, nome, pedido,
})));

describe("catálogo de criadores com o recorte do INPI", () => {
  it("mantém o total de cada cartão igual ao catálogo da instituição", () => {
    const contagens = contarCriadoresPorInstituicao(autorias);
    const geral = consultarCriadores(autorias, new URLSearchParams());
    expect(Object.keys(contagens)).toHaveLength(geral.totais.instituicoes);
    for (const { id, sigla } of geral.instituicoes) {
      const perfil = consultarCriadores(autorias, new URLSearchParams({ instituicao: id }));
      expect(contagens[id], sigla).toBe(perfil.totais.nomes);
      if (sigla === "IFBA") expect(contagens[id]).toBe(483);
    }
    expect(Object.values(contagens).reduce((soma, total) => soma + total, 0)).toBeGreaterThan(geral.totais.nomes);
  });

  it("conta cada pedido uma vez, inclusive quando há coautoria", () => {
    const dados = consultarCriadores(autorias, new URLSearchParams());
    expect(dados.totais.modalidades).toEqual({ PTN: 665, PRG: 482, DI: 52 });
    expect(dados.totais.pedidos).toBe(1199);
    expect(dados.totais.nomes).toBe(new Set(autorias.map(autoria => autoria.chave)).size);
    expect(dados.items).toHaveLength(18);
  });

  it("combina nome sem acento, instituição e modalidade", () => {
    const pedido = pedidos.find(item => item.numero === "102024000768")!;
    const ufba = pedido.instituicoes.find(inst => inst.sigla === "UFBA")!;
    const filtros = new URLSearchParams({ q: "maria eugenia mamede", modalidade: "PTN", instituicao: ufba.id });
    const dados = consultarCriadores(autorias, filtros);
    expect(dados.items.flatMap(criador => criador.pedidos)).toEqual(expect.arrayContaining([pedido]));
    expect(dados.items.flatMap(criador => criador.pedidos).every(item =>
      item.modalidade === "PTN" && item.instituicoes.some(inst => inst.id === ufba.id))).toBe(true);
    expect(consultarCriadores(autorias, new URLSearchParams({ q: "termo sem correspondência" })).totais.pedidos).toBe(0);
  });
});
