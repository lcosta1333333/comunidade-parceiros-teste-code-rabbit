# 📊 Investigação Completa: Falhas de Upload de Imagem

## 🔴 PROBLEMA CRÍTICO IDENTIFICADO

### Raiz da Falha: Bucket Storage Não Configurado

**Localização:** `.env.local` está VAZIO para `NEXT_PUBLIC_STORAGE_BUCKET_FEED`

```
.env.local (ATUAL - INCOMPLETO)
├─ NEXT_PUBLIC_SUPABASE_ANON_KEY ✅
├─ NEXT_PUBLIC_SUPABASE_URL ✅
├─ VERCEL_OIDC_TOKEN ✅
└─ NEXT_PUBLIC_STORAGE_BUCKET_FEED ❌ FALTANDO
```

**Resultado:** O código usa fallback `'feed_posts'`:
```typescript
// src/features/posts/components/post-composer.tsx:173
const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_FEED || 'feed_posts';
```

**Risco:** Se o bucket se chama `feed_posts_staging` ou outro nome no Supabase, o upload falha silenciosamente com erro 404.

---

## 🔍 Stack Completo de Upload

### 1️⃣ **Frontend - Seleção de Arquivo**
📄 `src/features/posts/components/post-composer.tsx:112-126`

```typescript
const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file) {
    // Validação 1: Tamanho
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Máximo 5MB");
      return;
    }
    // Validação 2: Tipo
    if (!file.type.startsWith("image/")) {
      toast.error("Apenas imagens");
      return;
    }
    setImageFile(file);
    createPreview(file);
  }
};
```

**Possíveis Falhas Aqui:**
- ❓ Qual tamanho exato Karine usou? (limite é 5MB)
- ❓ Qual formato? (PNG, JPG, WEBP - todos aceitos)
- ❓ Arquivo corrompido? (validação é apenas `file.type.startsWith()`, não há verificação de integridade)

---

### 2️⃣ **Otimização - Canvas + Compressão**
📄 `src/lib/utils/image-optimization.ts`

```typescript
export async function optimizeImage(file: File, maxSide: number = 1200): Promise<Blob> {
  // Etapas:
  // 1. FileReader.readAsDataURL() - converte em base64
  // 2. Image.onload - carrega na memória
  // 3. Canvas - redimensiona mantendo aspect ratio
  // 4. canvas.toBlob() - comprime com qualidade 0.8 (JPEG)
}
```

**Possíveis Falhas Aqui:**
- ❌ **FileReader.onerror** - arquivo não consegue ser lido (corrompido?)
- ❌ **Image.onerror** - imagem inválida ou formato não suportado
- ❌ **Canvas.getContext("2d")** - retorna null (muito raro, seria erro do navegador)
- ❌ **canvas.toBlob()** - falha ao gerar blob (memória insuficiente?)

**Lógica de Redimensionamento:**
```typescript
if (width > maxSide) {
  // Se imagem > 1200px, redimensiona mantendo proporção
  height *= maxSide / width;
  width = maxSide;
}
```
✅ Logicamente correto - mantém aspect ratio.

---

### 3️⃣ **Upload para Supabase Storage**
📄 `src/features/posts/components/post-composer.tsx:163-201`

```typescript
// Passo 1: Otimizar
const optimizedBlob = await optimizeImage(imageFile, 1200);
const optimizedFile = new File([optimizedBlob], imageFile.name, { type: "image/jpeg" });

// Passo 2: Construir caminho
const fileName = `${user.id}/${generatedPostId}/${timestamp}.jpg`;
const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_FEED || 'feed_posts';

// Passo 3: Upload
const { data: uploadData, error: uploadError } = await supabase.storage
  .from(bucketName)
  .upload(fileName, optimizedFile);

if (uploadError) {
  console.error("Erro no Storage:", uploadError);
  toast.error(`Erro ao subir imagem - bucket '${bucketName}' não encontrado?`);
  throw uploadError;
}

// Passo 4: Obter URL pública
const { data: { publicUrl } } = supabase.storage
  .from(bucketName)
  .getPublicUrl(uploadData.path);
```

**Possíveis Falhas Aqui:**
- 🔴 **Bucket não existe** - `uploadError` será `{message: "bucket not found", statusCode: 404}`
- 🔴 **Sem permissão de write** - RLS policy bloqueia: `uploadError` será `{message: "Unauthorized", statusCode: 403}`
- 🟡 **Timeout** - upload > 15s dispara timeout toast (linhas 145-155)
- 🟡 **Arquivo vazio** - Supabase rejeita: `uploadError` será `{message: "invalid file", statusCode: 400}`

**Como Detectar:**
```typescript
if (uploadError?.statusCode === 404) {
  // Bucket não existe
  console.error("Bucket não encontrado");
} else if (uploadError?.statusCode === 403) {
  // Sem permissão
  console.error("Sem permissão de escrita");
} else if (uploadError?.statusCode === 400) {
  // Arquivo inválido/vazio
  console.error("Arquivo inválido");
}
```

---

### 4️⃣ **Salvamento no Banco**
📄 `src/features/posts/api/create-post.ts`

```typescript
const { data, error } = await supabase
  .from("posts")
  .insert({
    title, subtitle, body,
    image_url: imageUrl,  // ← URL do Supabase Storage
    author_id, ...
  })
  .select()
  .single();
```

**Possíveis Falhas Aqui:**
- 🟡 **URL inválida/null** - se upload falhou mas não foi capturado
- 🟡 **Constraint violation** - campo obrigatório faltando
- 🟡 **RLS policy** - usuário não pode inserir posts

---

## 📋 Checklist: Por que Karine recebeu erro?

### Hipóteses Ordenadas por Probabilidade

| # | Hipótese | Sintoma | Solução |
|---|----------|---------|---------|
| 🔴 **1** | **Bucket não configurado** | Upload 404, toast "bucket não encontrado" | Adicionar `NEXT_PUBLIC_STORAGE_BUCKET_FEED` ao `.env.local` |
| 🔴 **2** | **RLS Policy bloqueando write** | Upload 403 Unauthorized | Configurar bucket RLS permitir uploads autenticados |
| 🟡 **3** | **Arquivo corrompido/inválido** | Image.onerror na otimização | Testar com arquivo 100% válido |
| 🟡 **4** | **Timeout (>15s)** | Toast "servidor demorando" | Verificar velocidade internet/Supabase |
| 🟡 **5** | **Arquivo vazio ou muito grande** | Upload 400 bad request | Validar tamanho real vs limite 5MB |
| 🟢 **6** | **Arquivo carregou mas link quebrou** | Modal fecha, imagem não aparece no feed | Verificar publicUrl construction |

---

## 🛠️ Como Reproduzir e Debugar

### Opção A: Teste Rápido (5 min)

1. **Abrir DevTools (F12)**
2. **Aba Console** - monitorar logs:
   ```
   PostComposer: Iniciando fluxo de publicação...
   Otimizando imagem antes do upload...
   Iniciando upload da imagem otimizada... [fileName]
   [Aqui pode falhar com erro 404/403/400]
   ```

3. **Aba Network** - monitorar requisição:
   - Procurar por requests para `*.supabase.co`
   - Ver status code (200 = sucesso, 404 = bucket não existe, 403 = sem permissão)

4. **Aba Storage** (Supabase Dashboard):
   - Verificar se bucket `feed_posts` existe
   - Verificar se possui permissão `authenticated` para `insert`

### Opção B: Reproduzir Error de Karine

**Pré-requisito:** Saber exatamente qual imagem Karine usou (tamanho, formato, dimensões)

1. **Usar mesma imagem que Karine**
2. **Abrir post-composer**
3. **Ver logs no console**
4. **Capturar erro exato**

---

## 🚨 Recomendações Imediatas

### Crítica: Adicionar variável de environment
```bash
# .env.local
NEXT_PUBLIC_STORAGE_BUCKET_FEED=feed_posts
```

### Alta: Melhorar error handling
```typescript
// post-composer.tsx - adicionar após uploadError check
if (uploadError?.statusCode === 404) {
  toast.error("Bucket de storage não configurado", {
    description: "Contate admin para configurar NEXT_PUBLIC_STORAGE_BUCKET_FEED"
  });
} else if (uploadError?.statusCode === 403) {
  toast.error("Sem permissão para fazer upload", {
    description: "Verifique RLS policies no Supabase"
  });
}
```

### Alta: Adicionar validação de imagem
```typescript
// Após optimizeImage - validar blob gerado
if (optimizedBlob.size === 0) {
  throw new Error("Otimização gerou arquivo vazio");
}
if (optimizedBlob.size > 5 * 1024 * 1024) {
  throw new Error("Imagem otimizada ainda > 5MB");
}
```

### Média: Adicionar fallback de imagem padrão
```typescript
// Se upload falhar mas usuário continuar
if (!imageUrl) {
  imageUrl = process.env.NEXT_PUBLIC_DEFAULT_POST_IMAGE || undefined;
}
```

---

## 📸 Visualização dos Dados

### Schema - Como imagem é armazenada

```
Supabase Storage (Bucket: feed_posts)
├─ user-id/
│  ├─ post-id-1/
│  │  └─ 1779298737000.jpg  ← Imagem otimizada (JPEG, max 1200px)
│  └─ post-id-2/
│     └─ 1779298738000.jpg
└─ ...

PostgreSQL (Tabela: posts)
├─ id: UUID
├─ title: string
├─ body: string
├─ image_url: string  ← Armazena URL pública do Storage
│  └─ Exemplo: https://pcqnmwziazcqbqkagasw.supabase.co/storage/v1/object/public/feed_posts/user-id/post-id/timestamp.jpg
├─ author_id: UUID
└─ created_at: timestamp
```

---

## ✅ Status da Investigação

| Etapa | Status | Achado |
|-------|--------|--------|
| Frontend validation | ✅ OK | Validação de tamanho/tipo funciona |
| Image optimization | ✅ OK | Lógica de canvas é correta, error handlers presentes |
| Supabase upload | 🔴 **INCOMPLETO** | Bucket name pode estar errado no .env |
| Error handling | 🟡 **BÁSICO** | Logs informativos mas mensagens de erro genéricas |
| Database storage | ✅ OK | SQL INSERT é correto |

---

## 🎯 Próximos Passos (Ordem de Prioridade)

1. **AGORA**: Verificar qual bucket está configurado no Supabase
2. **AGORA**: Confirmar `.env.local` tem `NEXT_PUBLIC_STORAGE_BUCKET_FEED`
3. **DEPOIS**: Melhorar mensagens de erro com status codes
4. **DEPOIS**: Adicionar validação de blob pós-otimização
5. **DEPOIS**: Task 3 - Padronizar dimensões de imagem (aspect ratio, max width)

