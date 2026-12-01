# Encurtador de URL

Encurtador de links com API em Fastify e interface em React. A API gera códigos curtos em base62 a partir de um contador atômico, guarda os links no MongoDB e redireciona quem acessa o código.

O projeto nasceu na Imersão de Arquitetura de Software com IA, da Full Stack Club. Sobre a base da imersão, adicionei a configuração por `.env`, o Redis opcional com contador no MongoDB e os testes automatizados.

## Como funciona

1. `POST /api/shorten` recebe uma URL `http` ou `https`.
2. Um contador atômico gera um id numérico único. Com Redis configurado, usa `INCR`; sem Redis, usa um documento contador no MongoDB.
3. O id vira um código base62 embaralhado com Hashids, para que os códigos não sejam sequenciais.
4. O link é salvo no MongoDB com o id numérico como `_id`.
5. `GET /:shortCode` decodifica o código de volta para o id, busca pelo `_id` e responde com redirecionamento 301.

Como o código é o próprio id codificado, a busca é sempre pela chave primária e não existe checagem de colisão.

## Stack

| Parte | Tecnologias |
|---|---|
| Backend | Node.js 24, Fastify 5, Zod, MongoDB, Redis (opcional), Hashids, Swagger com Scalar |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, TanStack Query |
| Infraestrutura | Docker Compose para desenvolvimento, SST para deploy na AWS |

## Estrutura

```
backend/    API Fastify
frontend/   Interface React
```

## Rodando localmente

Requisitos: Node.js 24 e pnpm.

### Backend

```bash
cd backend
cp .env.example .env
pnpm install
pnpm dev
```

Ajuste o `.env` antes de subir a API. O único serviço obrigatório é o MongoDB:

| Variável | Descrição | Padrão |
|---|---|---|
| `MONGO_URL` | String de conexão do MongoDB (local ou Atlas) | obrigatória |
| `MONGO_DB_NAME` | Nome do banco | `url_shortener` |
| `REDIS_URL` | String de conexão do Redis. Vazia: o contador fica no MongoDB | vazia |
| `BASE_URL` | Endereço público da API, usado para montar o link curto | obrigatória |
| `CORS_ORIGIN` | Origens liberadas para o frontend, separadas por vírgula | `http://localhost:3000` |
| `HASHIDS_SALT` | Segredo que embaralha os códigos. Trocar o valor muda todos os códigos | obrigatória |
| `PORT` | Porta da API | `3333` |

Para subir MongoDB e Redis locais em contêineres:

```bash
docker compose up -d
```

As portas dos contêineres podem ser trocadas com `MONGO_PORT` e `REDIS_PORT` no `.env`.

Com a API no ar, a documentação interativa fica em `http://localhost:8080/docs`.

### Frontend

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

A interface abre em `http://localhost:3000` e chama a API definida em `VITE_API_URL`.

## Testes

```bash
cd backend
pnpm test
```

Os testes cobrem o fluxo de encurtar e redirecionar, os códigos inexistentes, a validação da URL e o contador no MongoDB. Eles usam dublês de MongoDB e Redis em memória, então rodam sem nenhum banco.

## Deploy no Render

O `render.yaml` na raiz descreve os dois serviços: a API (`curto-nilson-api`, contêiner Docker a partir de `backend/Dockerfile`) e a interface (`curto-nilson`, site estático). No Render, crie um Blueprint apontando para este repositório e informe o `MONGO_URL` quando ele pedir. O `HASHIDS_SALT` é gerado na criação e o `BASE_URL` usa o endereço público que o Render dá ao serviço.

`CORS_ORIGIN` e `VITE_API_URL` estão fixos com os endereços `onrender.com` esperados para esses nomes. Se o Render der outro endereço a algum serviço, ajuste as duas variáveis.

## Deploy na AWS com SST

`backend/sst.config.ts` descreve a infraestrutura da imersão: VPC, cluster Redis no ElastiCache e a API em ECS Fargate atrás de um load balancer. `frontend/sst.config.ts` publica a interface como site estático. Esses recursos são cobrados enquanto ficam no ar.

Quando a API roda pelo SST, os valores vêm dos recursos e segredos vinculados (`sst secret set MongoUrl ...`) e têm prioridade sobre o `.env`.
