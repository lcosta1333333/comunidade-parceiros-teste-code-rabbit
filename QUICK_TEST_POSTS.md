# ⚡ Quick Start: Adicionar Posts de Teste

## 🚀 TL;DR - Comando Rápido

Copie e cole isto no **Supabase SQL Editor**:

```sql
-- Criar perfil (se não existir)
INSERT INTO public.profiles (id, name, avatar_url, created_at, updated_at)
SELECT auth.uid(), 'User Test', 'https://api.dicebear.com/7.x/avataaars/svg?seed=test', now(), now()
WHERE NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
ON CONFLICT DO NOTHING;

-- Inserir 3 posts de teste com engagement
INSERT INTO public.posts (id, title, author_id, author_name, content, is_published, created_at, updated_at)
VALUES
(
  'post-' || gen_random_uuid()::text,
  '🎯 Dica: Como Aumentar Engagement',
  auth.uid(),
  'User Test',
  '# Dica Prática\n\n1. Postar em horários certos\n2. Usar chamadas para ação\n3. Responder rápido\n\nQual é sua melhor dica?',
  true,
  now() - interval '2 days',
  now()
),
(
  'post-' || gen_random_uuid()::text,
  '📈 Case: Meu Primeiro Produto Digital',
  auth.uid(),
  'User Test',
  '# Case de Sucesso\n\nCriei um produto em 2 semanas e vendi para 15 pessoas.\n\n**Resultado:** $450 em receita\n\nVocê quer começar um projeto digital também?',
  true,
  now() - interval '1 day',
  now()
),
(
  'post-' || gen_random_uuid()::text,
  '⚡ Ferramenta: ChatGPT Plugin',
  auth.uid(),
  'User Test',
  '# Descobri uma Ferramenta Incrível\n\n**O que é:** Um plugin que usa ChatGPT para gerar conteúdo\n\n**Preço:** $29/mês\n\n**Link:** www.exemplo.com/ferramentas',
  true,
  now() - interval '12 hours',
  now()
);

-- Adicionar likes aos posts para criar engagement
WITH posts_ids AS (
  SELECT id FROM public.posts 
  WHERE author_id = auth.uid() 
  ORDER BY created_at DESC 
  LIMIT 3
)
INSERT INTO public.likes (id, post_id, user_id, created_at)
SELECT gen_random_uuid(), p.id, auth.uid(), now()
FROM posts_ids p, generate_series(1, 5);

-- Adicionar comentários
WITH posts_ids AS (
  SELECT id FROM public.posts 
  WHERE author_id = auth.uid() 
  ORDER BY created_at DESC 
  LIMIT 1
)
INSERT INTO public.comments (id, post_id, body, author_id, author_name, created_at)
VALUES
(gen_random_uuid(), (SELECT id FROM posts_ids LIMIT 1), 'Excelente dica!', auth.uid(), 'User Test', now()),
(gen_random_uuid(), (SELECT id FROM posts_ids LIMIT 1), 'Muito útil!', auth.uid(), 'User Test', now());

-- Verificar posts criados
SELECT 
  p.title,
  p.created_at,
  (SELECT COUNT(*) FROM public.likes l WHERE l.post_id = p.id) as likes,
  (SELECT COUNT(*) FROM public.comments c WHERE c.post_id = p.id) as comments
FROM public.posts p
WHERE p.author_id = auth.uid()
ORDER BY p.created_at DESC
LIMIT 10;
```

## 📋 Passo a Passo

1. **Abra o Supabase Dashboard**
   - https://supabase.com/dashboard

2. **Clique em "SQL Editor"**
   - Selecione seu projeto
   - Clique "New Query"

3. **Cole o Script Acima**
   - Ctrl+A para selecionar tudo
   - Ctrl+V para colar
   - Clique "Run"

4. **Veja o Resultado**
   - Terminal mostra os posts criados
   - Você deve ver algo como:

```
title                              created_at              likes  comments
────────────────────────────────────────────────────────────────────────
⚡ Ferramenta: ChatGPT Plugin      2024-05-20 14:30:00     5      0
📈 Case: Meu Primeiro Produto     2024-05-19 14:30:00     5      2
🎯 Dica: Como Aumentar Engagement 2024-05-18 14:30:00     5      2
```

5. **Vá para Home e Veja**
   - http://localhost:3005/home
   - Role até "Destaques da Comunidade"
   - Seus 3 posts devem aparecer! 🎉

---

## 🧮 Engagement Score Esperado

| Post | Likes | Comments | Score | Bonus |
|------|-------|----------|-------|-------|
| Plugin (12h atrás) | 5 | 0 | 5 | +10% (novo) = **5.5** |
| Case (1 dia) | 5 | 2 | 5 + 3 = 8 | = **8** |
| Dica (2 dias) | 5 | 2 | 5 + 3 = 8 | = **8** |

**Fórmula:** `likes + (comments × 1.5) + (shares × 2)`

**Resultado esperado:** Os 3 aparecem em "Destaques da Comunidade" ✅

---

## 🎨 Personalize

### Quer mudar os posts?

```sql
-- Trocar título
'🎯 Dica: Como Aumentar Engagement',

-- Trocar conteúdo (use \n para quebra de linha)
'# Título\n\nPrimeiro parágrafo\n\nSegundo parágrafo',

-- Trocar data (deixe como está ou mude)
now() - interval '2 days',  -- 2 dias atrás
now() - interval '1 day',   -- 1 dia atrás
now() - interval '12 hours', -- 12 horas atrás
```

### Quer mais/menos posts?

Copie o bloco `VALUES` e adicione mais:

```sql
-- Adiciona um 4º post
(
  'post-' || gen_random_uuid()::text,
  '🔥 Novo Post',
  auth.uid(),
  'User Test',
  '# Conteúdo do post',
  true,
  now() - interval '3 days',
  now()
),
```

---

## ✅ Checklist

- [ ] Copiei o SQL
- [ ] Fui para Supabase Dashboard
- [ ] Abri SQL Editor
- [ ] Colei e rodei o script
- [ ] Vi os posts na tabela de resultado
- [ ] Fui para http://localhost:3005/home
- [ ] Vi "Destaques da Comunidade" com os posts

---

## 🐛 Se Não Funcionar

### Posts não aparecem em Destaques

Verifique:
```sql
-- Ver posts criados
SELECT id, title, author_id, is_published, deleted_at, archived_at, created_at
FROM public.posts
WHERE author_id = auth.uid()
LIMIT 5;
```

Certifique-se que:
- ✅ `is_published = true`
- ✅ `deleted_at = null`
- ✅ `archived_at = null`
- ✅ `created_at` está nos últimos 7 dias

### Erro: "user does not exist"
- Login no app primeiro
- Execute o script novamente

### Erro: "ON CONFLICT not supported"
- Remova `ON CONFLICT DO NOTHING` se não funcionar
- Ou use o script completo em `POPULATE_TEST_DATA.md`

---

## 🧹 Limpar Dados

Se quiser remover os posts de teste:

```sql
-- Deletar todos os posts deste usuário
DELETE FROM public.posts 
WHERE author_id = auth.uid() 
  AND title LIKE '🎯%' OR title LIKE '📈%' OR title LIKE '⚡%';
```

---

**Pronto? Agora copie o SQL acima e veja a magia! ✨**
