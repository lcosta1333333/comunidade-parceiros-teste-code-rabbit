# Guia de Setup Local

> [!IMPORTANT]
> **Versão do Node**: Use as versões **Node 20** ou **Node 22** (LTS). 
> Evite o Node 24 (Experimental) pois ele causa erros de resolução de módulos e o erro "Internal Server Error" reportado anteriormente.

```bash
# 1. Garantir versão correta (se usar nvm)
nvm install 20 && nvm use 20

# 2. Entrar na pasta
cd ~/Desktop/projeto-comunidade-pp-dev

# 3. Limpeza radical (Caso o erro 500 persista)
rm -rf .next node_modules package-lock.json

# 4. Instalar dependências (Sempre use legacy-peer-deps neste projeto)
npm install --legacy-peer-deps

# 5. Rodar
npm run dev
```

Abra [http://localhost:3005](http://localhost:3005) (ou a porta indicada no terminal).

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
