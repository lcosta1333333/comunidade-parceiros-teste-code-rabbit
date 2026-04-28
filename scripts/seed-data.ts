import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Carregar variáveis do .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Recomendado usar SERVICE_ROLE_KEY para ignorar RLS e criar users no auth
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log('🚀 Iniciando Seed de Dados...');

  // 1. Definição dos Perfis
  const seedProfiles = [
    { name: 'Marcos Ribeiro', email: 'marcos@example.com', bio: 'Afiliado experiente com 5 anos de mercado em turismo.' },
    { name: 'Ana Clara', email: 'anaclara@example.com', bio: 'Iniciante focada em tráfego orgânico e Instagram.' },
    { name: 'Lucas Fernandes', email: 'lucas@example.com', bio: 'Especialista em recuperação de vendas via WhatsApp.' },
    { name: 'Juliana Mendes', email: 'juliana@example.com', bio: 'Entrando agora no mundo de afiliados, muita vontade de aprender!' },
    { name: 'Thiago Silva', email: 'thiago@example.com', bio: 'Foco em tráfego pago (Google/Meta Ads) de alta escala.' },
  ];

  console.log('👤 Criando usuários e perfis...');
  const profileMap: Record<string, string> = {};

  for (const p of seedProfiles) {
    // Nota: auth.admin.createUser requer Service Role Key
    // Se não tivermos, tentamos inserir direto no profiles (pode falhar se RLS estiver ON)
    try {
      let userId: string;
      
      if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: p.email,
          password: 'Password123!',
          email_confirm: true,
          user_metadata: { name: p.name }
        });
        
        if (error) {
          if (error.message.includes('already registered')) {
            // Se já existe, pega o ID
            const { data: userData } = await supabase.from('profiles').select('id').eq('name', p.name).single();
            userId = userData?.id;
          } else {
            console.error(`Erro ao criar user ${p.name}:`, error.message);
            continue;
          }
        } else {
          userId = data.user!.id;
        }
      } else {
        // Fallback: Tentativa de inserção direta com UUID randômico
        // (Isso falhará se a FK de profiles -> auth.users estiver ativa no Postgres)
        userId = crypto.randomUUID();
        const { error } = await supabase.from('profiles').insert({
          id: userId,
          name: p.name,
        });
        if (error) {
          console.error(`⚠️ Erro ao inserir perfil direto ${p.name}: ${error.message}`);
          console.log('DICA: O script de seed precisa do SUPABASE_SERVICE_ROLE_KEY no .env.local para criar usuários corretamente.');
          return;
        }
      }

      if (userId) {
        profileMap[p.name] = userId;
        console.log(`✅ Perfil criado: ${p.name}`);
      }
    } catch (err) {
      console.error(`Falha fatal no usuário ${p.name}:`, err);
    }
  }

  // 2. Definição dos Posts
  const seedPosts = [
    {
      author: 'Marcos Ribeiro',
      title: 'Como bati 10k em comissões no nicho de passagens aéreas',
      subtitle: 'Minha jornada de 6 meses escalando campanhas no Google Ads.',
      body: 'Fala galera! Queria compartilhar que finalmente bati a marca de 10k de comissão num único mês. O segredo foi focar em palavras-chave de fundo de funil e otimizar a página de destino para dispositivos móveis. Se alguém tiver dúvidas sobre como configurar o rastreio, manda aqui!'
    },
    {
      author: 'Ana Clara',
      title: 'Dúvida: Pixel do Facebook não está marcando vendas no checkout',
      subtitle: 'Alguém mais está tendo problemas com o rastreamento do Parceiros Promo?',
      body: 'Oi pessoal, estou com uma dúvida. Fiz 3 vendas hoje (vi no dashboard do Parceiros Promo), mas o meu Pixel no Facebook Ads não marcou nenhuma. Já revisei as configurações e parece tudo certo. Alguma dica?'
    },
    {
      author: 'Lucas Fernandes',
      title: 'Estratégia de WhatsApp para converter leads frios em vendas',
      subtitle: 'O script que uso para fechar 30% mais pacotes de viagem.',
      body: 'Trabalhar com turismo exige um contato mais humanizado. Eu parei de mandar o link direto e comecei a levar para o WhatsApp primeiro. O resultado? Minha conversão subiu absurdamente. Quem quiser o script que eu uso, comenta "EU QUERO" que eu mando no PV!'
    },
    {
      author: 'Juliana Mendes',
      title: 'Vale a pena começar hoje apenas com tráfego orgânico?',
      subtitle: 'Estou com pouco orçamento e queria focar em SEO para blogs de viagem.',
      body: 'Estou começando agora e vejo todo mundo falando de Ads. É possível ter resultados reais apenas com blog e Pinterest hoje em dia? Alguém aqui vive só de orgânico?'
    },
    {
      author: 'Thiago Silva',
      title: 'Google Ads vs Facebook Ads: O que está convertendo melhor em 2024?',
      subtitle: 'Minha análise baseada em 50k de investimento nos últimos 3 meses.',
      body: 'Notei que o Google Ads continua imbatível para intenção imediata (aluguel de carros), mas o Facebook Ads está performando melhor para despertar o desejo em destinos exóticos. No final, o ROAS do Google está um pouco maior (3.5 vs 2.8).'
    }
  ];

  console.log('📝 Criando posts...');
  const postIds: string[] = [];
  for (const p of seedPosts) {
    const authorId = profileMap[p.author];
    if (!authorId) continue;

    const { data, error } = await supabase.from('posts').insert({
      author_id: authorId,
      title: p.title,
      subtitle: p.subtitle,
      body: p.body,
    }).select('id').single();

    if (error) {
      console.error(`Erro ao criar post "${p.title}":`, error.message);
    } else {
      postIds.push(data.id);
      console.log(`✅ Post criado: ${p.title}`);
    }
  }

  // 3. Definição dos Comentários
  const seedComments = [
    { author: 'Ana Clara', postIdx: 0, body: 'Inspirador Marcos! Quantos leads por dia você costuma captar para chegar nesse volume?' },
    { author: 'Marcos Ribeiro', postIdx: 0, body: 'Ana, no mês passado a média foi de 60 leads qualificados por dia.' },
    { author: 'Thiago Silva', postIdx: 1, body: 'Ana, verificou se a API de Conversões está configurada? Só o Pixel via navegador está perdendo muito dado por causa do iOS 14.' },
    { author: 'Lucas Fernandes', postIdx: 3, body: 'Juliana, orgânico demora, mas é lucro puro. Comece pelo Pinterest, o tráfego de lá é excelente para viagens.' },
    { author: 'Juliana Mendes', postIdx: 2, body: 'EU QUERO! Lucas, seus leads chegam muito curiosos ou já prontos para comprar?' }
  ];

  console.log('💬 Criando comentários...');
  for (const c of seedComments) {
    const authorId = profileMap[c.author];
    const postId = postIds[c.postIdx];
    if (!authorId || !postId) continue;

    const { error } = await supabase.from('comments').insert({
      post_id: postId,
      author_id: authorId,
      body: c.body,
    });

    if (error) {
      console.error(`Erro ao criar comentário de ${c.author}:`, error.message);
    } else {
      console.log(`✅ Comentário criado para o post ${c.postIdx}`);
    }
  }

  console.log('✨ Seed finalizado com sucesso!');
}

seed();
