# 🔐 Auth.js Migration Plan - Comunidade PP

**Status:** 📋 Planning Phase  
**Date:** 2026-05-20  
**Current Auth:** Supabase Auth (custom provider)  
**Target Auth:** Auth.js v5 (Better Auth)  
**Impact Level:** CRITICAL (authentication system)

---

## 📊 Executive Summary

Migração do sistema de autenticação de Supabase Auth (custom) para Auth.js (Better Auth) oferece:
- ✅ Segurança enterprise-grade com padrões industry
- ✅ Suporte nativo a múltiplos providers (OAuth, Magic Links, WebAuthn)
- ✅ Melhor integração com Next.js 16 (Turbopack)
- ✅ Type-safe session management
- ✅ Menos código customizado (menos manutenção)

**Risco:** 🟡 ALTO - Toca camada crítica de autenticação
**Complexidade:** 🔴 MUITO ALTA - Refatoração global necessária
**Tempo Estimado:** 3-5 dias (development + testing)

---

## 🏗️ Arquitetura Atual vs. Target

### Current Architecture (Supabase Auth)

```
┌─────────────────────────────────────────┐
│ Login Page (Client-side)                │
│ - src/app/login/page.tsx                │
│ - supabase.auth.signInWithPassword()    │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ Supabase JS Client (Client-side)        │
│ - @supabase/supabase-js                 │
│ - Session tokens in localStorage        │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ AuthProvider (React Context)            │
│ - src/providers/auth-provider.tsx       │
│ - Custom session management             │
│ - Custom admin check via profiles table │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ Middleware (Cookie refresh)             │
│ - src/lib/supabase/middleware.ts        │
│ - Manual session refresh                │
└─────────────────────────────────────────┘
```

**Problemas:**
- ❌ Lógica de auth espalhada por múltiplos arquivos
- ❌ Context API para estado de sessão (não escalável)
- ❌ Admin check customizado (duplicado em múltiplos lugares)
- ❌ Session tokens em localStorage (menos seguro)
- ❌ Sem type-safety nativa

### Target Architecture (Auth.js)

```
┌─────────────────────────────────────────┐
│ Login Page (Server Action ou Client)    │
│ - src/app/login/page.tsx                │
│ - signIn() from auth (server action)    │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ Auth.js Core                            │
│ - better-auth or next-auth v5           │
│ - OAuth, Magic Links, WebAuthn          │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ Session Provider (Auth.js)              │
│ - SessionProvider wrapper               │
│ - useSession() hook                     │
│ - Type-safe server functions            │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│ Database Adapter                        │
│ - Prisma / Drizzle                      │
│ - Store sessions securely               │
└────────────────┬───────────────────────┘
                 │
                 ▼
        ┌────────────────┐
        │   Supabase DB  │
        │   (sessions)   │
        └────────────────┘
```

**Benefícios:**
- ✅ Lógica centralizada em `auth.config.ts`
- ✅ Type-safe por padrão
- ✅ Integração nativa com Next.js
- ✅ Sessions em HTTP-only cookies (mais seguro)
- ✅ Built-in CSRF protection

---

## 🗺️ Mapeamento de Arquivos Afetados

### Tier 1: CRÍTICO (Deve mudar)
```
REMOVE / REFACTOR:
├─ src/providers/auth-provider.tsx ❌ (Substituir por SessionProvider)
├─ src/app/login/page.tsx ⚠️ (Refatorar para usar signIn())
├─ src/lib/supabase/middleware.ts ⚠️ (Refatorar ou remover)
└─ src/lib/supabase/client.ts ⚠️ (Remover auth, manter apenas DB queries)

ADD:
├─ src/auth.config.ts ✨ (Novo: configuração central)
├─ src/auth.ts ✨ (Novo: exported auth functions)
└─ src/app/api/auth/[...auth]/route.ts ✨ (Novo: API routes)
```

### Tier 2: AFETADO (Precisa atualização)
```
UPDATE:
├─ src/app/layout.tsx (Adicionar SessionProvider)
├─ src/components/layout/global-sidebar.tsx (signOut() → signOut() Auth.js)
├─ src/app/(authenticated)/configuracoes/page.tsx (updatePassword())
├─ src/features/posts/api/delete-post.ts (getSession() → auth())
├─ src/features/posts/api/update-post.ts (getSession() → auth())
├─ src/features/campaigns/api.ts (getUser() → auth())
├─ src/features/profiles/api/follow-user.ts (getUser() → auth())
├─ src/features/profiles/api/unfollow-user.ts (getUser() → auth())
├─ src/app/(authenticated)/home/hooks/use-popular-posts.ts
├─ src/components/shared/auth-gate.tsx (useSession() → useSession())
└─ Todos os arquivos que usam `useAuth()` hook
```

### Tier 3: COMPAT (Pode manter por ora)
```
COMPATÍVEL:
├─ src/lib/supabase/client.ts (apenas para queries DB, não auth)
├─ RLS policies (continuam funcionando com Auth.js)
└─ Database schema (sem mudanças necessárias)
```

---

## 🔍 Possíveis QUEBRAS no Código

### 1️⃣ Sessão e Tipo de Usuário

**Current:**
```typescript
const { user, session, isAdmin, isAuthenticated } = useAuth();
// user: Supabase User type
// session: Supabase Session type
```

**Target:**
```typescript
const { data: session } = await auth();
// session: Auth.js Session type (diferentes campos)

// Diferenças críticas:
// - user.id → session.user.id
// - user.email → session.user.email
// - custom: isAdmin precisa ser adicionado ao user type
```

**Risco:** 🔴 ALTO
- Todos os usos de `user` precisam ser atualizados
- Type mismatch em múltiplos arquivos

**Solução:**
```typescript
// Estender tipo de sessão em auth.config.ts
declare module "@auth/core/types" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string;
      image?: string;
      isAdmin: boolean; // ✨ Custom field
    };
  }
}
```

---

### 2️⃣ Admin Check Logic

**Current:**
```typescript
// AuthProvider
async function fetchAdminStatus(user: User) {
  const { data } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();
  return !!data?.is_admin;
}
```

**Problema:** Chamado toda vez que user muda (ineficiente)

**Target:**
```typescript
// auth.config.ts - Callback no servidor
callbacks: {
  async session({ session, user }) {
    session.user.isAdmin = user.isAdmin; // De profiles table
    return session;
  },
  // OU na trigger do OAuth
  async signIn({ user }) {
    const profile = await db.profiles.findUnique({ where: { id: user.id } });
    user.isAdmin = profile?.is_admin ?? false;
    return true;
  }
}
```

**Risco:** 🟡 MÉDIO
- Lógica precisa ser movida para callback de sessão
- Delay na atualização de admin status (cache de sessão)

**Solução:** Usar JWT com TTL curto (5-15 min) para admin check

---

### 3️⃣ useAuth() Hook Global

**Current:** Disponível em TODOS os componentes via Context
```typescript
export const useAuth = () => {
  const context = useContext(AuthContext);
  return context; // user, session, isAdmin, etc
};
```

**Problema:** Espalhado por ~30+ arquivos

**Target:** Precisa de 2 formas diferentes
```typescript
// CLIENT-SIDE (componentes interativos)
"use client";
const { data: session } = useSession();

// SERVER-SIDE (server actions, route handlers)
const session = await auth();
if (!session) return Unauthorized;
```

**Risco:** 🔴 MUITO ALTO
- Mudança de padrão em todo codebase
- Alguns componentes não podem usar useSession (server components)

**Solução:**
1. Manter `useAuth()` como wrapper temporário
2. Refatorar gradualmente por feature
3. Criar `getServerSession()` para server-side

---

### 4️⃣ SignOut Logic

**Current:**
```typescript
await supabase.auth.signOut();
// Limpa automaticamente localStorage
```

**Target:**
```typescript
await signOut({ redirectTo: "/login" });
// Limpa cookies HTTP-only automaticamente
```

**Risco:** 🟡 MÉDIO
- Todos os botões de logout precisam ser atualizados
- Comportamento de redirect pode diferir

**Solução:** Wrapper function compatível
```typescript
export async function handleSignOut() {
  // Limpar qualquer estado customizado
  localStorage.removeItem('app-state');
  // Chamar Auth.js signOut
  await signOut({ redirectTo: "/login" });
}
```

---

### 5️⃣ Password Update

**Current:**
```typescript
const { error } = await supabase.auth.updateUser({ password: newPassword });
```

**Target:**
```typescript
// Auth.js não suporta diretamente
// Opção 1: Use changePassword API
// Opção 2: Request password reset email
// Opção 3: Custom callback
```

**Risco:** 🟡 MÉDIO
- Feature pode quebrar durante migração
- Precisa de implementação customizada

**Solução:**
```typescript
// Implementar via API route
POST /api/auth/change-password
  - Validar sessão
  - Validar senha anterior
  - Atualizar em profiles table via Supabase admin
```

---

### 6️⃣ Middleware e Proxy

**Current:**
```typescript
// middleware.ts
const { data: { user } } = await supabase.auth.getUser();
// Refresh session cookies
```

**Target:**
```typescript
// proxy.ts (Next.js 16)
import { auth } from '@/auth';

export default auth(async (req) => {
  const session = req.auth;
  // Proteger rotas
  if (!session && req.nextUrl.pathname.startsWith('/app')) {
    return Response.redirect(new URL('/login', req.url));
  }
});
```

**Risco:** 🟡 MÉDIO
- Migração de middleware.ts → proxy.ts
- Diferentes APIs

**Solução:** Usar proxy.ts nativo do Auth.js

---

### 7️⃣ Database Queries com Auth

**Current:**
```typescript
const { data: { user } } = await supabase.auth.getUser();
const { data } = await supabase
  .from('posts')
  .select('*')
  .eq('user_id', user.id);
```

**Target:**
```typescript
const session = await auth();
const posts = await db.posts.findMany({
  where: { userId: session.user.id }
});
// OU usar RLS (já suporta Auth.js)
```

**Risco:** 🟡 MÉDIO
- Pattern muda em ~20+ arquivos
- RLS pode precisar de ajustes

**Solução:** 
1. Manter Supabase client para DB queries (não auth)
2. Usar Auth.js apenas para sessão
3. RLS policies continuam funcionando

---

## 🚨 EDGE CASES Críticos

### Edge Case 1: Session Expiration

**Problema:**
```typescript
// Auth.js sessions expiram (padrão: 30 dias)
// Supabase pode usar refesh tokens
// Comportamento diferente!
```

**Solução:**
```typescript
// auth.config.ts
pages: {
  signIn: '/login',
  error: '/auth/error',
},
session: {
  strategy: 'jwt', // ou 'database'
  maxAge: 30 * 24 * 60 * 60, // 30 dias
  updateAge: 24 * 60 * 60, // Refresh a cada 24h
}
```

---

### Edge Case 2: Concurrent Requests

**Problema:**
```typescript
// Múltiplos requests simultâneos
// Supabase: Session em localStorage
// Auth.js: Session em cookies HTTP-only
// Race conditions possíveis
```

**Solução:**
- Usar `session: { strategy: 'database' }`
- Race conditions eliminadas
- Mais chamadas ao DB, mas mais seguro

---

### Edge Case 3: OAuth Linking (Múltiplas contas)

**Problema:**
```typescript
// User faz login com Google
// Depois tenta com Email
// Mesma conta ou contas diferentes?
```

**Solução:**
```typescript
// auth.config.ts - Usar email para vincular
callbacks: {
  async signIn({ user, profile }) {
    // Encontrar usuário existente por email
    const existing = await db.user.findUnique({
      where: { email: user.email }
    });
    if (existing) {
      // Vincular novo provider à conta existente
      await linkAccount(existing.id, profile);
    }
    return true;
  }
}
```

---

### Edge Case 4: Admin Status Changes

**Problema:**
```typescript
// Admin é removido no banco
// Mas sessão ativa ainda o vê como admin
// Cache de 30+ min até logout
```

**Solução:**
```typescript
// Usar JWT com TTL curto (5 min)
session: {
  strategy: 'jwt',
  maxAge: 30 * 24 * 60 * 60, // 30 dias de "logged in"
  updateAge: 5 * 60, // Mas refetch admin a cada 5 min
}

// OU invalidar sessão manualmente quando admin muda
// POST /api/admin/toggle-admin
//   - Toggle is_admin em profiles
//   - Invalidar todas as sessões do user
```

---

### Edge Case 5: CSRF em Forms

**Problema:**
```typescript
// Supabase: Sem CSRF nativo
// Auth.js: CSRF automaticamente via tokens
// Form submissions podem quebrar se não usar CSRF
```

**Solução:**
- Auth.js injeta CSRF token automaticamente
- Server actions protegidas por padrão
- Formulários devem estar dentro `<form>` tags (não AJAX manual)

---

## 🔧 Plano de Implementação (Fases)

### Phase 1: Setup (Dia 1)
- [ ] Instalar Auth.js / Better Auth
- [ ] Criar `auth.config.ts` com Supabase adapter
- [ ] Setup database tables (users, accounts, sessions, etc)
- [ ] Criar API route `/api/auth/[...auth]/route.ts`

### Phase 2: Provider Setup (Dia 1-2)
- [ ] Configurar Email/Password provider
- [ ] (Opcional) OAuth: Google, GitHub, Discord
- [ ] Testar login básico

### Phase 3: Migration (Dia 2-3)
- [ ] Substituir `AuthProvider` por `SessionProvider`
- [ ] Atualizar `src/app/login/page.tsx`
- [ ] Refatorar `useAuth()` → `useSession()` / `auth()`
- [ ] Migrar 20+ arquivos de queries

### Phase 4: Testing & Hardening (Dia 3-4)
- [ ] Testes de login/logout
- [ ] Admin check funcionando
- [ ] Password reset funcionando
- [ ] Session expiration
- [ ] OAuth linking (se implementar)

### Phase 5: Cleanup (Dia 4-5)
- [ ] Remover Supabase auth client
- [ ] Remover AuthProvider, middleware.ts antigos
- [ ] Cleanup de código dead
- [ ] Deploy em staging

### Phase 6: Rollout (Dia 5+)
- [ ] QA em staging
- [ ] Produção
- [ ] Monitoramento de 48h

---

## 📋 Checklist de Verificação

### Antes de iniciar
- [ ] Backup do banco (profiles table com is_admin)
- [ ] Listar todos os arquivos que usam `supabase.auth`
- [ ] Listar todos os arquivos que usam `useAuth()`
- [ ] Documentar fluxo de reset password atual

### Durante implementação
- [ ] Type checking passa (npm run build)
- [ ] Todos os imports corrigidos
- [ ] Não há `any` types nos callbacks
- [ ] CSRF tokens funcionando em forms

### Após migração
- [ ] Login funciona (email/password)
- [ ] Logout funciona
- [ ] Admin check funciona
- [ ] Password reset funciona
- [ ] RLS policies funcionam
- [ ] Sessions expiram corretamente
- [ ] Sem console errors/warnings

### Production-ready
- [ ] E2E tests passando
- [ ] Performance metrics estáveis
- [ ] Error logging configurado
- [ ] Rollback plan testado

---

## 🛠️ Ferramentas & Recursos

### Documentação
- 📖 [Auth.js Docs](https://authjs.dev)
- 📖 [Better Auth Docs](https://better-auth.com) (mais moderno)
- 📖 [Next.js Auth Integration](https://nextjs.org/docs/app/building-your-application/authentication)
- 📖 [Supabase + Auth.js](https://supabase.com/docs/guides/auth/auth-helpers/nextjs)

### Packages
```bash
# Option 1: Auth.js (v5)
npm install @auth/core @auth/nextjs

# Option 2: Better Auth (recomendado para novo projeto)
npm install better-auth supabase

# Database adapter
npm install @supabase/auth-helpers-nextjs
```

### Exemplo Mínimo
```typescript
// auth.config.ts
import Credentials from "@auth/core/providers/credentials";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      authorize: async (credentials) => {
        // Validar contra Supabase via API
        const user = await validateUser(
          credentials.email,
          credentials.password
        );
        return user || null;
      },
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      // Adicionar admin status
      const profile = await getProfile(user.id);
      session.user.isAdmin = profile.is_admin;
      return session;
    },
  },
});
```

---

## ⚠️ Recomendações Finais

### DO ✅
- Manter Supabase para DB queries (apenas remover auth client)
- Usar HTTP-only cookies para sessions (Auth.js padrão)
- Implementar CSRF protection (Auth.js automático)
- Testar logout de todas as abas abertas
- Monitorar session expiration em produção

### DON'T ❌
- Não armazenar tokens em localStorage (segurança)
- Não misturar Supabase auth com Auth.js (confusão)
- Não ignorar CSRF tokens (vulnerabilidade)
- Não fazer admin checks no client-side
- Não omitir error handling em callbacks

---

## 📞 Próximos Passos

1. **Revisar este plano com time** (30 min)
2. **Avaliar Better Auth vs Auth.js** (escolha)
3. **Setup ambiente local** (criar branch feature/auth-js-migration)
4. **Implementar Phase 1** (setup)
5. **PR review** (antes de Phase 3)

---

**Documento criado:** 2026-05-20  
**Última atualização:** 2026-05-20  
**Status:** 📋 Ready for Review
