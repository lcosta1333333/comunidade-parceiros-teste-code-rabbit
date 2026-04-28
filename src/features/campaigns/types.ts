import { Database } from '@/types/database';

export type Campaign = Database['public']['Tables']['campaigns']['Row'];
export type CampaignStatus = Campaign['status'];
