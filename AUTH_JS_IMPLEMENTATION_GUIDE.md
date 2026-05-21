# 🔐 Auth.js Implementation Guide - Código & Exemplos

**Nível:** Avançado  
**Tempo:** 3-5 dias  
**Framework:** Next.js 16 + Turbopack  
**Status:** 📋 Ready to Code

---

## Parte 1: Setup & Configuração

### Step 1.1: Instalar Dependências

```bash
# Opção A: Auth.js (v5) - mais maduro, maior comunidade
npm install @auth/core @auth/nextjs

# Opção B: Better Auth - mais moderno, melhor DX
npm install better-auth @supabase/supabase-js

# Database adapter (se usar database strategy)
npm install prisma @prisma/client
# ou
npm install drizzle-orm @drizzle-orm/node

# Utils
npm install bcryptjs zod
```

**Recomendação:** Usar **Auth.js v5** por ser mais estável + integração Supabase.

---

### Step 1.2: Estrutura de Arquivos

```
src/
├── auth.config.ts          ✨ Nova: Configuração central
├── auth.ts                 ✨ Nova: Exported functions
├── app/
│   ├── api/
│   │   └── auth/
│   │       └── [...auth]/
│   │           └── route.ts ✨ Nova: API routes
│   ├── login/
│   │   └── page.tsx        ⚠️  Refatorado
│   ├── layout.tsx          ⚠️  Adicionar SessionProvider
│   └── (authenticated)/
│       └── ... (múltiplos arquivos atualizados)
├── lib/
│   ├── supabase/
│   │   ├── client.ts       ⚠️  Remover auth, manter DB
│   │   └── middleware.ts   ❌ Deletar ou refatorar para proxy.ts
│   ├── auth/
│   │   ├── server.ts       ✨ Nova: Server-side helpers
│   │   └── client.ts       ✨ Nova: Client-side hooks
│   └── db/
│       └── queries.ts      ⚠️  Atualizar imports
├── components/
│   ├── auth/
│   │   ├── login-form.tsx  ✨ Nova: Form de login
│   │   ├── logout-button.tsx ✨ Nova: Botão logout
│   │   └── session-provider.tsx ✨ Nova: Provider wrapper
│   └── ...
└── middleware.ts           ⚠️  Atualizar ou remover
```

---

## Parte 2: Configuração de Auth.js

### auth.config.ts - Arquivo Central

```typescript
// src/auth.config.ts
import { type NextAuthConfig } from "@auth/core";
import Credentials from "@auth/core/providers/credentials";
import { supabase } from "@/lib/supabase/client";

declare module "@auth/core/types" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string;
      image?: string;
      isAdmin: boolean; // ✨ Custom field
      createdAt?: Date;
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string;
    image?: string;
    isAdmin: boolean;
  }
}

export const authConfig: NextAuthConfig = {
  // 1. Página de login customizada
  pages: {
    signIn: "/login",
    error: "/auth/error",
    newUser: "/auth/register", // Se implementar signup
  },

  // 2. Providers
  providers: [
    // Email/Password (validar contra Supabase)
    Credentials({
      id: "credentials",
      name: "Email & Senha",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },

      // Validar credenciais
      async authorize(credentials, _req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email e senha são obrigatórios");
        }

        // Opção 1: Validar contra Supabase Auth
        // (Chamada direta ao Supabase, sem localStorage)
        const { data, error } = await supabase.auth.signInWithPassword({
          email: credentials.email as string,
          password: credentials.password as string,
        });

        if (error || !data?.user) {
          throw new Error("Email ou senha inválidos");
        }

        // Buscar perfil completo (incluindo is_admin)
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, email, name, image, is_admin")
          .eq("id", data.user.id)
          .single();

        if (profileError || !profile) {
          throw new Error("Perfil não encontrado");
        }

        // Retornar user object (será passado para callbacks)
        return {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          image: profile.image,
          isAdmin: profile.is_admin ?? false,
        };
      },
    }),

    // (Opcional) OAuth: Google
    // GoogleProvider({
    //   clientId: process.env.AUTH_GOOGLE_ID,
    //   clientSecret: process.env.AUTH_GOOGLE_SECRET,
    // }),

    // (Opcional) OAuth: GitHub
    // GitHubProvider({
    //   clientId: process.env.AUTH_GITHUB_ID,
    //   clientSecret: process.env.AUTH_GITHUB_SECRET,
    // }),
  ],

  // 3. Callbacks (hooks do Auth.js)
  callbacks: {
    // Called quando usuario faz signin
    async signIn({ user, profile }) {
      // Validações adicionais se necessário
      // (ex: usuário está ativo? está em whitelist?)
      return true;
    },

    // Called quando criar JWT (server-side)
    async jwt({ token, user }) {
      // user existe apenas no primeiro signin
      if (user) {
        token.id = user.id;
        token.isAdmin = user.isAdmin;
      }
      return token;
    },

    // Called quando buscar sessão (server-side)
    async session({ session, token }) {
      // Copiar fields do JWT para session
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = token.isAdmin as boolean;
      }
      return session;
    },

    // Called em redirect (ex: após signin)
    async redirect({ url, baseUrl }) {
      // Redirecionar para URL relativa ou home
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl + "/home";
    },
  },

  // 4. Configuração de Session
  session: {
    strategy: "jwt", // ou "database" se quiser sessions em DB
    maxAge: 30 * 24 * 60 * 60, // 30 dias
    updateAge: 24 * 60 * 60, // Refresh a cada 24h
  },

  // 5. JWT
  jwt: {
    secret: process.env.AUTH_SECRET,
    maxAge: 30 * 24 * 60 * 60, // Deve = session.maxAge
  },

  // 6. Events (logging)
  events: {
    async signIn(message) {
      console.log(`[AUTH] User signed in: ${message.user?.email}`);
    },
    async signOut(message) {
      console.log(`[AUTH] User signed out`);
    },
    async error(message) {
      console.error(`[AUTH] Error: ${message.error}`);
    },
  },

  // 7. Debug
  debug: process.env.NODE_ENV === "development",
};
```

---

### auth.ts - Exported Functions

```typescript
// src/auth.ts
import NextAuth from "@auth/nextjs";
import { authConfig } from "@/auth.config";

// Exports para usar em server components, server actions, route handlers
export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
```

---

### API Routes

```typescript
// src/app/api/auth/[...auth]/route.ts
import { handlers } from "@/auth";

// Reexportar handlers (GET, POST, etc)
export const { GET, POST } = handlers;
```

---

## Parte 3: Componentes & Páginas

### Login Page (Refatorada)

```typescript
// src/app/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "@/auth"; // ⚠️ Import: não é useAuth
import { Logo } from "@/components/ui/logo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // ✨ Auth.js: usar signIn() do provider
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false, // Não redirecionar automaticamente
      });

      if (result?.error) {
        setError("Email ou senha inválidos");
      } else if (result?.ok) {
        // Sucesso: redirecionar manualmente
        router.push("/home");
      }
    } catch (err) {
      setError("Erro ao fazer login. Tente novamente.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/20 p-md">
      <div className="w-full max-w-md p-xl bg-card border border-border/40 rounded-2xl shadow-xl">
        <div className="flex flex-col items-center gap-xl mb-xl">
          <Logo variant="symbol" theme="color" className="h-12 w-auto" />
          <h1 className="text-24 font-bold">Acesso à Comunidade</h1>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-md">
          {error && (
            <div className="p-3 text-14 text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label className="text-14 font-semibold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full mt-2 px-3 py-2 border rounded-lg bg-background focus:ring-2 ring-ring"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="text-14 font-semibold">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full mt-2 px-3 py-2 border rounded-lg bg-background focus:ring-2 ring-ring"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
```

---

### Session Provider Wrapper

```typescript
// src/components/auth/session-provider.tsx
"use client";

import { SessionProvider } from "@auth/react";
import { ReactNode } from "react";

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
```

---

### Logout Button

```typescript
// src/components/auth/logout-button.tsx
"use client";

import { signOut } from "@auth/react";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  return (
    <button
      onClick={() =>
        signOut({
          redirect: true,
          redirectTo: "/login",
        })
      }
      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted rounded-lg transition-colors"
    >
      <LogOut className="w-4 h-4" />
      Sair
    </button>
  );
}
```

---

### useSession Hook (Client-side)

```typescript
// src/lib/auth/client.ts - Novo arquivo
"use client";

import { useSession } from "@auth/react";
import { useCallback } from "react";

// Hook customizado que reemplazza useAuth()
export function useAuth() {
  const { data: session, status } = useSession();

  return {
    user: session?.user || null,
    session: session,
    isAdmin: session?.user?.isAdmin ?? false,
    isAuthenticated: status === "authenticated",
    isLoading: status === "loading",
    isInitialized: status !== "loading",
  };
}

// Exemplo de uso:
// const { user, isAdmin, isAuthenticated } = useAuth();
```

---

### auth() Server-side Helper

```typescript
// src/lib/auth/server.ts - Novo arquivo
import { auth } from "@/auth";

// Chamar em Server Components ou Server Actions
export async function getServerSession() {
  return await auth();
}

// Proteger rotas (middleware)
export async function requireAuth() {
  const session = await auth();
  if (!session) {
    throw new Error("Não autenticado");
  }
  return session;
}

// Proteger rotas admin
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    throw new Error("Acesso negado");
  }
  return session;
}

// Exemplo de uso em Server Action:
// "use server"
// export async function deletePost(postId: string) {
//   const session = await requireAuth();
//   // Deletar post
// }
```

---

## Parte 4: Migrations de Código

### Migration 1: Atualizar componentes que usam useAuth()

**ANTES (Supabase):**
```typescript
"use client";
import { useAuth } from "@/providers/auth-provider";

export function Dashboard() {
  const { user, isAdmin, isLoading } = useAuth();

  if (isLoading) return <Skeleton />;

  return <div>Hello {user?.email}</div>;
}
```

**DEPOIS (Auth.js):**
```typescript
"use client";
import { useAuth } from "@/lib/auth/client"; // ✨ Novo import

export function Dashboard() {
  const { user, isAdmin, isLoading } = useAuth(); // ✨ Mesmo hook!
  
  if (isLoading) return <Skeleton />;

  return <div>Hello {user?.email}</div>;
}
```

**✅ Compatibilidade mantida com wrapper hook!**

---

### Migration 2: Atualizar Server Actions

**ANTES (Supabase):**
```typescript
// src/app/posts/actions.ts
"use server";
import { supabase } from "@/lib/supabase/client";

export async function deletePost(postId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // Delete post...
}
```

**DEPOIS (Auth.js):**
```typescript
// src/app/posts/actions.ts
"use server";
import { auth } from "@/auth";

export async function deletePost(postId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Not authenticated");

  // Delete post...
}
```

---

### Migration 3: Atualizar RLS Queries

**ANTES (Supabase):**
```typescript
const { data: { user } } = await supabase.auth.getUser();

const { data: posts } = await supabase
  .from("posts")
  .select("*")
  .eq("user_id", user.id);
```

**DEPOIS (Auth.js):**
```typescript
const session = await auth();

const { data: posts } = await supabase
  .from("posts")
  .select("*")
  .eq("user_id", session.user.id); // ✨ Mesmo pattern, session.user

// OU usar RLS que já está configurado
// As RLS policies de Supabase continuam funcionando!
```

---

### Migration 4: Atualizar Password Change

**ANTES (Supabase):**
```typescript
// src/app/configuracoes/page.tsx
const { error } = await supabase.auth.updateUser({ password: newPassword });
```

**DEPOIS (Auth.js):** Requer implementação customizada via API

```typescript
// src/app/api/auth/change-password/route.ts
import { auth } from "@/auth";
import { supabase } from "@/lib/supabase/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { oldPassword, newPassword } = await request.json();

  // Validar senha antiga
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: session.user.email!,
    password: oldPassword,
  });

  if (authError) {
    return Response.json({ error: "Senha atual incorreta" }, { status: 400 });
  }

  // Atualizar senha (use Supabase admin API ou custom)
  // ...

  return Response.json({ ok: true });
}
```

---

### Migration 5: Atualizar root layout.tsx

**ANTES:**
```typescript
// src/app/layout.tsx
import { AuthProvider } from "@/providers/auth-provider";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
```

**DEPOIS:**
```typescript
// src/app/layout.tsx
import { AuthSessionProvider } from "@/components/auth/session-provider";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AuthSessionProvider>
          {children}
        </AuthSessionProvider>
      </body>
    </html>
  );
}
```

---

## Parte 5: Testes & Validação

### Test 1: Login básico

```typescript
// __tests__/auth.login.test.ts
describe("Login Flow", () => {
  it("should login with valid credentials", async () => {
    const session = await auth();
    expect(session).toBeNull(); // Before login

    // Simulate login...
    // expect(session.user.email).toBe("test@example.com");
  });

  it("should reject invalid credentials", async () => {
    // Test...
  });

  it("should set isAdmin correctly", async () => {
    // Test admin flag...
  });
});
```

### Test 2: Protected Routes

```typescript
// __tests__/protected-routes.test.ts
it("should redirect unauthenticated users to /login", async () => {
  // Test middleware...
});

it("should allow authenticated users to /home", async () => {
  // Test...
});

it("should reject non-admin users from /admin", async () => {
  // Test...
});
```

---

## Parte 6: Env Variables

```bash
# .env.local

# ⚠️ CRÍTICO: Gerar com: openssl rand -base64 32
AUTH_SECRET=your-secret-here-32-characters-minimum

# Supabase (para DB queries apenas)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# (Opcional) OAuth
AUTH_GOOGLE_ID=your-google-id
AUTH_GOOGLE_SECRET=your-google-secret

AUTH_GITHUB_ID=your-github-id
AUTH_GITHUB_SECRET=your-github-secret
```

---

## ⚠️ Armadilhas Comuns

### Armadilha 1: Misturar Supabase Auth com Auth.js
```typescript
// ❌ ERRADO
import { supabase } from "@/lib/supabase/client";
const { data: { user } } = await supabase.auth.getUser();
// + usando Auth.js simultaneamente = CONFLITO

// ✅ CERTO
import { auth } from "@/auth";
const session = await auth();
```

### Armadilha 2: useSession() em Server Component
```typescript
// ❌ ERRADO - useSession é client-side
export default function ProfilePage() {
  const { data: session } = useSession(); // ❌ Erro!
}

// ✅ CERTO
export default async function ProfilePage() {
  const session = await auth(); // ✅ Server-side
}
```

### Armadilha 3: Esquecer SessionProvider
```typescript
// ❌ ERRADO - SessionProvider não foi adicionado
// useSession() vai retornar null sempre

// ✅ CERTO
<AuthSessionProvider>
  {children}
</AuthSessionProvider>
```

### Armadilha 4: Admin check no client-side
```typescript
// ❌ INSEGURO - User pode spoof isAdmin no client
if (session?.user?.isAdmin) {
  // Mostrar botão delete
}

// ✅ SEGURO - Validar no server
export async function deletePost(postId) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    throw new Error("Unauthorized");
  }
}
```

---

## 🎯 Checklist Final

- [ ] `npm install @auth/core @auth/nextjs` ✅
- [ ] `auth.config.ts` criado com Credentials provider
- [ ] `auth.ts` com handlers exportados
- [ ] `/api/auth/[...auth]/route.ts` criado
- [ ] Root layout.tsx com SessionProvider
- [ ] Login page refatorada
- [ ] `useAuth()` hook customizado criado
- [ ] 5 arquivos top-priority migrados
- [ ] Testes passando
- [ ] No console errors/warnings
- [ ] Deploy em staging

---

**Próximo:** Começar com Phase 1 - Setup Local
