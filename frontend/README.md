# curto. (frontend)

Interface do encurtador de URL: um formulário que envia o link para a API e mostra o link curto, com botão de copiar e uma régua que compara o tamanho antes e depois.

Feito com React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, React Hook Form, Zod e TanStack Query.

## Rodando

```bash
cp .env.example .env
pnpm install
pnpm dev
```

A aplicação sobe em `http://localhost:3000`. A porta é fixa porque a API libera CORS para essa origem por padrão.

## Variáveis de ambiente

| Variável | Descrição | Padrão |
|---|---|---|
| `VITE_API_URL` | Endereço público da API | `http://localhost:8080` |

## Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Checagem de tipos e build de produção em `dist/` |
| `pnpm lint` | ESLint |
| `pnpm preview` | Serve o build de produção localmente |
