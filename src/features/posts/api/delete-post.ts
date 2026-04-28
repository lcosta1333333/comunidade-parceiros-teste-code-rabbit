import { supabase } from "@/lib/supabase/client";

export async function deletePost(postId: string, imageUrl?: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("Not authenticated");

  // Primeiro verificar se o usuário é o autor ou admin
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", session.user.id)
    .single();
    
  const isAdmin = profile?.is_admin || false;

  let query = supabase.from("posts").delete().eq("id", postId);
  
  if (!isAdmin) {
    query = query.eq("author_id", session.user.id);
  }

  // 1. Executar a deleção no banco de dados primeiro (conforme requisito)
  const { error } = await query;
  if (error) throw error;

  // 2. Se houver imagem, tentar limpar do storage (fail-safe)
  if (imageUrl) {
    try {
      // Extrair o path do Storage a partir da URL pública
      const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_FEED || 'feed_posts';
      const pathPart = imageUrl.split(`/${bucketName}/`)[1];
      
      if (pathPart) {
        await supabase.storage
          .from(bucketName)
          .remove([pathPart]);
        console.log("Cleanup do Storage concluído para:", pathPart);
      }
    } catch (storageError) {
      // Falha silenciosa ou logada no storage para não travar a experiência se o post já sumiu
      console.warn("Falha ao remover arquivo do storage (fail-safe):", storageError);
    }
  }
}
