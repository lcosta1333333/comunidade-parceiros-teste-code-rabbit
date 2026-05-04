import { Database } from '@/types/database';

export type Campaign = Database['public']['Tables']['campaigns']['Row'];
export type CampaignStatus = Campaign['status'];

export type Mission = Database['public']['Tables']['campaign_missions']['Row'];
export type MissionStatus = Mission['status'];
export type ProofType = NonNullable<Mission['proof_type']>;
