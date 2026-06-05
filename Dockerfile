# Stage 1: Build the Next.js application
# Usamos uma imagem Node.js completa para o estágio de construção
FROM node:20-alpine AS builder

# Define o diretório de trabalho dentro do container
WORKDIR /app

# Copia os arquivos de definição de dependência e instala as dependências
# Usamos 'npm ci' para garantir uma instalação limpa baseada no package-lock.json
COPY package.json  ./
RUN npm install

# Copia o restante do código da aplicação
COPY . .

# Desativa a telemetria do Next.js durante o build
# Constrói a aplicação Next.js para produção
RUN NEXT_TELEMETRY_DISABLED=1 npm run build

# Stage 2: Run the Next.js application
# Usamos uma imagem Node.js Alpine menor para a imagem final de produção
FROM node:20-alpine AS runner

# Define o diretório de trabalho dentro do container
WORKDIR /app

# Define o ambiente de produção
ENV NODE_ENV production
# Desativa a telemetria do Next.js em tempo de execução
ENV NEXT_TELEMETRY_DISABLED 1

# Copia apenas o que é necessário da etapa de construção para a imagem final:
# - O diretório 'public' para ativos estáticos.
# - O diretório '.next' que contém a aplicação construída.
# - O diretório 'node_modules' para as dependências de produção.
# - 'package.json' é copiado para que o 'npm start' possa ser executado.
#RUN mkdir -p public
#COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Expõe a porta que o Next.js usa para servir a aplicação (padrão 3000)
EXPOSE 3000

# Comando para iniciar a aplicação em produção
# Variáveis de ambiente como NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# NEXT_PUBLIC_STORAGE_BUCKET_FEED, NEXT_PUBLIC_SENTRY_DSN, SENTRY_DSN, etc.
# devem ser fornecidas em tempo de execução (e.g., via docker run -e VAR=value ou Docker Compose)
CMD ["npm", "start"]
