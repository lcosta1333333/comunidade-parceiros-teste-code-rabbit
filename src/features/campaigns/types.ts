import { Database } from '@/types/database';

export type Campaign = Database['public']['Tables']['campaigns']['Row'];
export type CampaignStatus = Campaign['status'];

export type Mission = Database['public']['Tables']['campaign_missions']['Row'];
export type MissionStatus = Mission['status'];
export type ProofType = NonNullable<Mission['proof_type']>;

export type MissionSubmission = Database['public']['Tables']['user_mission_submissions']['Row'];
export type SubmissionStatus = MissionSubmission['status'];

export interface ProofData {
  text?: string | null;
  url?: string | null;
  image_url?: string | null;
}

export type MissionSubmissionWithDetails = MissionSubmission & {
  proof_data: ProofData | null;
  user: {
    name: string;
    avatar_url: string | null;
  };
  mission: Mission & {
    campaign: Campaign;
  };
};

export type ActiveCampaign = Campaign & {
  missions: (Mission & { 
    completed?: boolean;
    latest_submission?: MissionSubmission | null;
    submissions_count?: number;
  })[];
};

export interface CampaignMember {
  id: string;
  name: string;
  avatarUrl: string | null;
  points: number;
}
