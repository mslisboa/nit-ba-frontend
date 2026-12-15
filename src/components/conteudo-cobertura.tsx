import { Cobertura } from "@/components/cobertura";

export function ConteudoCobertura({ consoleJd = false }: { consoleJd?: boolean }) {
  return <>
    <Cobertura consoleJd={consoleJd} />
    <section className="jd-panel" aria-labelledby="identidade-visual-nit">
      <h2 id="identidade-visual-nit">Identidade visual dos NITs</h2>
      <p>As quatro peças do símbolo representam as modalidades com registros no recorte baiano da BADEPI v12.
        São elas patentes, programas de computador, marcas e desenhos industriais. As peças se organizam em torno
        de um centro comum para representar a integração dos dados das instituições no catálogo.</p>
      <p>O azul, o vermelho e o branco fazem referência à bandeira da Bahia.</p>
    </section>
  </>;
}
