# nit-ba-frontend

Frontend do módulo de integração estadual dos NITs da Bahia, integrado ao
Observatório de CT&I da Bahia. Aplicação Next.js responsável por apresentar e
permitir a exploração das informações integradas pelo sistema: NITs,
instituições/ICTs, pesquisadores, propriedade intelectual e Territórios de
Identidade.

## Requisitos

- Node.js 24 LTS
- npm

## Desenvolvimento

```bash
npm ci
npm run dev
```

A aplicação fica disponível em [http://localhost:3000](http://localhost:3000).
O comando é executado na raiz do repositório e abre a interface integrada.

### Amostragem local

Na primeira visita, a interface abre com uma amostra pública da BADEPI v12
extraída do JD Local em 24/11/2026. São 11 instituições, dois campi e 63 processos
selecionados, com filtros, séries e exportação CSV coerentes com a amostra.
A busca e os gráficos comparativos por instituição usam os mesmos dados da
amostra. Esse modo funciona somente com o frontend. A tela Pesquisar com IA
está disponível para prévia, com envio desabilitado até a integração da MarIA.

O botão **Abrir sem amostra** troca para a API do JD em `127.0.0.1:43121`,
na máquina em que o servidor Next.js roda. O modo sinaliza indisponibilidade
quando a API JD está desligada. A integração com a API do Matheus permanece
pendente do contrato de dados após a transformação.

### Alinhamento com o modelo do backend

- O perfil separa o NIT cadastrado, quando fornecido, da descrição da estrutura
  de inovação. A amostra conserva a descrição original e os links documentados.
- A presença é apresentada por município. A amostra inclui os campi já
  vinculados às instituições e conserva seus perfis para consulta.
- O detalhe separa participação institucional de validação do vínculo NIT–PI.
  O método `VINCULO_INSTITUICAO` indica como o vínculo candidato foi identificado.
  O status de validação permanece próprio de cada vínculo.
- A aba Criadores aguarda a consulta do SIMCC pela API. As séries da amostra
  permanecem por ano de entrada. A integração deve preservar a diferença entre
  ano de entrada e data de depósito.

Os campos de apresentação `nit`, `presencas` e `vinculos_nit_pi` são
opcionais. O formato e os endpoints da API compartilhada aguardam definição.

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL base da API FastAPI do backend (ex.: `http://localhost:8000/api/v1`) |
| `JD_API_URL` | Endereço da API do JD no modo sem amostra. Usa e aceita apenas `http://127.0.0.1:43121`. |

- Copie `.env.example` para `.env.local` e ajuste conforme o ambiente.
- **Importante:** no Next.js, variáveis `NEXT_PUBLIC_` são incorporadas ao
  bundle JavaScript em tempo de build. Ao alterar a URL da API, reinicie o
  ambiente (`npm run dev`) ou reconstrua a aplicação.
- Não armazenar credenciais ou segredos em variáveis `NEXT_PUBLIC_`.

O cliente HTTP do projeto mantém o `healthcheck` e a configuração
`NEXT_PUBLIC_API_URL` para a integração com o backend principal.

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção (saída standalone) |
| `npm run start` | Servidor de produção |
| `npm run lint` | ESLint |
| `npm run test` | Testes (Vitest) |
| `npm run test:watch` | Testes em modo watch |

## Estrutura

Estrutura de referência definida em `docs/architecture.md` (seção 5).

```
src/
├── app/            # Rotas (App Router)
├── components/     # layout, navigation, ui, charts, maps, tables
├── features/       # dashboard, nits, instituicoes, pesquisadores,
│                   # propriedade-intelectual, territorios
├── services/       # api (cliente HTTP central) e endpoints
├── hooks/
├── types/          # tipos derivados dos contratos OpenAPI
├── lib/ e utils/
tests/
```

- `src/app/page.tsx` abre a interface com o panorama inicial.
- `src/app/api/jd/` expõe a consulta de leitura para a amostra e para a API JD.
- `src/services/api/` concentra os clientes HTTP do backend principal e da consulta JD.

## Docker

```bash
# build (a NEXT_PUBLIC_API_URL é fixada em tempo de build)
docker build --build-arg NEXT_PUBLIC_API_URL=http://backend:8000/api/v1 -t nit-ba-frontend .
# execução
docker run -p 3000:3000 nit-ba-frontend
```

A porta é configurável via `PORT` (padrão 3000). A orquestração integrada é
responsabilidade do repositório `nit-ba-infra` (ver
`nit-ba-infra/docs/docker.md`).

## Documentação

- `docs/architecture.md` — arquitetura do frontend
- `docs/data-model.md` — modelo de dados de apresentação
- `AGENTS.md` — contexto, escopo do MVP e regras fundamentais

## Testes

```bash
npm test
```

Os testes utilizam respostas controladas (`fetch` simulado). A integração com
a API não deve ser considerada concluída com dados fictícios.

## Regras do projeto

Antes de contribuir, leia `AGENTS.md` e os documentos de `docs/`. Destaques:

- Consumo exclusivo da API REST; zero acesso direto ao banco de dados.
- Não inventar endpoints, campos ou respostas da API.
- Não converter ausência de dados em zero.
- MVP sem: transferência de tecnologia, PROFNIT, incubadoras/parques,
  anúncios e eventos, vitrine tecnológica e gestão individual dos NITs.
