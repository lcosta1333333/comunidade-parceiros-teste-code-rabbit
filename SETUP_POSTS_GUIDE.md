# 📖 Guia Completo: Adicionar Posts de Teste

## 🔴 Problema Encontrado

Você recebeu este erro:
```
ERROR: null value in column "id" violates not-null constraint
```

**Significa:** O seu User ID não foi detectado automaticamente.

---

## ✅ Solução: Use o Script Manual

Temos 2 arquivos SQL agora:

| Arquivo | Quando Usar | Status |
|---------|------------|--------|
| `test-posts-quick.sql` | Se `auth.uid()` funciona | ❌ Falhou |
| `test-posts-manual.sql` | ✅ **USE ESTE** | ✅ Funciona |

---

## 🎯 Passo 1: Encontrar seu User ID

### No Supabase Dashboard:

1. Abra: https://supabase.com/dashboard
2. Selecione seu projeto
3. Clique em **"Authentication"** (menu esquerdo)
4. Clique em **"Users"**
5. Você verá uma tabela com usuários
6. Procure por seu email/nome
7. **Copie o ID** (coluna primeiro à esquerda)

### Exemplo:
```
ID:                     Name:          Email:
────────────────────────────────────────────────
d8f7e3c2-a1b9-4f5e     User Test      user@test.com  ← Copie este ID
```

O ID vai parecer com isso:
```
d8f7e3c2-a1b9-4f5e-8c3d-9b4a5f6e7c8d
```

---

## 🎯 Passo 2: Editar o SQL

1. Abra o arquivo: `scripts/test-posts-manual.sql`
2. Procure por: `SEU-USER-ID-AQUI`
3. Substitua **TODOS** os `SEU-USER-ID-AQUI` pelo seu ID real

### Exemplo:

❌ ANTES:
```sql
INSERT INTO public.profiles (id, name, avatar_url, created_at)
VALUES ('SEU-USER-ID-AQUI', 'User Test', ...
```

✅ DEPOIS:
```sql
INSERT INTO public.profiles (id, name, avatar_url, created_at)
VALUES ('d8f7e3c2-a1b9-4f5e-8c3d-9b4a5f6e7c8d', 'User Test', ...
```

### Quantas vezes editar?

Procure por `SEU-USER-ID-AQUI` no arquivo:

1. Linha ~7: `VALUES ('SEU-USER-ID-AQUI'` ← Profile
2. Linha ~15: `'SEU-USER-ID-AQUI',` ← Post 1
3. Linha ~25: `'SEU-USER-ID-AQUI',` ← Post 2
4. Linha ~35: `'SEU-USER-ID-AQUI',` ← Post 3
5. Linha ~44: `WHERE author_id = 'SEU-USER-ID-AQUI'` ← Query
6. Linha ~50: `'SEU-USER-ID-AQUI', now()` ← Likes
7. Linha ~57: `WHERE author_id = 'SEU-USER-ID-AQUI'` ← Query
8. Linha ~61: `'SEU-USER-ID-AQUI', 'User Test', now()` ← Comment 1
9. Linha ~62: `'SEU-USER-ID-AQUI', 'User Test', now()` ← Comment 2
10. Linha ~68: `WHERE p.author_id = 'SEU-USER-ID-AQUI'` ← Final Query

**Total: 10 ocorrências** para substituir.

### Atalho no VS Code:

1. Abra o arquivo
2. Pressione: **Ctrl+H** (Find and Replace)
3. Find: `SEU-USER-ID-AQUI`
4. Replace: `seu-id-real-aqui` (substitua pelo seu ID)
5. Clique: "Replace All" (ou ⚡ ícone)
6. Salve: **Ctrl+S**

---

## 🎯 Passo 3: Executar no Supabase

1. Abra: https://supabase.com/dashboard
2. Selecione seu projeto
3. Clique: **SQL Editor**
4. Clique: **New Query**
5. Cole o SQL editado (Ctrl+V)
6. Clique: **Run**

### Resultado esperado:

```
✅ INSERT 0 1 (profile criado)
✅ INSERT 0 3 (3 posts criados)
✅ INSERT 0 15 (15 likes criados)
✅ INSERT 0 2 (2 comments criados)
✅ SELECT 3 (3 posts retornados)
```

---

## 🎯 Passo 4: Ver os Destaques

1. Vá para: http://localhost:3005/home
2. Role até: "Destaques da Comunidade"
3. Você deve ver os 3 posts! 🎉

---

## 🔍 Como Saber se Funcionou

Verifique no Supabase:

1. Clique em **"Editor"** (ícone tabela)
2. Selecione tabela: **posts**
3. Você deve ver 3 posts novos com títulos:
   - 🎯 Dica: Como Aumentar Engagement
   - 📈 Case: Meu Primeiro Produto Digital
   - ⚡ Ferramenta: ChatGPT Plugin

---

## 🐛 Se Ainda Não Funcionar

### Erro: "Duplicate key value violates unique constraint"

```
Significa: Os posts já existem
Solução: Delete os antigos primeiro

DELETE FROM public.posts 
WHERE author_id = 'SEU-USER-ID-AQUI'
  AND title LIKE '%Engagement%' OR title LIKE '%Produto%' OR title LIKE '%ChatGPT%';
```

### Erro: "relation 'posts' does not exist"

```
Significa: A tabela não foi criada
Solução: Rode as migrations do Supabase
```

### Nada aparece em Destaques

```
Checklist:
- [ ] Coloquei o user_id correto?
- [ ] Executei o SQL no Supabase?
- [ ] Fui para http://localhost:3005/home?
- [ ] Os posts estão em "public.posts"?
```

---

## 📋 Checklist Final

- [ ] Encontrei meu User ID no Supabase
- [ ] Abri `scripts/test-posts-manual.sql`
- [ ] Substitui todos `SEU-USER-ID-AQUI` pelo meu ID
- [ ] Salvei o arquivo (Ctrl+S)
- [ ] Abri Supabase Dashboard
- [ ] Fui para SQL Editor
- [ ] Criei uma New Query
- [ ] Colei o SQL (Ctrl+V)
- [ ] Cliquei "Run"
- [ ] Vi mensagens de sucesso (INSERT 0 X)
- [ ] Fui para http://localhost:3005/home
- [ ] Vi "Destaques da Comunidade" com 3 posts
- [ ] Cliquei em um post e o modal abriu
- [ ] Dei um like e o contador atualizou

---

## 💡 Próximas Etapas

Após os posts aparecerem:

1. ✅ Teste clicar em um destaque
2. ✅ Teste dar like
3. ✅ Teste deletar um post
4. ✅ Veja o fallback (últimas publicações)
5. ✅ Teste responsividade no mobile

---

**Pronto! Agora sim deve funcionar! 🚀**
