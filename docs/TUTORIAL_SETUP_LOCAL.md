# Guia de Setup Local

> [!IMPORTANT]
> **Versão do Node**: Use as versões **Node 20** ou **Node 22** (LTS). 
> Evite o Node 24 (Experimental) pois ele causa erros de resolução de módulos.

```bash
# 1. Entrar na pasta correta
cd ~/Desktop/comunidade-pp

# 2. Limpeza radical (Caso o erro persistir ou mudar de pasta)
rm -rf .next node_modules package-lock.json

# 3. Instalar dependências
npm install --legacy-peer-deps

# 4. Rodar
npm run dev
```

### Soluções de Problemas Comuns

- **Porta em uso**: Se aparecer o erro `EADDRINUSE: :::3005`, rode:
  `lsof -ti :3005 | xargs kill -9`

- **ERR_EMPTY_RESPONSE ou Tela Branca**: Se o `localhost:3005` não carregar, tente acessar pelo IP direto:
  👉 [http://127.0.0.1:3005](http://127.0.0.1:3005)

### Login de teste

| Email | Senha |
|-------|-------|
| `marcos@example.com` | `Password123!` |
| `anaclara@example.com` | `Password123!` |
| `lucas@example.com` | `Password123!` |

### Rotas principais

| Página | URL |
|--------|-----|
| Home | `/home` |
| Comunidade | `/comunidade` |
| Cursos | `/cursos` |
| Ranking | `/ranking` |
| Admin | `/admin/cursos` |
