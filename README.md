# Controle Financeiro

Aplicação de finanças pessoais com Next.js (App Router), API interna e arquitetura modular em TypeScript.

link do projeto https://liberdade-financeira-henna.vercel.app/

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- JWT + bcryptjs
- Supabase (PostgreSQL) com fallback local em JSON para desenvolvimento sem variáveis
- jspdf + jspdf-autotable (exportação de relatórios em PDF)
- Zod (validação de schemas)

## Arquitetura Atual

### Camadas principais

- app: páginas e rotas HTTP
- app/api: endpoints REST da aplicação
- lib/types: contratos de domínio
- lib/constants: regras e dicionários centrais
- lib/utils: funções puras reutilizáveis
- lib/auth + lib/middleware: autenticação e autorização

### Estrutura resumida

- app/layout.tsx
- app/page.tsx
- app/auth/login/page.tsx
- app/auth/register/page.tsx
- app/auth/forgot-password/page.tsx
- app/curso/page.tsx
- app/dashboard/page.tsx
- app/transactions/page.tsx
- app/api/auth/forgot-password/route.ts
- app/api/auth/login/route.ts
- app/api/auth/register/route.ts
- app/api/auth/account/route.ts
- app/api/reports/route.ts
- app/api/transactions/route.ts
- app/api/transactions/[id]/route.ts
- lib/types/finance.ts
- lib/constants/finance.ts
- lib/utils/formatters.ts
- lib/utils/finance.ts
- lib/utils/date-range.ts
- lib/auth.ts
- lib/middleware.ts

## Funcionalidades

- Cadastro e login com JWT
- Recuperação de senha por pergunta de segurança
- CRUD completo de transações
- Classificação financeira (Ativo, Passivo, Cartão de Crédito, Poupança)
- Categorias padrão e personalizadas
- Dashboard com relatório mensal, anual ou total
- Gráfico de pizza (donut) centralizado com legenda profissional
- Filtros e ordenação de transações
- Exportação de relatórios em PDF
- Exclusão de conta com confirmação
- Tema claro/escuro global
- Área de Curso com orientações de uso e educação financeira

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm test
```

## Executar localmente

1. Instalar dependências

```bash
npm install
```

2. Criar ou ajustar arquivo `.env.local` (não envie esse arquivo ao GitHub)

```bash
JWT_SECRET=sua-chave-secreta
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```

> Sem a configuração do Supabase, o projeto usa arquivos JSON apenas em desenvolvimento. Em produção, a API falha explicitamente em vez de mostrar uma base vazia/local.

3. Na Vercel, abra **Project Settings → Environment Variables** e configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `JWT_SECRET` para os ambientes usados (Production e, se necessário, Preview/Development). Use a URL e a chave do mesmo projeto Supabase. A chave `SUPABASE_SERVICE_ROLE_KEY` é secreta: não use prefixo `NEXT_PUBLIC_`, não a coloque no código e não a envie ao GitHub. Depois, faça um novo deploy para as variáveis entrarem em vigor.

   Mantenha o mesmo `JWT_SECRET` entre deploys para preservar sessões já emitidas. Se essa chave for trocada, os usuários precisarão fazer login novamente.

4. Subir aplicação

```bash
npm run dev
```

## Setup do banco (Supabase)

1. Crie um projeto no Supabase.
2. Abra SQL Editor.
3. Execute o arquivo supabase/schema.sql.
4. Copie a URL e a chave de serviço do projeto Supabase para `.env.local` e para as variáveis de ambiente da Vercel. Confirme que as tabelas `public.users` e `public.transactions` estão nesse mesmo projeto.
5. Ao atualizar uma instalação existente, execute novamente `supabase/schema.sql` para criar/atualizar a função transacional `replace_user_transactions`. Sem essa migração, a aplicação reportará erro ao salvar transações.

## Notas de arquitetura

- Regras de negócio centralizadas em `lib/` — formatação, categorias e classificação não ficam espalhadas entre páginas e APIs.
- Recuperação de senha usa pergunta de segurança cadastrada pelo próprio usuário; sem a resposta correta, não é possível redefinir a senha.
- O projeto usa Supabase quando `SUPABASE_URL` (ou `NEXT_PUBLIC_SUPABASE_URL`) e `SUPABASE_SERVICE_ROLE_KEY` estão configurados; o fallback JSON existe apenas para desenvolvimento local.
- IDs de transações gerados com `crypto.randomUUID()` para garantir unicidade no banco.
- Middleware valida o token JWT e a existência do usuário no banco a cada requisição autenticada — tokens de usuários excluídos retornam 401.
