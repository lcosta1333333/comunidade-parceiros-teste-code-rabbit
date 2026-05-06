/**
 * database.ts
 * 
 * Tipagem das tabelas do banco Supabase.
 * FONTE DA VERDADE — reflete o schema real usado nas queries da aplicação.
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
          is_admin: boolean;
          created_at: string;
          xp: number;
        };
        Insert: {
          id: string;
          name: string;
          avatar_url?: Nullable<string>;
          is_admin?: boolean;
          xp?: number;
        };
        Update: {
          id?: string;
          name?: string;
          avatar_url?: Nullable<string>;
          is_admin?: boolean;
          xp?: number;
        };
      };

      // === COMUNIDADE: Posts ===
      posts: {
        Row: {
          id: string;
          author_id: string;
          author_name: Nullable<string>;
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
          post_id: string;
          author_id: string;
          author_name: Nullable<string>;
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
          post_id: string;
          user_id: string;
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
          follower_id: string;
          following_id: string;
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
          thumbnail_url: Nullable<string>;
          created_at: string;
          category_id: Nullable<string>;
        };
        Insert: {
          title: string;
          description?: string;
          thumbnail_url?: string;
          category_id?: string;
        };
      };

      // === CURSOS: Categorias ===
      course_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
        };
        Insert: {
          name: string;
          slug: string;
        };
      };

      // === CURSOS: Módulos ===
      modules: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          course_id: string;
          title: string;
          order_index: number;
        };
      };

      // === CURSOS: Aulas ===
      lessons: {
        Row: {
          id: string;
          module_id: string;
          title: string;
          content_url: Nullable<string>;
          body: Nullable<string>;
          order_index: number;
          duration_minutes: Nullable<number>;
          created_at: string;
        };
        Insert: {
          module_id: string;
          title: string;
          content_url?: string;
          body?: string;
          order_index: number;
          duration_minutes?: number;
        };
      };

      // === PROGRESSO: Aulas Concluídas ===
      user_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          completed_at: string;
        };
        Insert: {
          user_id: string;
          lesson_id: string;
        };
      };

      // === GAMIFICAÇÃO: Stats ===
      user_stats: {
        Row: {
          user_id: string;
          total_points: number;
          level: number;
          last_active_at: string;
        };
        Insert: {
          user_id: string;
          total_points?: number;
          level?: number;
        };
      };

      // === GAMIFICAÇÃO: Campanhas ===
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
          name: string;
          description?: string;
          start_date: string;
          end_date: string;
          status?: 'draft' | 'active' | 'finished';
          rules_text?: string;
          banner_url?: string;
          show_ranking?: boolean;
        };
        Update: {
          status?: 'draft' | 'active' | 'finished';
          name?: string;
          description?: string;
          start_date?: string;
          end_date?: string;
          rules_text?: string;
          banner_url?: string;
          show_ranking?: boolean;
        };
      };

      // === GAMIFICAÇÃO: Missões ===
      campaign_missions: {
        Row: {
          id: string;
          campaign_id: string;
          title: string;
          description: string;
          xp_reward: number;
          proof_type: Nullable<'image' | 'text' | 'link' | 'any'>;
          status: 'active' | 'inactive';
          order: number;
          validation_type: 'manual' | 'auto';
          proof_required: boolean;
          allow_resubmission: boolean;
          max_resubmissions: number;
          max_completions: Nullable<number>;
          created_at: string;
        };
        Insert: {
          campaign_id: string;
          title: string;
          description: string;
          xp_reward: number;
          proof_type?: Nullable<'image' | 'text' | 'link' | 'any'>;
          status?: 'active' | 'inactive';
          order?: number;
          validation_type?: 'manual' | 'auto';
          proof_required?: boolean;
          allow_resubmission?: boolean;
          max_resubmissions?: number;
          max_completions?: Nullable<number>;
        };
      };

      // === GAMIFICAÇÃO: Submissões de Prova ===
      user_mission_submissions: {
        Row: {
          id: string;
          user_id: string;
          mission_id: string;
          proof_data: any; // JSONB { text?, url?, image_url? }
          status: 'pending' | 'approved' | 'rejected';
          reviewed_by: Nullable<string>;
          reviewed_at: Nullable<string>;
          rejection_reason: Nullable<string>;
          submitted_at: string;
        };
        Insert: {
          user_id: string;
          mission_id: string;
          proof_data: any;
          status?: 'pending' | 'approved' | 'rejected';
        };
      };

      // === GAMIFICAÇÃO: XP da Campanha ===
      user_campaign_xp: {
        Row: {
          user_id: string;
          campaign_id: string;
          xp: number;
          last_updated: string;
        };
        Insert: {
          user_id: string;
          campaign_id: string;
          xp?: number;
        };
      };

      // === ADMIN: Audit Log ===
      admin_audit_log: {
        Row: {
          id: string;
          performed_by: string;
          action: string;
          target_type: string;
          target_id: Nullable<string>;
          meta: any;
          created_at: string;
        };
        Insert: {
          performed_by: string;
          action: string;
          target_type: string;
          target_id?: string;
          meta?: any;
        };
      };

      // === COMUNIDADE: Anúncios ===
      announcements: {
        Row: {
          id: string;
          title: string;
          content: string;
          type: 'info' | 'warning' | 'promotion' | 'award';
          link_url: Nullable<string>;
          is_active: boolean;
          created_at: string;
          expires_at: Nullable<string>;
        };
        Insert: {
          title: string;
          content: string;
          type: 'info' | 'warning' | 'promotion' | 'award';
          link_url?: string;
          expires_at?: string;
        };
      };

      // === NOTIFICAÇÕES: Sistema Tempo Real ===
      notifications: {
        Row: {
          id: string;
          user_id: string;
          actor_id: Nullable<string>;
          type:
            | 'mission_approved'
            | 'mission_rejected'
            | 'post_liked'
            | 'post_commented'
            | 'new_follower'
            | 'new_campaign'
            | 'rank_up'
            | 'comment'
            | 'reply'
            | 'mention'
            | 'like'
            | 'post_fixed';
          target_id: Nullable<string>;
          title: string;
          message: string;
          link: Nullable<string>;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          actor_id?: Nullable<string>;
          type:
            | 'mission_approved'
            | 'mission_rejected'
            | 'post_liked'
            | 'post_commented'
            | 'new_follower'
            | 'new_campaign'
            | 'rank_up'
            | 'comment'
            | 'reply'
            | 'mention'
            | 'like'
            | 'post_fixed';
          target_id?: Nullable<string>;
          title: string;
          message: string;
          link?: Nullable<string>;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          actor_id?: Nullable<string>;
          type?:
            | 'mission_approved'
            | 'mission_rejected'
            | 'post_liked'
            | 'post_commented'
            | 'new_follower'
            | 'new_campaign'
            | 'rank_up'
            | 'comment'
            | 'reply'
            | 'mention'
            | 'like'
            | 'post_fixed';
          target_id?: Nullable<string>;
          title?: string;
          message?: string;
          link?: Nullable<string>;
          is_read?: boolean;
          created_at?: string;
        };
      };
    };
  };
}
