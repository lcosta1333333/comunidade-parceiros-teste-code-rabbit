# 🪣 Setup: Configurar Storage Bucket para Uploads de Imagem

## ⚠️ Problema Atual

Sua instalação local está **faltando a configuração do bucket de storage**. Sem isso, uploads de imagem falham silenciosamente.

```
Erro: POST /storage/v1/object/upload → 404 bucket not found
Causa: NEXT_PUBLIC_STORAGE_BUCKET_FEED não está em .env.local
```

---

## 🎯 Solução: 4 Passos

### Passo 1: Verificar Bucket no Supabase

1. Abra: https://supabase.com/dashboard
2. Selecione seu projeto
3. Clique em: **Storage** (menu esquerdo)
4. Procure por um dos buckets:
   - `feed_posts` (produção)
   - `feed_posts_staging` (homologação)

**Se não existir, crie agora:**
1. Clique: **New Bucket**
2. Nome: `feed_posts` (ou `feed_posts_staging` se em staging)
3. Marque: **Public**
4. Clique: **Create**

### Passo 2: Configurar RLS (Row Level Security)

Seu bucket precisa permitir uploads de usuários autenticados:

1. Clique no bucket `feed_posts`
2. Clique: **Policies** (aba superior)
3. Clique: **New policy**
4. Escolha: **Create policy from template** → **Allow authenticated users to upload files**
5. Modifique para permitir path dinâmico:

```sql
-- Policy: Allow authenticated users to upload files to their own folder
CREATE POLICY "authenticated_can_upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'feed_posts'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

6. Clique: **Review**
7. Clique: **Save policy**

**Explicação:**
- `bucket_id = 'feed_posts'` - apenas este bucket
- `(storage.foldername(name))[1] = auth.uid()::text` - usuário só pode subir em sua própria pasta

### Passo 3: Atualizar .env.local

Abra `/Users/amopromo/comunidade-pp/.env.local` e adicione:

```bash
# Se está em desenvolvimento (branch main/master):
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts

# Se está em staging (branch staging):
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts_staging
```

**Seu .env.local deve ter:**
```bash
NEXT_PUBLIC_SUPABASE_URL="https://pcqnmwziazcqbqkagasw.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIs..."
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts
```

### Passo 4: Reiniciar Dev Server

```bash
# Parar o servidor (Ctrl+C se estiver rodando)
npm run dev
```

A variável de environment é lida apenas na startup.

---

## ✅ Testar Upload

1. Abra: http://localhost:3005/home
2. Clique: "Criar publicação"
3. Selecione uma imagem
4. Publique

**Resultado esperado:**
- Modal fecha
- Post aparece no feed
- Imagem é visível
- No DevTools (F12), vê no Console:
  ```
  Imagem otimizada: 234KB
  Upload concluído! URL: https://pcqnmwziazcqbqkagasw.supabase.co/storage/...
  ```

---

## 🐛 Se Ainda Falhar

### Verificar Logs do Console (F12)

Abra DevTools → Console e procure por:

```javascript
❌ "bucket not found" (404)
   → Bucket não existe. Crie em Supabase Storage

❌ "Unauthorized" (403)
   → RLS policy está bloqueando. Verifique permissões.

❌ "Falha ao gerar blob"
   → Imagem inválida ou canvas indisponível (raro)

✅ "Upload concluído!"
   → Sucesso! Imagem foi salva.
```

### Teste Direto no Supabase

Execute este SQL no SQL Editor do Supabase para testar:

```sql
-- Listar buckets
SELECT * FROM storage.buckets;

-- Listar policies do bucket
SELECT * FROM storage.objects 
WHERE bucket_id = 'feed_posts' 
LIMIT 5;
```

---

## 📊 Estrutura de Armazenamento

Após uploads funcionarem, imagens serão organizadas assim:

```
feed_posts/
├─ user-id-1/
│  ├─ post-id-1/
│  │  └─ 1779298737000.jpg (imagem otimizada)
│  └─ post-id-2/
│     └─ 1779298738000.jpg
├─ user-id-2/
│  ├─ post-id-3/
│  │  └─ 1779298739000.jpg
└─ ...
```

**URL pública gerada:**
```
https://pcqnmwziazcqbqkagasw.supabase.co/storage/v1/object/public/feed_posts/user-id/post-id/timestamp.jpg
```

---

## 🚀 Pronto!

Agora os uploads devem funcionar. Se Karine tentar novamente, a imagem dela será salva corretamente.

