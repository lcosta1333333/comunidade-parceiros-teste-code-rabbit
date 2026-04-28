# Guia: Ativação de Staging via Schemas (Opção A) 🏛️

Este guia explica como ativar o ambiente de homologação dentro do seu projeto Supabase atual, utilizando um schema isolado para garantir segurança e custo zero.

## 🚀 Passo 1: Preparar o Banco de Dados

1. Acesse o **SQL Editor** no seu Dashboard do Supabase.
2. Crie uma nova query chamada `Setup Staging Schema`.
3. Copie o conteúdo do arquivo [98_staging_schema_setup.sql](file:///Users/amopromo/Desktop/projeto-comunidade-pp-dev/src/lib/supabase/migrations/98_staging_schema_setup.sql) e execute.
   - *Isso criará o schema `staging` e clonará todas as tabelas de produção.*

## 🖼️ Passo 2: Preparar o Storage

O isolamento de banco não afeta o Storage automaticamente. Siga estes passos:
1. Vá em **Storage** no Supabase.
2. Crie um novo bucket chamado **`feed_posts_staging`**.
3. Certifique-se de que ele é **Público**.
4. Aplique as políticas de RLS (você pode copiar as políticas do bucket `feed_posts` original).

## ⚙️ Passo 3: Configurar o Ambiente de Deploy

Na sua plataforma de hosting (Vercel, etc), adicione as seguintes variáveis de ambiente **exclusivamente para a branch `staging`**:

| Variável | Valor |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_SCHEMA` | `staging` |
| `NEXT_PUBLIC_STORAGE_BUCKET_FEED` | `feed_posts_staging` |
| `STAGING_ACCESS_TOKEN` | (Uma senha forte de sua escolha) |

---

## 🧪 Como Validar o Isolamento

Para garantir que tudo está funcionando:
1. Acesse a URL de staging: `https://staging.seuprojeto.com?staging_access=SEU_TOKEN`
2. Verifique o console do navegador. Você deve ver:
   `📡 AMBIENTE ATIVO: 🟢 MODO HOMOLOGAÇÃO (Schema: staging)`
3. Crie um post em staging.
4. Verifique no dashboard do Supabase:
   - O post deve aparecer na tabela `staging.posts`.
   - O post **não deve** aparecer na tabela `public.posts`.

---

## 🛡️ Segurança e Manutenção
- **Auth:** Lembre-se que os usuários de e-mail/senha são compartilhados pelo projeto.
- **Sincronia:** Sempre que criar uma nova migração na branch `main`, lembre-se de aplicá-la também no schema `staging` para manter os ambientes parelhos.
