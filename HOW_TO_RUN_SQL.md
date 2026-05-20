# 🔴 IMPORTANTE: Como Copiar o SQL Corretamente

## ❌ ERRADO - O que você fez

```
Você copiou todo o arquivo Markdown:
# ⚡ Quick Start
## 🚀 TL;DR
```sql
SELECT...
```

E colou no Supabase, que tentou executar:
- A linha "# ⚡ Quick Start" como SQL (ERRO!)
```

---

## ✅ CERTO - O que fazer

### Opção 1: Copiar de um arquivo SQL puro (RECOMENDADO)

1. Abra o arquivo: `scripts/test-posts-quick.sql`
2. Copie TODO o conteúdo (Ctrl+A → Ctrl+C)
3. Cole no Supabase SQL Editor
4. Clique "Run"

**Arquivo:** `/scripts/test-posts-quick.sql` ← Use este!

---

### Opção 2: Copiar do Markdown (mas com cuidado)

Se quer copiar de `QUICK_TEST_POSTS.md`:

1. **NÃO copie** o cabeçalho Markdown:
   ```
   ❌ # ⚡ Quick Start
   ❌ ## 🚀 TL;DR
   ❌ Copie e cole isto...
   ```

2. **COPIE apenas** o bloco SQL (entre as aspas):
   ```
   ✅ Comece aqui: -- Criar perfil
   ✅ Termine aqui:  LIMIT 10;
   ```

3. Exemplo visual:

```markdown
# ⚡ Quick Start: Adicionar Posts de Teste   ← NÃO COPIE

## 🚀 TL;DR - Comando Rápido                ← NÃO COPIE

Copie e cole isto...                        ← NÃO COPIE

```sql                                       ← NÃO COPIE
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃ -- Criar perfil (se não existir)        ┃ ← COMECE AQUI
┃ INSERT INTO public.profiles...          ┃
┃ ...                                      ┃
┃ LIMIT 10;                               ┃ ← TERMINE AQUI
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
```                                          ← NÃO COPIE
```

---

## 🎯 Passo a Passo Visual

### 1️⃣ Abra o Arquivo Correto

```
comunidade-pp/
├── scripts/
│   ├── test-posts-quick.sql      ← ⭐ USE ESTE
│   ├── populate-test-posts.sql
│   └── ...
├── QUICK_TEST_POSTS.md           (só para referência)
└── ...
```

### 2️⃣ Copie o Conteúdo Inteiro

- Abra: `scripts/test-posts-quick.sql`
- Pressione: **Ctrl+A** (ou Cmd+A no Mac)
- Pressione: **Ctrl+C** (ou Cmd+C no Mac)

### 3️⃣ Cole no Supabase

1. Abra: https://supabase.com/dashboard
2. Selecione seu projeto
3. Clique: **SQL Editor**
4. Clique: **New Query**
5. Pressione: **Ctrl+V** (ou Cmd+V no Mac)
6. Clique: **Run**

### 4️⃣ Veja o Resultado

```
Você deve ver:
✅ INSERT 0 1 (profile criado)
✅ INSERT 0 3 (posts criados)
✅ INSERT 0 15 (likes adicionados)
✅ INSERT 0 2 (comments adicionados)
✅ Tabela com os 3 posts
```

### 5️⃣ Vá para Home

- Acesse: http://localhost:3005/home
- Role até: "Destaques da Comunidade"
- Veja seus 3 posts! 🎉

---

## 📁 Arquivos SQL Disponíveis

| Arquivo | Tamanho | Conteúdo | Uso |
|---------|---------|----------|-----|
| `test-posts-quick.sql` | Pequeno | 3 posts | ⭐ Rápido |
| `populate-test-posts.sql` | Grande | 5 posts | Completo |

**Recomendação:** Use `test-posts-quick.sql` para começar

---

## 🐛 Se der erro

### Erro: "syntax error at or near #"

```
❌ ERRADO: Você colou o Markdown junto
# ⚡ Quick Start
SELECT...

✅ CERTO: Cole só o SQL
-- Comentário SQL
INSERT INTO...
SELECT...
```

**Solução:** Use o arquivo `scripts/test-posts-quick.sql` (já sem Markdown)

### Erro: "relation 'profiles' does not exist"

```
Significa: A tabela profiles não foi criada

Solução: 
1. Verifique se as migrations rodaram
2. Ou crie a tabela manualmente no Supabase
```

### Erro: "Current user is not logged in"

```
Significa: auth.uid() retornou NULL

Solução:
1. Faça login no app (http://localhost:3005)
2. Execute o SQL novamente
```

---

## ✅ Checklist

- [ ] Encontrei o arquivo `scripts/test-posts-quick.sql`
- [ ] Copiei TODO o conteúdo (Ctrl+A + Ctrl+C)
- [ ] Abri https://supabase.com/dashboard
- [ ] Fiz login
- [ ] Cliquei em SQL Editor
- [ ] Cliquei em New Query
- [ ] Colei o SQL (Ctrl+V)
- [ ] Cliquei em Run
- [ ] Vi a mensagem de sucesso
- [ ] Fui para http://localhost:3005/home
- [ ] Vi "Destaques da Comunidade" com 3 posts

---

**Pronto! Agora é só copiar e colar! 🚀**
