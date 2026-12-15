import Image from "next/image";
import Link from "next/link";
import type { CampusEncontrado, Instituicao } from "@/lib/types";
import { identidadeEstrutura, modalidades, nomeInstituicao, numero, papelLocalizacao } from "@/lib/apresentacao";
import { IconePanorama } from "./icone-panorama";
import styles from "./cartao-instituicao.module.css";

const logos: Record<string, string> = {
  IFBA: "ifba.png",
  "IFBA-SAJ": "ifba.png",
  "IF BAIANO": "if-baiano.png",
  "IFBAIANO-LAPA": "if-baiano-lapa.png",
  UEFS: "uefs.png",
  UESB: "uesb.png",
  UESC: "uesc.png",
  UFBA: "ufba.png",
  UFOB: "ufob.png",
  UFRB: "ufrb.png",
  UFSB: "ufsb.png",
  UNEB: "uneb.png",
  UNIVASF: "univasf.png",
};

const logosNit: Record<string, string> = {
  UEFS: "inova-uefs.png",
  UESC: "nit-uesc.png",
  UFSB: "nit-ufsb.png",
  UNEB: "nit-uneb.png",
  UNIVASF: "nit-univasf.png",
};

export function IdentificacaoNit({ item }: { item: Instituicao }) {
  const logo = logosNit[item.sigla];
  const { titulo, descricao } = identidadeEstrutura(item);
  return <>
    {logo ? <Image src={`/logos/instituicoes/${logo}`} alt="" width={60} height={36} unoptimized />
      : <span className={styles.logoNitIndisponivel}>Logo indisponível</span>}
    <span className={styles.nomeNit}>
      <strong>{titulo}</strong>
      {descricao && <span>{descricao}</span>}
    </span>
  </>;
}

export function LogoInstitucional({ sigla }: { sigla: string }) {
  const logo = logos[sigla];
  return <div className={styles.logo}>
    {logo ? <Image src={`/logos/instituicoes/${logo}`} alt="" width={156} height={70} unoptimized /> : <strong>{sigla}</strong>}
  </div>;
}

export function CartaoInstituicao({ item, territorio, campi, compacto, totalCriadores, erroCriadores }: {
  item: Instituicao; territorio?: string; campi?: CampusEncontrado[]; compacto?: boolean;
  totalCriadores?: number; erroCriadores?: boolean;
}) {
  const nome = nomeInstituicao(item);
  const medidasPI = modalidades.map(([modalidade]) =>
    item.totais.find(t => t.modalidade === modalidade && t.escopo === "RECORTE_BA")
  );
  const temContagem = medidasPI.some(medida => medida?.processos != null);
  const pedidos = medidasPI.reduce((total, medida) => total + (medida?.processos ?? 0), 0);

  return <Link className={compacto ? `${styles.cartao} ${styles.compacto}` : styles.cartao} href={`/instituicoes/${item.id}`} aria-label={`Ver perfil de ${nome}`}>
    <div className={styles.topo}>
      <LogoInstitucional sigla={item.sigla} />
    </div>
    <div className={styles.corpo}>
      <span className={styles.sigla}>{item.tipo === "UNIDADE" ? "Campus" : "Instituição"} · {item.sigla}</span>
      <h3>{nome}</h3>
      <div className={styles.estrutura}>
        <IdentificacaoNit item={item} />
      </div>
      <div className={styles.localizacao}>
        <span>{item.municipio} · {item.uf}</span>
        <span>{papelLocalizacao(item.papel_localizacao)}</span>
        {territorio && <span>{territorio}</span>}
      </div>
      {campi?.length ? <ul className={styles.campiEncontrados} aria-label="Campi encontrados na busca">
        {campi.map(campus => <li key={campus.sigla}><strong>Campus encontrado</strong> · {campus.nome} ({campus.municipio})</li>)}
      </ul> : null}
      <dl className={`${styles.medidas} ${styles.resumo}`} aria-label="Indicadores da referência">
        <div>
          <dt><IconePanorama categoria="criadores" inline />Criadores</dt>
          {totalCriadores ? <dd>{numero(totalCriadores)}<small>Em pedidos vinculados à instituição</small></dd> :
            <dd className={styles.pendente}>{totalCriadores === 0 ? "Sem autoria no recorte" :
              erroCriadores ? "Contagem indisponível" : "Consultando…"}</dd>}
        </div>
        <div><dt>Tecnologias</dt><dd className={styles.pendente}>A integrar</dd></div>
        <div>
          <dt><IconePanorama categoria="ativos-pi" inline />Ativos de PI</dt>
          <dd>{temContagem ? numero(pedidos) : "—"}<small>{temContagem ? "Pedidos no recorte baiano" : "Sem contagem disponível"}</small></dd>
        </div>
      </dl>
    </div>
  </Link>;
}
