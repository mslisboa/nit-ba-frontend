// Links de referência do catálogo. Origem: BADEPI-JD/outputs/conferencia_humana_20261121/dados_conferencia.json.
// Os links publicados no console prevalecem. A página do DINOV documenta seu papel de NIT.
type FonteInstitucional = { rotulo: string; url: string };
export type PoliticaInovacao = FonteInstitucional & { resumo: string; referencias?: FonteInstitucional[] };

export const linksInstitucionais: Record<string, {
  instituicao: string;
  inovacao?: string;
  inicioInovacao?: string;
  resumoNit?: string;
  politicaInovacao?: PoliticaInovacao;
  nitDocumentado?: boolean;
}> = {
  "UFBA": {
    "instituicao": "https://ufba.br/",
    "inovacao": "https://nit.ufba.br/apresentacao",
    "inicioInovacao": "https://nit.ufba.br/",
    "resumoNit": "O Núcleo de Inovação Tecnológica (NIT-UFBA) atua no âmbito da Pró-Reitoria de Pesquisa, Criação e Inovação (PROPCI). Apoia a gestão da política de inovação, orienta pedidos de patente e registros de programas de computador, contribui para a transferência de tecnologia ao setor produtivo e apoia projetos inovadores e startups."
  },
  "IFBA": {
    "instituicao": "https://portal.ifba.edu.br/",
    "inovacao": "https://portal.ifba.edu.br/prpgi/menu-departamentos/departamento-de-inovacao-2/sobre-o-dinov",
    "nitDocumentado": true,
    "resumoNit": "Criado em 2005, o Núcleo de Inovação Tecnológica do IFBA atua como Departamento de Inovação (DINOV), vinculado à Pró-Reitoria de Pesquisa, Pós-Graduação e Inovação (PRPGI). O Departamento gere a política de inovação do Instituto. Suas coordenações aproximam o IFBA da sociedade por meio de projetos de pesquisa e orientam pesquisadores na proteção de criações, da busca de anterioridade ao acompanhamento dos pedidos, e na transferência de tecnologia.",
    "politicaInovacao": {
      resumo: "A política organiza a gestão da inovação no IFBA e define regras para a proteção das criações, o licenciamento e a transferência de tecnologia. Também incentiva o empreendedorismo, a incubação de empresas, a extensão tecnológica e as parcerias com inventores, empresas e outras instituições.",
      rotulo: "Fonte oficial",
      url: "https://portal.ifba.edu.br/prpgi/menu-departamentos/departamento-de-inovacao-1/Politica_Inovacao_IFBA_2021.pdf",
      referencias: [
        { rotulo: "Fonte informativa", url: "https://integra.ifba.edu.br/institucional/fluxos/politica-de-inovacao-do-instituto-federal-da-bahia--ifba" },
      ]
    }
  },
  "UNEB": {
    "instituicao": "https://portal.uneb.br/",
    "inovacao": "https://inovacao.uneb.br/",
    "resumoNit": "Por meio de projetos e programas, a Agência UNEB de Inovação incentiva o empreendedorismo e difunde a cultura da inovação na universidade. A Agência também apoia a proteção da propriedade intelectual e a transferência de tecnologia.",
    "politicaInovacao": {
      resumo: "A política orienta como a UNEB protege suas criações, transfere tecnologias e apoia o empreendedorismo. A Agência UNEB de Inovação, que atua como NIT, executa essa política e promove parcerias com o setor produtivo e a sociedade.",
      rotulo: "Resolução do CONSU nº 1.672/2024 (PDF)",
      url: "https://conselhos.uneb.br/wp-content/uploads/2024/10/1672-consu-Res.-Politica-de-Inovacao-UNEB.pdf",
      referencias: [
        { rotulo: "Legislações e documentos da Agência UNEB de Inovação", url: "https://inovacao.uneb.br/legislacoes-e-documentos/" },
        { rotulo: "Resolução do CONSU nº 1.014/2013 (histórico, PDF)", url: "https://inovacao.uneb.br/wp-content/uploads/2022/05/1014-Res.-consu-Politica-de-Inovacao.pdf" },
      ]
    }
  },
  "UFRB": {
    "instituicao": "https://ufrb.edu.br/portal/",
    "inovacao": "https://www.ufrb.edu.br/ppgci/coordenacao-de-criacao-e-inovacao-cinova",
    "resumoNit": "Vinculada à Pró-Reitoria de Pesquisa, Pós-Graduação, Criação e Inovação (PPGCI), a CINOVA atua como NIT da UFRB, conforme o art. 16 da Lei de Inovação. A coordenação apoia a gestão da política de inovação, a proteção da propriedade intelectual e a transferência de tecnologia. Também promove capacitação, empreendedorismo e extensão tecnológica e articula parcerias com inventores, empresas e outras entidades.",
    "politicaInovacao": {
      resumo: "A Resolução CONSUNI nº 021/2024 regulamenta a proteção das criações e invenções da UFRB e disciplina seu licenciamento e a transferência de tecnologia. A Resolução CONSUNI nº 009/2019 criou a SEIVA, incubadora da universidade que apoia empreendimentos de base tecnológica.",
      rotulo: "Lista de resoluções da UFRB",
      url: "https://ufrb.edu.br/soc/lista-de-resolucoes",
      referencias: [
        { rotulo: "Resolução CONSUNI nº 021/2024 (PDF)", url: "https://ufrb.edu.br/soc/components/com_chronoforms5/chronoforms/uploads/resolucao/20240301143648_Resolucao_CONSUNI_21-2024__regul._protecao_direitos_ref_criacoes_e_invencoes__2__1_assinado_1.pdf#page=1" },
        { rotulo: "Resolução CONSUNI nº 009/2019 — criação da SEIVA (PDF)", url: "https://www.ufrb.edu.br/seiva/images/documentos/Acordo_Coopera%C3%A7%C3%A3o_T%C3%A9cnica_URFB_-_SECTI_-_Seiva_assinado_Reitor.pdf#page=5" },
      ]
    }
  },
  "UESB": {
    "instituicao": "https://www.uesb.br/",
    "inovacao": "https://www.uesb.br/nit/",
    "inicioInovacao": "https://www2.uesb.br/nit/",
    "resumoNit": "Criado em 2010, o NIT da UESB incentiva ideias inovadoras e orienta pesquisadores na proteção dos resultados de suas pesquisas e nos pedidos de patente. Em 2012, a Universidade criou a Coordenação de Inovação para apoiar o núcleo. Em 2016, o Consu regulamentou sua atuação ao instituir o Sistema de Gestão Tecnológica e Inovação (Gestec-NIT).",
    "politicaInovacao": {
      resumo: "A política de inovação da UESB orienta a proteção das criações e o acompanhamento dos pedidos de propriedade intelectual no INPI. Também apoia a transferência de tecnologia e o empreendedorismo, incentiva a formação de estudantes e fortalece parcerias com órgãos públicos, empresas e a sociedade.",
      rotulo: "Coordenação de Inovação da UESB",
      url: "https://www2.uesb.br/proreitorias/ppg/?page_id=1544",
      referencias: [
        { rotulo: "Resoluções do Consu da UESB", url: "https://www2.uesb.br/transparencia/resolucoes/consu" },
      ]
    }
  },
  "UEFS": {
    "instituicao": "https://www.uefs.br/",
    "inovacao": "https://inova.uefs.br/inovauefs/institucional",
    "inicioInovacao": "https://inova.uefs.br/inicio",
    "resumoNit": "Criado em 2014 na Pró-Reitoria de Pesquisa e Pós-Graduação, o NIT da UEFS foi reformulado em 2025 como Agência de Inovação da UEFS (InovaUEFS). Hoje vinculada à Reitoria, a Agência gere a política de inovação, apoia a proteção da propriedade intelectual e promove a transferência de tecnologia para contribuir com o desenvolvimento regional.",
    "politicaInovacao": {
      resumo: "A Resolução CONSU nº 018/2014 estabelece as diretrizes da UEFS para promover a inovação, proteger a propriedade intelectual e transferir tecnologias desenvolvidas na universidade.",
      rotulo: "Legislação da InovaUEFS",
      url: "https://inova.uefs.br/inovauefs/legisla%C3%A7%C3%A3o",
      referencias: [
        { rotulo: "Resolução CONSU nº 018/2014 (PDF)", url: "https://drive.google.com/file/d/1MkQAxlUbIJ_qYHqsm1URnmLHBUB1P3Es/view?usp=sharing" },
      ]
    }
  },
  "UESC": {
    "instituicao": "https://www.uesc.br/",
    "inovacao": "https://nit.uesc.br/",
    "resumoNit": "Criado em 14 de maio de 2009 pela Resolução CONSU nº 05/2009, o NIT da UESC é vinculado à Reitoria. O núcleo ajuda a proteger invenções da universidade e da comunidade, aproxima a pesquisa do setor produtivo e promove a transferência de tecnologia. Orienta a preparação e o acompanhamento de pedidos de patente e de registro de marcas e programas de computador, além de apoiar a proteção de direitos autorais e cultivares.",
    "politicaInovacao": {
      resumo: "A política integra ensino, pesquisa e extensão para promover a inovação e o desenvolvimento regional sustentável. Incentiva o empreendedorismo acadêmico, a extensão tecnológica e as parcerias com instituições públicas e privadas. Também orienta a proteção das criações, o licenciamento e a transferência de tecnologia e conhecimento à sociedade.",
      rotulo: "Resolução CONSU nº 07/2026 (PDF)",
      url: "https://proex.uesc.br/docs/normas_extensao/07_2026.pdf",
      referencias: [
        { rotulo: "Normas e documentos da PROEX", url: "https://proex.uesc.br/?item=conteudo_normas.php" },
      ]
    }
  },
  "IF BAIANO": {
    "instituicao": "https://ifbaiano.edu.br/portal/",
    "inovacao": "https://ifbaiano.edu.br/portal/pesquisa/nit/",
    "resumoNit": "O Núcleo de Inovação e Tecnologia (NIT) do IF Baiano aproxima a pesquisa das necessidades da sociedade e do setor produtivo. Com base no Marco Legal de Ciência, Tecnologia e Inovação, orienta pesquisadores, estudantes e servidores na proteção de suas criações, estimula a cultura de inovação e promove a transferência de tecnologia e parcerias para aplicar os resultados da pesquisa.",
    "politicaInovacao": {
      resumo: "A política incentiva a pesquisa aplicada e o desenvolvimento de tecnologias em parceria com empresas e outras instituições. Define como o IF Baiano protege e licencia suas criações, transfere tecnologia e compartilha laboratórios. Também apoia a extensão tecnológica e o empreendedorismo em todos os campi.",
      rotulo: "Resolução CONSUP nº 73/2020 — Política de Inovação (PDF)",
      url: "https://ifbaiano.edu.br/portal/nucleo-inovacao-tecnologica/wp-content/uploads/sites/83/2021/01/Resolucao_Politica-de-Inovacao.pdf",
      referencias: [
        { rotulo: "Resoluções internas do NIT do IF Baiano", url: "https://ifbaiano.edu.br/portal/nucleo-inovacao-tecnologica/resolucoes-internas/" },
      ]
    }
  },
  "UFSB": {
    "instituicao": "https://www.ufsb.edu.br/",
    "inovacao": "https://ufsb.edu.br/nit/o-nit/institucional",
    "inicioInovacao": "https://ufsb.edu.br/nit/o-nit/",
    "resumoNit": "Criado pela Resolução nº 08/2023 e vinculado à Pró-Reitoria de Pesquisa e Pós-Graduação (PROPPG), o NIT da UFSB orienta a comunidade acadêmica na proteção de criações, como patentes, programas de computador e marcas. O núcleo também mapeia e avalia tecnologias, acompanha pedidos de proteção e apoia capacitações, parcerias e acordos de licenciamento e transferência de tecnologia para contribuir com o desenvolvimento regional.",
    "politicaInovacao": {
      resumo: "A política incentiva o empreendedorismo acadêmico e as parcerias com a sociedade e o setor produtivo. Prevê capacitação, compartilhamento de infraestrutura, gestão da propriedade intelectual e transferência de tecnologia, com acompanhamento dos resultados e impactos sociais.",
      rotulo: "Resolução nº 11/2020 do Conselho Universitário (PDF)",
      url: "https://ufsb.edu.br/proppg/images/PROPPG/Resolu%C3%A7%C3%A3o_n%C2%BA_11-_Estabelece_a_Pol%C3%ADtica_Institucional_de_Inova%C3%A7%C3%A3o_e_Empreendedorismo_da_UFSBpdf.pdf",
      referencias: [
        { rotulo: "Legislação do NIT da UFSB", url: "https://ufsb.edu.br/nit/o-nit/legislacao-ufsb" },
        { rotulo: "Resolução nº 08/2023 de criação do NIT (PDF)", url: "https://ufsb.edu.br/images/Resolu%C3%A7%C3%B5es/2023/Resolucao_n8_-Criao_do_NIT_aps_CONSUNI_1.pdf" },
      ]
    }
  },
  "UFOB": {
    "instituicao": "https://www.ufob.edu.br/",
    "inovacao": "https://ufob.edu.br/a-ufob/estrutura/superintendencias/sitdr",
    "resumoNit": "Vinculada à Reitoria, a Superintendência de Inovação, Tecnologia e Desenvolvimento Regional (SITDR) assessora a comunidade universitária, apoia e regulamenta as ações de inovação da UFOB. Sua atuação segue o Marco Legal de Ciência, Tecnologia e Inovação e incentiva a pesquisa aplicada, a capacitação tecnológica e o desenvolvimento do setor produtivo, com atenção ao Oeste da Bahia.",
    "politicaInovacao": {
      resumo: "A política de inovação da UFOB incentiva a capacitação, o empreendedorismo e a cooperação com instituições públicas e privadas para levar os resultados da pesquisa à sociedade. A Portaria nº 048/2020 descreve os procedimentos internos para proteger esses resultados e gerir a transferência de direitos. A Resolução nº 010/2024, alterada pela nº 012/2024, também trata do licenciamento e da transferência de tecnologia.",
      rotulo: "Portal de Inovação da UFOB",
      url: "https://ufob.edu.br/a-ufob/inovacao",
      referencias: [
        { rotulo: "Portaria nº 048/2020 (PDF)", url: "https://ufob.edu.br/a-ufob/inovacao/documentos/politica-de-inovacao.pdf" },
        { rotulo: "Resolução CPECC/CONSUNI nº 010/2024, com alterações da nº 012/2024 (PDF)", url: "https://ufob.edu.br/a-ufob/instrumentos-normativos/resolucoes/2024/cpecc/RESOLUOCPECC0102024ALTERADAPELARESOLUOCPECC0122024DispesobreaPolticadeInovaoUFOB.pdf/%40%40download/file/RESOLUOCPECC0102024ALTERADAPELARESOLUOCPECC0122024DispesobreaPolticadeInovaoUFOB.pdf#page=1" },
      ]
    }
  },
  "UNIVASF": {
    "instituicao": "https://portais.univasf.edu.br/",
    "inovacao": "https://portais.univasf.edu.br/nit/nucleo-de-inovacao-tecnologica/sobre-o-nit",
    "inicioInovacao": "https://portais.univasf.edu.br/nit",
    "resumoNit": "Com base na Lei de Inovação e na política institucional da UNIVASF, o NIT orienta a comunidade dos campi, as empresas e os setores produtivos do Vale do São Francisco e do entorno sobre propriedade intelectual e as tecnologias desenvolvidas na universidade. O núcleo busca divulgar essas tecnologias e ampliar o acesso à inovação, à transferência de tecnologia e ao empreendedorismo.",
    "politicaInovacao": {
      resumo: "A política de inovação da UNIVASF orienta a proteção das criações da universidade, a transferência de tecnologia e o incentivo à pesquisa e à inovação. O Núcleo de Inovação Tecnológica (NIT) é responsável por gerir essa política.",
      rotulo: "Consultar a política de inovação da UNIVASF",
      url: "https://portais.univasf.edu.br/nit/nucleo-de-inovacao-tecnologica/politica-de-inovacao"
    }
  },
  "IFBA-SAJ": {
    "instituicao": "https://portal.ifba.edu.br/santoantonio"
  },
  "IFBAIANO-LAPA": {
    "instituicao": "https://www.ifbaiano.edu.br/unidades/lapa/contatos/"
  }
};
