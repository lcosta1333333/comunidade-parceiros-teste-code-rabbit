# Contribuindo para o Projeto

## Requisitos de Ambiente

- **Node.js** >= 20.0.0
- **npm** >= 10.0.0
- **Sem `--legacy-peer-deps`** — se `npm install` falhar, corrija o conflito na origem.

## Setup Local

```bash
nvm use 20            # ou a versão especificada em .nvmrc
npm ci                # instalação determinística via lockfile
cp .env.example .env.local  # configure suas variáveis
npm run dev           # dev server em http://localhost:3005
```

## Quality Gates (CI)

Todo PR para `main` ou `develop` deve passar nos seguintes checks:

| Job | Comando | Bloqueante? |
|-----|---------|-------------|
| Lint | `npm run lint` | ✅ Sim |
| Typecheck | `npm run typecheck` | ✅ Sim |
| Test | `npm test -- --watchAll=false` | ✅ Sim |
| Build | `npm run build` | ✅ Sim |

### Regras de Lint

- `no-unused-vars`: **error** (prefixe com `_` se intencionalmente não usado)
- `no-explicit-any`: off (Supabase untyped responses — usar Database types quando disponível)
- `no-img-element`: off (avatares user-generated com onError handlers)

## Branch Protection (GitHub)

Para ativar proteção completa no repositório:

1. Vá em **Settings → Branches → Branch protection rules**
2. Adicione regra para `main`:
   - ✅ **Require a pull request before merging**
   - ✅ **Require status checks to pass before merging**
     - Marque como required: `🔍 Lint`, `🔬 Typecheck`, `🧪 Test`, `🏗️ Build`
   - ✅ **Require branches to be up to date before merging**
   - ✅ **Do not allow bypassing the above settings**
3. Repita para `develop` (opcional, recomendado)

## Convenções de Commit

- `fix:` correção de bug
- `feat:` nova funcionalidade
- `chore:` manutenção, configs, CI
- `refactor:` mudança de estrutura sem alterar comportamento
- `docs:` documentação

## Proibições

- ❌ `typescript.ignoreBuildErrors` no next.config
- ❌ `eslint.ignoreDuringBuilds` no next.config
- ❌ `--legacy-peer-deps` em qualquer comando
- ❌ `@ts-ignore` (usar `@ts-expect-error` com justificativa)
- ❌ Remover `reactStrictMode: true`
