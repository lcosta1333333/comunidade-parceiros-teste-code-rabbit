-- scripts/seed-courses.sql

-- 1. Criar Cursos
INSERT INTO courses (id, title, description, is_published)
VALUES 
  ('c1-id', 'Fundamentos de Afiliados Parceiros Promo', 'Tudo o que você precisa saber para começar a lucrar com a plataforma.', true),
  ('c2-id', 'SEO para Nichos de Viagem', 'Como ranquear seu site e atrair tráfego qualificado para ofertas de passagens e hotéis.', true);

-- 2. Criar Módulos para Curso 1
INSERT INTO modules (id, course_id, title, "order")
VALUES 
  ('m1-c1', 'c1-id', 'Introdução ao Programa', 1),
  ('m2-c1', 'c1-id', 'Configurando sua Conta', 2);

-- 3. Criar Aulas para Curso 1
INSERT INTO lessons (id, module_id, title, content, "order")
VALUES 
  ('l1-m1', 'm1-c1', 'Bem-vindo ao Parceiros Promo', 'Nesta aula você conhecerá a história da Amo Promo e como nosso ecossistema ajuda afiliados a escalar seus ganhos através de tecnologia e suporte dedicado.', 1),
  ('l2-m1', 'm1-c1', 'Como funciona o mercado de afiliados de viagem', 'Exploramos os principais players, sazonalidade e como se posicionar para ganhar comissões em cada etapa da jornada do viajante.', 2),
  ('l3-m2', 'm2-c1', 'Criando seus links rastreáveis', 'Passo a passo técnico para gerar links, usar parâmetros de acompanhamento e integrar com seus canais de divulgação.', 1);

-- 4. Criar Módulos para Curso 2
INSERT INTO modules (id, course_id, title, "order")
VALUES 
  ('m1-c2', 'c2-id', 'Estratégia de Conteúdo', 1);

-- 5. Criar Aulas para Curso 2
INSERT INTO lessons (id, module_id, title, content, "order")
VALUES 
  ('l1-m1-c2', 'm1-c2', 'Pesquisa de Palavras-chave de Intenção', 'Aprenda a encontrar termos que os viajantes buscam quando estão prontos para comprar passagens ou reservar seguros.', 1);
