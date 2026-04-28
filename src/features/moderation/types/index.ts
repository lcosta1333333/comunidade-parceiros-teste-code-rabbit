export type ReportStatus = 'pending' | 'resolved' | 'ignored';
export type ReportTargetType = 'post' | 'comment';

export interface Report {
  id: string;
  reporter_id: string;
  author_id: string; // ID do autor do conteúdo denunciado
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
}

export interface ReportWithDetails extends Report {
  reporter: {
    name: string;
    avatar_url: string | null;
  };
  target_author: {
    id: string;
    name: string;
    avatar_url: string | null;
  };
  target_preview?: string;
}
