import { useCMSContext } from "@/providers/cms-provider";

export interface CMSContent {
  id: string;
  content: string;
  category: string;
}

export function useCMS() {
  const context = useCMSContext();
  return context;
}
