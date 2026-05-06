/**
 * database.ts
 * 
 * Tipagem das tabelas do banco Supabase.
 * FONTE DA VERDADE — reflete o schema real usado nas queries da aplicação.
 * 
 * Tabelas mapeadas: profiles, posts, comments, likes, follows,
 * courses, modules, lessons, user_progress, user_stats
 */

import { Nullable } from './common';

export interface Database {
  public: {
    Tables: {
      // === CORE: Perfis ===
      profiles: {
        Row: {
          id: string;                      // FK → auth.users.id
          name: string;
          avatar_url: Nullable<string>;
          is_admin: boolean;               // Novo: flag de administrador
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          avatar_url?: Nullable<string>;
          is_admin?: boolean;
        };
      };

      // === COMUNIDADE: Posts ===
      posts: {
        Row: {
          id: string;
          author_id: string;               // FK → profiles.id
          author_name: Nullable<string>;    // Denormalized fallback
          title: string;
          subtitle: Nullable<string>;
          body: string;
          created_at: string;
        };
        Insert: {
          title: string;
          subtitle?: string;
          body: string;
          author_id?: string;
        };
      };

      // === COMUNIDADE: Comentários ===
      comments: {
        Row: {
          id: string;
          post_id: string;                 // FK → posts.id
          author_id: string;               // FK → profiles.id
          author_name: Nullable<string>;   // Denormalized fallback
          body: string;
          created_at: string;
        };
        Insert: {
          post_id: string;
          body: string;
          author_id?: string;
        };
      };

      // === COMUNIDADE: Likes ===
      likes: {
        Row: {
          id: string;
          post_id: string;                 // FK → posts.id
          user_id: string;                 // FK → profiles.id
        };
        Insert: {
          post_id: string;
          user_id: string;
        };
      };

      // === SOCIAL: Follows ===
      follows: {
        Row: {
          id: string;
          follower_id: string;             // FK → profiles.id
          following_id: string;            // FK → profiles.id
          created_at: string;
        };
        Insert: {
          follower_id: string;
          following_id: string;
        };
      };

      // === CURSOS: Cursos ===
      courses: {
        Row: {
          id: string;
          title: string;
          description: Nullable<string>;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          title: string;
          description?: string;
          is_published?: boolean;
        };
      };

      // === CURSOS: Módulos ===
      modules: {
        Row: {
          id: string;
          course_id: string;               // FK → courses.id
          title: string;
          order: number;
        };
        Insert: {
          course_id: string;
          title: string;
          order: number;
        };
      };

      // === CURSOS: Aulas ===
      lessons: {
        Row: {
          id: string;
          module_id: string;               // FK → modules.id
          title: string;
          content: Nullable<string>;
          video_url: Nullable<string>;     // Adicionado
          order: number;
        };
        Insert: {
          module_id: string;
          title: string;
          content?: string;
          video_url?: string;
          order: number;
        };
      };

      // === CURSOS: Materiais de Apoio ===
      lesson_materials: {
        Row: {
          id: string;
          lesson_id: string;               // FK → lessons.id
          type: 'file' | 'link';
          title: string;
          url: string;
          created_at: string;
        };
        Insert: {
          lesson_id: string;
          type: 'file' | 'link';
          title: string;
          url: string;
        };
      };

      // === CURSOS: Progresso do Usuário ===
      user_progress: {
        Row: {
          id: string;
          user_id: string;                 // FK → auth.users.id
          lesson_id: string;               // FK → lessons.id
          completed: boolean;
          completed_at: string;
        };
        Insert: {
          user_id: string;
          lesson_id: string;
          completed?: boolean;
        };
      };

      // === GAMIFICAÇÃO: Estatísticas do Usuário ===
      user_stats: {
        Row: {
          user_id: string;                 // FK → profiles.id
          weekly_points: number;
          monthly_points: number;
          total_points: number;
        };
      };

      // === MODERAÇÃO: Denúncias ===
      reports: {
        Row: {
          id: string;
          reporter_id: string;             // FK → profiles.id
          target_type: 'post' | 'comment';
          target_id: string;               // UUID do post ou comentário
          reason: string;
          status: 'pending' | 'resolved' | 'ignored';
          created_at: string;
        };
        Insert: {
          reporter_id: string;
          target_type: 'post' | 'comment';
          target_id: string;
          reason: string;
        };
      };

      // === CAMPANHAS: Campanhas ===
      campaigns: {
        Row: {
          id: string;
          name: string;
          description: Nullable<string>;
          start_date: string;
          end_date: string;
          status: 'draft' | 'active' | 'finished';
          rules_text: Nullable<string>;
          banner_url: Nullable<string>;
          show_ranking: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: Nullable<string>;
          start_date: string;
          end_date: string;
          status?: 'draft' | 'active' | 'finished';
          rules_text?: Nullable<string>;
          banner_url?: Nullable<string>;
          show_ranking?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          description?: Nullable<string>;
          start_date?: string;
          end_date?: string;
          status?: 'draft' | 'active' | 'finished';
          rules_text?: Nullable<string>;
          banner_url?: Nullable<string>;
          show_ranking?: boolean;
        };
      };

      // === CAMPANHAS: Missões ===
      campaign_missions: {
        Row: {
          id: string;
          campaign_id: string;            // FK → campaigns.id
          title: string;
          description: Nullable<string>;
          xp_reward: number;
          validation_type: 'manual' | 'auto';
          proof_required: boolean;
          proof_type: Nullable<'image' | 'text' | 'link' | 'any'>;
          max_completions: Nullable<number>;
          order: number;
          status: 'active' | 'inactive';
          created_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          title: string;
          description?: Nullable<string>;
          xp_reward?: number;
          validation_type?: 'manual' | 'auto';
          proof_required?: boolean;
          proof_type?: Nullable<'image' | 'text' | 'link' | 'any'>;
          max_completions?: Nullable<number>;
          order?: number;
          status?: 'active' | 'inactive';
        };
        Update: {
          id?: string;
          campaign_id?: string;
          title?: string;
          description?: Nullable<string>;
          xp_reward?: number;
          validation_type?: 'manual' | 'auto';
          proof_required?: boolean;
          proof_type?: Nullable<'image' | 'text' | 'link' | 'any'>;
          max_completions?: Nullable<number>;
          order?: number;
          status?: 'active' | 'inactive';
        };
      };

      // === COMUNICADOS: Mini CMS ===
      announcements: {
        Row: {
          id: string;
          title: string;
          content: Nullable<string>;
          type: string;
          variant: string;
          icon: Nullable<string>;
          cta_label: Nullable<string>;
          cta_link: Nullable<string>;
          is_dismissible: boolean;
          priority: number;
          target_role: string;
          start_at: string;
          end_at: Nullable<string>;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          content?: Nullable<string>;
          type?: string;
          variant?: string;
          icon?: Nullable<string>;
          cta_label?: Nullable<string>;
          cta_link?: Nullable<string>;
          is_dismissible?: boolean;
          priority?: number;
          target_role?: string;
          start_at?: string;
          end_at?: Nullable<string>;
        };
        Update: {
          id?: string;
          title?: string;
          content?: Nullable<string>;
          type?: string;
          variant?: string;
          icon?: Nullable<string>;
          cta_label?: Nullable<string>;
          cta_link?: Nullable<string>;
          is_dismissible?: boolean;
          priority?: number;
          target_role?: string;
          start_at?: string;
          end_at?: Nullable<string>;
        };
      };
    };
    Views: {
      vw_courses_with_lesson_count: {
        Row: {
          id: string;
          title: string;
          description: Nullable<string>;
          is_published: boolean;
          created_at: string;
          total_lessons: number;
        };
      };
    };
  };
}
