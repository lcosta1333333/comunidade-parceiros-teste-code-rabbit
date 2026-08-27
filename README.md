# Comunidade Parceiros Promo

Plataforma de comunidade privada para afiliados do programa **Parceiros Promo** (Amo Promo).


## 🎯 Sobre

Ambiente digital onde afiliados podem:
- **Compartilhar** experiências, dúvidas e estratégias de marketing de afiliados
- **Aprender** através de cursos e treinamentos estruturados (módulos + aulas)
- **Competir** via sistema de gamificação com ranking semanal, mensal e total

## 🧱 Stack

| Camada        | Tecnologia                            |
|---------------|--------------------------------------|
| Framework     | Next.js 14 (App Router)              |
| Linguagem     | TypeScript 5                         |
| UI            | React 18                             |
| Styling       | TailwindCSS 3 + CSS Variables        |
| Components    | Shadcn/ui (customizado)              |
| Server State  | TanStack React Query 5               |
| Client State  | Zustand 5                            |
| Backend       | Supabase (PostgreSQL + Auth + RLS)   |
| Icons         | Lucide React                         |

## 🚀 Início Rápido

### Pré-requisitos
- Node.js 18+
- npm ou yarn
- Projeto Supabase configurado

### Setup

```bash
# 1. Clone o repositório
git clone <repo-url> && cd projeto-comunidade-pp-dev

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais Supabase

# 4. Execute o banco de dados (no Supabase SQL Editor)
# Execute scripts/setup-courses-complete.sql
# Execute scripts/seed-data.sql

# 5. Inicie o servidor de desenvolvimento
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## 📁 Estrutura do Projeto

```
src/
├── app/                    # Rotas Next.js (App Router)
│   ├── (authenticated)/    # Rotas protegidas por auth guard
│   │   ├── home/           # Dashboard adaptativo
│   │   ├── comunidade/     # Feed de posts e comentários
│   │   ├── cursos/         # Listagem e player de cursos
│   │   ├── ranking/        # Leaderboard com filtros temporais
│   │   ├── admin/          # Painel administrativo
│   │   └── configuracoes/  # Configurações do usuário
│   └── login/              # Página de login
├── features/               # Feature modules (domínio)
│   ├── posts/              # Posts: CRUD, likes, comentários
│   ├── courses/            # Cursos: listagem, progresso, admin
│   ├── ranking/            # Ranking: leaderboard, filtros
│   ├── profiles/           # Perfis: modal, follow/unfollow
│   └── moderation/         # Moderação: denúncias e painel admin
├── components/             # Componentes compartilhados
│   ├── ui/                 # Primitivos (Button, Input, Sidebar...)
│   ├── layout/             # Shell (GlobalSidebar, ContextSidebar)
│   └── shared/             # AppContainer
├── layouts/                # AppLayout (3-panel)
├── providers/              # Context providers globais
├── lib/                    # Supabase client, utils
├── config/                 # Navegação
└── types/                  # Tipos globais (database, domain)
```

## 🗄️ Variáveis de Ambiente

| Variável | Descrição |
|----------|-----------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave anon/pública do Supabase |

## 📜 Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção |
| `npm run lint` | Linting com ESLint |

## 🏗️ Scripts de Banco de Dados

- `scripts/setup-courses-complete.sql` — Cria tabelas de cursos + dados iniciais
- `scripts/seed-data.sql` — Popula usuários, posts e comentários de teste

## 📌 Status

**v0.1.0** — MVP em desenvolvimento ativo. Core loop funcional (login → feed → posts → cursos → ranking).
# comunidade-pp
# comunidade-parceiros-teste-code-rabbit
