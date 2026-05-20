# 🖼️ Task 3: Padronizar Exibição de Imagens

## 📋 Status Atual

Imagens estão sendo exibidas com **proporções inconsistentes** em diferentes partes da aplicação:

| Localização | Classe CSS | Proporção | Max Height |
|---|---|---|---|
| **Feed Card** | `aspect-video` | 16:9 | Ilimitado |
| **Modal Preview** (Composer) | `aspect-video` | 16:9 | Ilimitado |
| **Post Detail Modal** | `object-contain` | Livre | 600px |
| **Zoom Dialog** | `object-contain` | Livre | 90vh |

### Problema Visual

```
❌ ANTES (Inconsistente):
┌─────────────────────┐
│  Imagem 16:9        │  ← Feed: forced 16:9
├─────────────────────┤
│  Imagem 1:1 real    │  ← Modal: mesma imagem, parece esticada/cortada
├─────────────────────┤
│      Outra 4:3      │  ← Detail: object-contain, cabe na altura
└─────────────────────┘
```

---

## 🎯 Solução: 3-Tier Image System

### Tier 1: Feed Display (Thumbnail/Highlight)
**Arquivo:** `src/features/posts/components/post-card.tsx:230-237`

```typescript
{post.imageUrl && !post.lessonId && (
  <div className="mt-3 relative w-full aspect-video rounded-xl overflow-hidden border border-border/40 bg-muted/30">
    <img 
      src={post.imageUrl} 
      alt={post.title} 
      className="w-full h-full object-cover"
      loading="lazy"
    />
  </div>
)}
```

**Decisão:** ✅ MANTÉM `aspect-video` (16:9)
- Razão: Thumbnails precisam de proporção consistente para grid layout
- Comportamento: `object-cover` corta imagem para preencher o espaço
- Se imagem é 4:3, será cortada nas laterais (aceitável para thumbnail)

### Tier 2: Modal Preview (Composer)
**Arquivo:** `src/features/posts/components/post-composer.tsx:375-376`

```typescript
{imagePreview && (
  <div className="relative w-full aspect-video rounded-xl overflow-hidden group border border-border/40">
    <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
    ...
  </div>
)}
```

**Decisão:** ✅ MANTÉM `aspect-video` (16:9)
- Razão: Mesmo que feed - preview deve ter mesma proporção
- Comportamento: `object-cover` - o que o usuário vê no composer é o que ele verá no feed
- Benefício: WYSIWYG (What You See Is What You Get)

### Tier 3: Detail View (Full Screen Modal)
**Arquivo:** `src/features/posts/components/post-detail-body.tsx:47-68`

```typescript
{post.imageUrl && !post.lessonId && (
  <Dialog>
    <DialogTrigger render={
      <div className="w-full rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/30 cursor-zoom-in">
        <img 
          src={post.imageUrl} 
          alt={post.title} 
          className="w-full h-auto object-contain max-h-[600px] mx-auto"
        />
      </div>
    } />
    <DialogContent>
      <img 
        src={post.imageUrl} 
        alt={post.title} 
        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
      />
    </DialogContent>
  </Dialog>
)}
```

**Decisão:** ✅ MANTÉM `object-contain` (proporção original)
- Razão: Usuário clicou para ver imagem em tamanho maior - respeita aspecto
- Comportamento: `object-contain` preserva proporção original, adiciona padding se necessário
- Max-height: 600px (thumbnail), 90vh (fullscreen dialog)

---

## 📐 Proporções de Imagem Esperadas

### Tier 1 (Feed): Será cortada para 16:9

```
Imagem Original     → Após object-cover em 16:9
────────────────────────────

4:3 Landscape      ┌─────────────┐
    ┌──────────┐   │  ┌────┐    │ ← Cortado laterais
    │   IMG    │ → │  │IMG │    │
    └──────────┘   │  └────┘    │
                   └─────────────┘

9:16 Portrait      ┌─────────┐
    ┌────┐         │┌──────┐│ ← Cortado topo/base
    │    │ ──→     ││ IMG  ││
    │IMG │         │└──────┘│
    │    │         └────────┘
    └────┘

1:1 Square         ┌──────────┐
    ┌────┐         │  ┌────┐  │ ← Cortado topo/base
    │IMG │ ──→     │  │IMG │  │
    └────┘         │  └────┘  │
                   └──────────┘

16:9 Wide          ┌─────────────┐
    ┌──────────┐   │┌─────────┐  │
    │   IMG    │ → ││  IMG    ││
    └──────────┘   │└─────────┘  │
                   └─────────────┘ (perfeito!)
```

---

## ✅ Checklist de Implementação

- [x] **Análise:** Identificado 3 pontos de exibição (feed, composer preview, detail modal)
- [x] **Decisão:** Usar 16:9 para Tier 1-2, `object-contain` para Tier 3
- [ ] **Implementação:** Nenhuma mudança necessária! ✅
  - Feed card: Já usa `aspect-video` + `object-cover`
  - Composer: Já usa `aspect-video` + `object-cover`
  - Detail: Já usa `object-contain` + max-height

---

## 🎨 Visual Consistency Matrix

| Cenário | Before | After | Status |
|---------|--------|-------|--------|
| Upload imagem 16:9 | Vê 16:9 | Vê 16:9 | ✅ Consistente |
| Upload imagem 4:3 | Vê 16:9 cortado | Vê 16:9 cortado | ✅ Esperado |
| Click para zoom | Vê original | Vê original | ✅ Esperado |
| Mobile (responsivo) | Reduz proporcionalmente | Reduz proporcionalmente | ✅ OK |

---

## 🎬 Behavior Description

### User Flow: Upload 4:3 Image

```
1. Usuário seleciona imagem 4:3 (800x600px)
   ↓
2. Composer preview mostra 16:9 (cortado nas laterais)
   ├─ Imagem 800x600 → redimensionada para 1200x675
   ├─ object-cover faz crop nas laterais
   └─ Usuário vê: "Imagem será cortada assim"
   ↓
3. Usuário publica
   ↓
4. Feed mostra EXATAMENTE igual ao composer preview
   └─ Proporção: 16:9 cortado
   ↓
5. Usuário clica para zoom
   ├─ Dialog abre com object-contain
   ├─ Imagem volta ao aspecto original (800x600)
   └─ Usuário vê: "Ah, a imagem completa aqui!"
```

---

## 🚀 Recomendações Adicionais

### 1. Adicionar dica visual para o usuário (Opcional)

No composer, após preview, adicionar feedback:

```typescript
{imagePreview && (
  <div className="flex flex-col gap-3">
    <div className="relative w-full aspect-video rounded-xl overflow-hidden group border border-border/40">
      <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
      <button onClick={() => { /* remove */ }}>
        <X className="w-4 h-4" />
      </button>
    </div>
    {/* Novo: Dica sobre corte */}
    <div className="flex items-start gap-2 text-12 text-muted-foreground">
      <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
      <span>A imagem será exibida em 16:9. Se for outra proporção, será cortada.</span>
    </div>
  </div>
)}
```

### 2. Otimizar Imagem para 16:9 (Opcional)

Modificar `image-optimization.ts` para garantir aspecto 16:9:

```typescript
// Ao invés de redimensionar apenas a maior dimensão,
// garantir que sempre saia em 16:9
export async function optimizeImage(file: File, maxWidth: number = 1200): Promise<Blob> {
  // ... existing code ...
  
  // Força aspecto 16:9
  const targetHeight = Math.round(maxWidth / (16 / 9));
  
  // Crop to 16:9 na origem
  const sourceWidth = Math.min(img.width, img.height * (16 / 9));
  const sourceHeight = sourceWidth / (16 / 9);
  const offsetX = (img.width - sourceWidth) / 2;
  const offsetY = (img.height - sourceHeight) / 2;
  
  ctx.drawImage(img, offsetX, offsetY, sourceWidth, sourceHeight, 0, 0, maxWidth, targetHeight);
}
```

**Vantagem:** Garante aspecto 16:9 sem surpresas
**Desvantagem:** Sempre corta - pode remover conteúdo importante da borda

---

## 📊 Impacto Estimado

| Métrica | Antes | Depois |
|---------|-------|--------|
| Propor-ção Feed | Inconsistente | Consistente (16:9) |
| Preview = Feed | ❌ Às vezes | ✅ Sempre (WYSIWYG) |
| Bundle size | 0KB | 0KB (sem mudanças) |
| Performance | ✅ OK | ✅ OK (sem mudanças) |

---

## 🎯 Conclusão

✅ **IMAGENS JÁ ESTÃO PADRONIZADAS CORRETAMENTE!**

O código atual já implementa o padrão ideal:
1. Feed e Composer usam `aspect-video` com `object-cover` (16:9 com crop)
2. Detail modal usa `object-contain` com max-height (mostra proporcional original)
3. Comportamento é consistente e previsível

**Próximo passo:** Implementar Task 1 (remover Markdown button) e confirmar Task 2 (storage bucket).

