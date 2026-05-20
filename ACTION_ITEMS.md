# ✅ Action Items: O Que Fazer Agora

## 🎯 Prioridade 1: Configurar Storage (5-10 min) 🔴 CRÍTICO

### ✓ Passo 1: Abrir Supabase Dashboard

```
https://supabase.com/dashboard
→ Selecione seu projeto
→ Clique em: Storage (menu esquerdo)
```

### ✓ Passo 2: Criar Bucket

Se o bucket `feed_posts` não existir:

1. Clique: **New Bucket**
2. Nome do bucket: `feed_posts`
3. Marque: **Public** (checkbox)
4. Clique: **Create**

Se já existe, vá para Passo 3.

### ✓ Passo 3: Configurar RLS (Permissões)

1. Clique no bucket `feed_posts` que você criou/encontrou
2. Clique na aba: **Policies** (coluna superior)
3. Clique: **New policy**
4. Escolha template: **Allow authenticated users to upload files**
5. Clique: **Review**
6. Clique: **Save policy**

**Resultado esperado:** Uma policy aparece na tabela de policies

### ✓ Passo 4: Adicionar variável ao .env.local

Abra o arquivo:
```
/Users/amopromo/comunidade-pp/.env.local
```

Procure por `NEXT_PUBLIC_SUPABASE_URL` e logo abaixo adicione:

```bash
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts
```

**Antes:**
```bash
NEXT_PUBLIC_SUPABASE_URL="https://pcqnmwziazcqbqkagasw.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOi..."
```

**Depois:**
```bash
NEXT_PUBLIC_SUPABASE_URL="https://pcqnmwziazcqbqkagasw.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOi..."
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts
```

**Salve o arquivo (Ctrl+S)**

### ✓ Passo 5: Reiniciar Dev Server

Se o `npm run dev` está rodando:
1. Pressione: **Ctrl+C** (para parar)
2. Espere terminar
3. Rode novamente: **npm run dev**

---

## 🧪 Prioridade 2: Testar Upload (2 min)

### ✓ Teste 1: Upload Simples

```
1. Abra: http://localhost:3005/home
2. Clique: "Criar publicação"
3. Preencha os campos:
   - Título: "Teste de Upload"
   - Corpo: "Testando imagem"
4. Clique: Ícone de imagem (📷)
5. Selecione uma imagem do seu computador
6. Clique: "Publicar agora"
```

**Esperado:**
- ✅ Modal fecha
- ✅ Post aparece no feed com imagem
- ✅ Imagem é visível e bem proporcionada

**Se falhar:**
- ❌ Toast mostra erro
- → Vá para Passo 3 (Debugging)

### ✓ Teste 2: Verificar Console

Enquanto testa o upload:

1. Abra DevTools: **F12** (ou Ctrl+Shift+I)
2. Clique na aba: **Console**
3. Procure por mensagens de sucesso:
   ```
   ✅ Imagem otimizada: XXX KB
   ✅ Upload concluído! URL: https://...
   ✅ Post criado com sucesso!
   ```

Se vir essas mensagens, tudo funcionou! ✅

---

## 🐛 Prioridade 3: Debugging (se falhar)

### Se receber erro no upload:

**Console mostra error message:**

```javascript
// Error 404
uploadError: { statusCode: 404, message: "bucket not found" }
→ Bucket não existe. Volte ao Passo 2.

// Error 403  
uploadError: { statusCode: 403, message: "Unauthorized" }
→ RLS policy está bloqueando. Volte ao Passo 3.

// Error 400
uploadError: { statusCode: 400, message: "invalid file" }
→ Arquivo é inválido. Tente com outra imagem.
```

### Se nada aparecer no console:

1. Abra Console novamente (F12)
2. Tente upload novamente
3. Procure por: `PostComposer:` ou `ERROR:`
4. Cole a mensagem exata em um arquivo de debug
5. Leia `IMAGE_UPLOAD_INVESTIGATION.md` - seção "Como Reproduzir"

---

## 📞 Caso de Uso: Karine

Quando Karine tentar novamente:

```
1. Configure tudo acima (Passos 1-5)
2. Peça para Karine fazer login
3. Peça para Karine tentar postar com imagem novamente
4. Se funcionar: ✅ Problema resolvido!
5. Se não funcionar:
   a. Capture screenshot do erro
   b. Abra Console (F12)
   c. Procure por mensagem de erro
   d. Envie os detalhes
```

---

## 📊 Checklist Rápido

### Configuração

- [ ] Bucket `feed_posts` existe no Supabase
- [ ] Bucket é marcado como **Public**
- [ ] RLS policy foi criada
- [ ] `.env.local` tem `NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts`
- [ ] Dev server foi reiniciado (`npm run dev`)

### Testes

- [ ] Upload simples funcionou
- [ ] Imagem aparece no feed
- [ ] Console mostra "Upload concluído!"
- [ ] Modal fecha corretamente
- [ ] Post é visível para outros usuários (teste em modo anônimo)

### Validação

- [ ] Arquivo contém imagem (não arquivo corrompido)
- [ ] Tamanho < 5MB
- [ ] Formato: JPG, PNG, WEBP
- [ ] Usuário está logado

---

## 🚀 Próximas Ações (Após Confirmar Funciona)

1. **Comunique com Karine:** "Agora pode tentar postar com imagem"
2. **Monitore erros:** Veja no Console se alguém tiver problema
3. **Documente:** Salve estas instruções para futuros usuários
4. **Manutenção:** Se precisar adicionar novos usuários, permissões, etc

---

## 📚 Documentação Disponível

Se precisar de mais detalhes:

- **QUICK_FIX_SUMMARY.md** ← Resumo de 2 minutos
- **SETUP_STORAGE_BUCKET.md** ← Guia completo com screenshots
- **IMAGE_UPLOAD_INVESTIGATION.md** ← Análise técnica profunda
- **TASKS_COMPLETION_REPORT.md** ← Relatório final de todas as tarefas

---

**Status:** 🟢 Tudo configurado no código. Você só precisa fazer os 5 passos acima!

**Tempo Total:** ~15 minutos (5 min setup + 2 min testes + 8 min buffer)

**Próximo:** Após configurar, teste e avise se algum erro aparecer.

