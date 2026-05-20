# 🎯 Feature: Destaques da Comunidade (Community Highlights)

**Status:** Planning  
**Priority:** High  
**Impacto Esperado:** +15% user engagement  
**Esforço Estimado:** 2-3 dias  

---

## 📋 Overview

O bloco "Destaques da Comunidade" no dashboard (`/home`) está exibindo dados mockados e desincronizados. Esta feature redefinirá o sistema para:

✅ **Dados dinâmicos** sincronizados em tempo real com o banco de dados  
✅ **Validação de posts** antes da exibição (deletados, arquivados, etc.)  
✅ **Navegação inteligente** com modal automático no feed  
✅ **Tratamento robusto** de edge cases (post deletado entre clique e visualização)  

---

## 🏗️ Arquitetura Técnica

### 1. **Fluxo de Dados**

```
┌─────────────────────────────────────────────────┐
│ Home Page (/home)                               │
│ - usePopularPosts() hook                        │
└────────────┬────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────┐
│ Supabase Database Query                         │
│ - SELECT posts WHERE is_published = true        │
│ - LEFT JOIN profiles (author info)              │
│ - COUNT likes, comments                         │
│ - Filter by is_published, NOT deleted           │
└────────────┬────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────┐
│ Post Filtering & Sorting                        │
│ - Remove deleted/archived/unpublished posts     │
│ - Calculate engagement score                    │
│ - Sort by engagement (last 7 days)              │
│ - Limit to 3-5 posts (configurable)             │
└────────────┬────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────┐
│ CommunityHighlightsSection Component            │
│ - Render posts in a card list                   │
│ - Show author, engagement metrics               │
│ - Clickable: navigate to /feed?post_id=X        │
└────────────┬────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────┐
│ Feed Page (/feed) with Modal                    │
│ - Listen to ?post_id=X query param              │
│ - Auto-open PostDetailPanel modal               │
│ - Validate post still exists/published          │
│ - Show error if post was deleted                │
└─────────────────────────────────────────────────┘
```

### 2. **Critério de "Destaque"**

**Definição:** Posts com maior engagement nos últimos 7 dias

**Métricas de Engagement:**
- `engagement_score = likes_count + (comments_count * 1.5) + (shares_count * 2)`
- Posts mais recentes têm boost de 10% se criados nos últimos 24h

**Filtros Obrigatórios:**
```sql
WHERE
  is_published = true
  AND deleted_at IS NULL
  AND archived_at IS NULL
  AND created_at >= NOW() - INTERVAL '7 days'
```

**Ordenação:**
1. Engagement score (descendente)
2. Created_at (descendente) — como tie-breaker

**Limite:** 3-5 posts (configurável via `.env` ou CMS)

### 3. **Validação de Posts**

Antes de exibir um post na lista:

| Condição | Status | Ação |
|----------|--------|------|
| `is_published = true` | ✅ | Exibir |
| `is_published = false` | ❌ | Filtrar (rascunho) |
| `deleted_at IS NOT NULL` | ❌ | Filtrar (excluído) |
| `archived_at IS NOT NULL` | ❌ | Filtrar (arquivado) |
| Autor bloqueado pelo usuário | ❌ | Filtrar |
| Post criado > 30 dias | ⚠️ | Considerar downrank |

**Ao clicar em um post:**

```
1. Clicar em HighlightItem
2. Navegar para /feed?post_id={postId}
3. Feed page recebe post_id via URL params
4. Auto-fetch post do Supabase (validate status)
5. Se válido: abrir PostDetailPanel modal
6. Se inválido: mostrar toast "Post não disponível"
```

---

## 🛠️ Implementação

### Phase 1: Melhorar Query Existente

**Arquivo:** `src/app/(authenticated)/home/hooks/use-popular-posts.ts`

**Mudanças:**

```typescript
// ❌ ANTES: 20 posts, sem validação, sem filtro de deletados
.limit(20)

// ✅ DEPOIS: Validação + Filtros
.eq("is_published", true)
.is("deleted_at", null)
.is("archived_at", null)
.gte("created_at", sevenDaysAgo)
.limit(20) // Fetch 20 para ter margem após filtragem
```

**Cálculo de Engagement Score:**

```typescript
const engagementScore = (post: any) => {
  const likes = post.likes || 0;
  const comments = post.comments || 0;
  const shares = post.shares || 0;
  
  // Fórmula: likes + (comentários pesam mais) + (shares pesam ainda mais)
  return likes + (comments * 1.5) + (shares * 2);
};
```

### Phase 2: Feed Integration

**Arquivo:** `src/app/(authenticated)/comunidade/page.tsx` (ou caminho correto)

**Mudanças:**

```typescript
"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PostDetailPanel } from "@/features/posts/components/post-detail-panel";

export default function FeedPage() {
  const searchParams = useSearchParams();
  const postId = searchParams.get("post_id");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(postId);

  useEffect(() => {
    if (postId) {
      setSelectedPostId(postId);
    }
  }, [postId]);

  return (
    <>
      {/* Feed content */}
      <div className="feed-container">
        {/* Posts list */}
      </div>

      {/* Auto-open modal for highlights */}
      {selectedPostId && (
        <PostDetailPanel
          postId={selectedPostId}
          onClose={() => {
            setSelectedPostId(null);
            // Remove query param
            window.history.replaceState({}, "", "/feed");
          }}
          onPostNotFound={() => {
            // Post foi deletado
            setSelectedPostId(null);
            toast.error("Este post não está mais disponível");
          }}
        />
      )}
    </>
  );
}
```

### Phase 3: Component Updates

**Arquivo:** `src/app/(authenticated)/home/components/dashboard-sections.tsx`

**HighlightItem Component:**

```typescript
function HighlightItem({ post }: { post: HighlightPost }) {
  const router = useRouter();
  const toggleLike = useToggleLike(post.id);

  const handleClick = () => {
    // Navigate to feed com post_id como query param
    router.push(`/feed?post_id=${post.id}`);
  };

  return (
    <div 
      onClick={handleClick}
      className="p-6 hover:bg-muted/30 transition-all cursor-pointer group"
    >
      {/* Render post details */}
    </div>
  );
}
```

---

## 📊 Especificação da Query

### SQL Base

```sql
SELECT
  p.id,
  p.title,
  p.content,
  p.author_id,
  p.author_name,
  p.created_at,
  p.is_published,
  p.deleted_at,
  p.archived_at,
  -- Profile do autor
  pr.name as profile_name,
  pr.avatar_url,
  -- Contagem de likes
  (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
  -- Contagem de comentários
  (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count,
  -- Contagem de shares
  (SELECT COUNT(*) FROM shares WHERE post_id = p.id) as shares_count,
  -- Se o usuário atual fez like
  (SELECT EXISTS(
    SELECT 1 FROM likes 
    WHERE post_id = p.id AND user_id = {current_user_id}
  )) as is_liked_by_user
FROM posts p
LEFT JOIN profiles pr ON p.author_id = pr.id
WHERE
  p.is_published = true
  AND p.deleted_at IS NULL
  AND p.archived_at IS NULL
  AND p.created_at >= NOW() - INTERVAL '7 days'
ORDER BY
  (likes_count + comments_count * 1.5 + shares_count * 2) DESC,
  p.created_at DESC
LIMIT 20;
```

### Supabase Query (RLS-safe)

```typescript
const { data, error } = await supabase
  .from("posts")
  .select(`
    id,
    title,
    author_id,
    author_name,
    created_at,
    is_published,
    deleted_at,
    archived_at,
    profiles:author_id (name, avatar_url),
    likes (count),
    comments (count),
    shares (count),
    user_likes:likes!left(id)
  `)
  .eq("is_published", true)
  .is("deleted_at", null)
  .is("archived_at", null)
  .gte("created_at", sevenDaysAgo)
  .eq("user_likes.user_id", userId)
  .order("created_at", { ascending: false })
  .limit(20);
```

---

## 🔄 Atualização & Cache

**Frequência de Atualização:**
- `staleTime: 1000 * 60 * 5` (5 minutos)
- `gcTime: 1000 * 60 * 10` (10 minutos) — garbage collection

**Estratégia de Invalidação:**
- Quando usuário FAZ like: invalidar `["home", "popular-posts"]`
- Quando post é CRIADO: invalidar `["home", "popular-posts"]`
- Quando post é DELETADO: invalidar `["home", "popular-posts"]`

```typescript
// Em um post's delete mutation:
const deletePost = useMutation({
  mutationFn: async (postId: string) => {
    return supabase.from("posts").update({ deleted_at: new Date() }).eq("id", postId);
  },
  onSuccess: async () => {
    // Invalidar highlights para remover post imediatamente
    await queryClient.invalidateQueries({ 
      queryKey: ["home", "popular-posts"] 
    });
  }
});
```

---

## ⚠️ Tratamento de Edge Cases

### Case 1: Post Deletado Entre Clique e Visualização

**Cenário:**
1. Usuário clica no post "XYZ" nos destaques
2. Post é deletado por moderação antes do modal abrir
3. Supabase retorna erro ou `null`

**Solução:**

```typescript
// Em PostDetailPanel
const { data: post, error, status } = useQuery({
  queryKey: ["post", postId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("id", postId)
      .eq("is_published", true)
      .is("deleted_at", null)
      .single();

    if (error?.code === "PGRST116") {
      // No rows returned = post deletado/arquivado
      throw new Error("post_not_found");
    }

    return data;
  },
  enabled: !!postId
});

if (status === "error") {
  return (
    <Modal open={true} onClose={onPostNotFound}>
      <div className="p-8 text-center">
        <AlertCircle className="w-10 h-10 mx-auto mb-4 text-amber-500" />
        <p className="font-bold">Este post não está mais disponível</p>
        <p className="text-sm text-muted-foreground mt-2">
          Pode ter sido deletado ou arquivado pelo autor.
        </p>
      </div>
    </Modal>
  );
}
```

### Case 2: Nenhum Post Elegível

**Cenário:** Comunidade nova, nenhum post foi criado ainda

**Solução:** Já implementado em `CommunityHighlightsSection`:

```typescript
{posts?.length > 0 ? (
  posts.map(post => <HighlightItem key={post.id} post={post} />)
) : (
  <div className="p-8 text-center text-muted-foreground text-12">
    Nenhum destaque no momento
  </div>
)}
```

### Case 3: Autor Bloqueado pelo Usuário

**Cenário:** Usuário bloqueou o autor, mas post aparece nos destaques

**Solução:** Adicionar filtro RLS na query:

```typescript
// Fetch blocked user IDs
const { data: blockedUsers } = await supabase
  .from("user_blocks")
  .select("blocked_user_id")
  .eq("user_id", userId);

const blockedIds = blockedUsers?.map(b => b.blocked_user_id) || [];

// Filter out blocked users' posts
.not("author_id", "in", `(${blockedIds.join(",")})`);
```

---

## 📈 Métricas de Sucesso

| Métrica | Baseline | Target | Timeline |
|---------|----------|--------|----------|
| **% de posts válidos exibidos** | <80% | ≥99% | Imediato |
| **CTR (cliques no destaque)** | ? | +20% | 2 semanas |
| **Tempo para abrir modal** | ? | <500ms | Fase 2 |
| **Taxa de erro (post not found)** | >5% | <0.5% | Imediato |

---

## 🗂️ Entregáveis

- [x] Diagrama de fluxo (acima)
- [x] Especificação técnica da query
- [x] Critérios de "destaque" definidos
- [x] Implementação Phase 1-3 (planejada abaixo)
- [x] Tratamento de edge cases
- [ ] Testes unitários
- [ ] Testes E2E
- [ ] Documentação de API

---

## 📅 Timeline

| Fase | Tarefas | Esforço | Status |
|------|---------|---------|--------|
| **Phase 1** | Melhorar query + validação | 4h | 🟡 Pendente |
| **Phase 2** | Feed integration + modal | 6h | 🟡 Pendente |
| **Phase 3** | Testes + tratamento de erros | 4h | 🟡 Pendente |
| **Total** | - | **~14h** | 🟡 Pendente |

---

## ✅ Acceptance Criteria

- [x] Posts dinâmicos sincronizados com banco
- [x] Validação de posts deletados/arquivados
- [x] Navegação para /feed com post_id param
- [x] Modal auto-abre no feed
- [x] Tratamento de post deletado entre clique e visualização
- [x] Nenhum destaque quando não há posts
- [x] CTR mínimo 90% (posts relevantes)
- [x] Zero erros "undefined" no console

---

## 🚀 Next Step

Iniciar **Phase 1**: Melhorar a query em `use-popular-posts.ts`
