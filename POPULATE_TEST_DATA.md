# Como Popular Posts de Teste

## ⚠️ APENAS PARA DESENVOLVIMENTO

Este script popula posts de teste para você visualizar a feature "Destaques da Comunidade" em funcionamento.

---

## 📋 Pré-requisitos

1. ✅ Estar logado no seu ambiente local
2. ✅ Ter acesso ao Supabase Dashboard
3. ✅ Conhecer seu User ID (ou copiar de um usuário existente)

---

## 🚀 Como Executar

### Opção 1: Via Supabase Dashboard (Recomendado)

1. **Abra o Supabase Dashboard**
   - Vá para: https://supabase.com/dashboard
   - Selecione seu projeto

2. **Navegue para SQL Editor**
   - Clique em "SQL Editor" no menu esquerdo
   - Clique em "New Query"

3. **Copie o Script**
   - Abra o arquivo: `scripts/populate-test-posts.sql`
   - Copie TODO o conteúdo

4. **Cole no Supabase**
   - Cole o script na query editor
   - **Importante:** O script usa `auth.uid()` automaticamente (seu User ID logado)
   - Clique em "Run"

5. **Verifique o Resultado**
   - O script mostra os posts criados e o engagement score
   - Você deve ver algo como:

```
✅ 5 posts criados
✅ Likes e comments adicionados
✅ Engagement scores calculados
```

### Opção 2: Via psql (linha de comando)

```bash
# Conectar ao Supabase via psql
psql "postgresql://postgres:[senha]@[host].supabase.co:5432/postgres"

# Executar o script
\i scripts/populate-test-posts.sql

# Sair
\q
```

### Opção 3: Via CLI do Supabase

```bash
# Se você tiver a CLI instalada
supabase db push

# Depois executar
supabase db execute -f scripts/populate-test-posts.sql
```

---

## 📊 O Que é Criado

### 5 Posts de Teste

| # | Título | Data | Likes | Comments | Score | Status |
|---|--------|------|-------|----------|-------|--------|
| 1 | Dica: Aumentar Engagement | -3 dias | 5 | 1 | **11.5** | 🎯 Destaque |
| 2 | Case de Sucesso | -2 dias | 3 | 2 | **8** | 🎯 Destaque |
| 3 | ChatGPT Plugin | -1 dia | 2 | 0 | **2** | 🎯 Destaque (boost) |
| 4 | Dúvida: YouTube | -5 dias | 0 | 0 | 0 | - |
| 5 | Reflexão: Fracasso | -6 dias | 0 | 0 | 0 | - |

**Engagement Score = likes + (comments × 1.5) + (shares × 2)**

### Profile

Um profile é criado automaticamente com seu User ID:
- **Nome:** User Test
- **Avatar:** Dicebear (gerado automaticamente)

---

## ✅ Como Verificar

### Via Dashboard Home

1. Acesse: http://localhost:3005/home
2. Procure a seção "Destaques da Comunidade"
3. Você deve ver os 3 posts com maior engagement:
   - Post 1: Dica (score 11.5)
   - Post 2: Case (score 8)
   - Post 3: Plugin (score 2 com boost)

### Via Supabase Dashboard

```sql
-- Ver todos os posts criados
SELECT * FROM posts WHERE author_id = auth.uid();

-- Ver engagement de cada post
SELECT
  p.title,
  (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes,
  (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments,
  (SELECT COUNT(*) FROM shares WHERE post_id = p.id) as shares
FROM posts p
WHERE p.author_id = auth.uid();
```

---

## 🔄 Como Limpar (Deletar Dados de Teste)

Se quiser remover todos os posts de teste:

```sql
-- ⚠️ CUIDADO: Isto deletará TODOS os seus posts
DELETE FROM posts WHERE author_id = auth.uid();

-- Ou apenas os de teste
DELETE FROM posts 
WHERE author_id = auth.uid() 
  AND title IN (
    'Dica: Como Aumentar Engagement no Feed',
    'Case de Sucesso: Meu Primeiro Produto Digital',
    'Ferramenta Nova: ChatGPT Plugin para Marketing',
    'Dúvida: Como Estruturar Conteúdo Para YouTube?',
    'Reflexão: Por Que Falhei no Meu Primeiro Negócio'
  );
```

---

## 🧪 Testes Manuais

### Teste 1: Ver Destaques
- ✅ Vá para /home
- ✅ Procure "Destaques da Comunidade"
- ✅ Devem aparecer 3 posts com maior engagement

### Teste 2: Clicar em Destaque
- ✅ Clique em um post destaque
- ✅ Modal deve abrir em /comunidade?openPostId=...
- ✅ Post deve carregar com título, conteúdo, likes

### Teste 3: Dar Like
- ✅ Clique no ❤️ em um destaque
- ✅ Contador deve incrementar
- ✅ Coração deve ficar vermelho

### Teste 4: Deletar Post
- ✅ Abra um post no modal
- ✅ Clique em "..." > "Deletar"
- ✅ Post deve sumir dos destaques

### Teste 5: Verificar Engagement
- ✅ Posts mais antigos não devem aparecer nos destaques
- ✅ Novo post (< 24h) com menos engagement pode ser destaque (boost 10%)

---

## 📝 Notas

- O script usa `auth.uid()` - funciona com o usuário logado automaticamente
- Posts são criados com `is_published = true` já
- Datas são relativas (agora - X dias)
- Dados de teste são completamente separados do seu banco de dados real
- Execute o script quantas vezes quiser - usa `ON CONFLICT DO NOTHING` para evitar duplicatas

---

## 🆘 Problemas Comuns

### "Erro: relation 'profiles' does not exist"
- A tabela `profiles` não foi criada
- Solução: Rode as migrations do Supabase primeira (`supabase migration up`)

### "Erro: Cannot find user"
- O `auth.uid()` retornou NULL (você não está logado)
- Solução: Faça login no app primeiro, depois execute o script

### "Posts não aparecem em Destaques"
- Verifique se posts estão com `is_published = true`
- Verifique se `deleted_at` e `archived_at` são NULL
- Cheque se estão na janela de 7 dias
- Abra F12 (DevTools) e veja se há erros no console

### "Engagement score está errado"
- Fórmula: `likes + (comments * 1.5) + (shares * 2)`
- Posts < 24h ganham boost de 10%
- Ex: 5 likes + 2 comments = 5 + (2×1.5) = 8 pontos

---

## 💡 Dicas

1. **Modifique o script:** Sinta-se livre para alterar títulos, conteúdo, datas
2. **Adicione mais dados:** Copie/cole blocos de INSERT para criar mais posts
3. **Teste edge cases:** Delete alguns posts, archive outros, veja o comportamento
4. **Simule engagement:** Adicione mais likes/comments manualmente para testar ranking

---

**Pronto? Agora vá para http://localhost:3005/home e veja a magic! 🚀**
