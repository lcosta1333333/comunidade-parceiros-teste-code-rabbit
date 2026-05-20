import { supabase } from "@/lib/supabase/client";
import { PostDetail } from "@/features/posts/types";

export const getPostDetail = async (postId: string, userId?: string): Promise<PostDetail> => {
  const { data, error } = await supabase
    .from('posts')
    .select(`
      id, title, subtitle, body, author_name, author_id, created_at, image_url,
      is_published, deleted_at, archived_at,
      course_id, lesson_id, course_title, lesson_title, video_url,
      profiles:author_id (name, avatar_url),
      comments (
        id, body, author_name, author_id, created_at, parent_id,
        profiles:author_id (name, avatar_url)
      ),
      likesCount:likes(count)
    `)
    .eq('id', postId)
    .eq('is_published', true)
    .is('deleted_at', null)
    .is('archived_at', null)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('POST_NOT_FOUND');
    }
    throw new Error(error.message);
  }

  // Mapeamento inicial e linear dos comentários
  const rawComments = (data.comments || []).map((c: any) => {
    const profile = Array.isArray(c.profiles) ? c.profiles[0] : c.profiles;

    return {
      id: c.id,
      body: c.body,
      parentId: c.parent_id,
      author: { 
        id: c.author_id,
        name: profile?.name || c.author_name || "Anônimo",
        avatarUrl: profile?.avatar_url
      },
      createdAt: c.created_at,
      replies: []
    };
  });
 
  // Construção da Árvore de Comentários (Limitado a 2 níveis para UX simplificada)
  const commentMap = new Map();
  const commentTree: any[] = [];
 
  rawComments.forEach((c: any) => commentMap.set(c.id, c));
 
  rawComments.forEach((c: any) => {
    if (c.parentId && commentMap.has(c.parentId)) {
      commentMap.get(c.parentId).replies.push(c);
    } else {
      commentTree.push(c);
    }
  });
 
  // Ordenação cronológica
  commentTree.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  commentTree.forEach(c => {
    c.replies.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  });
 
  const postProfile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
 
  return {
    id: data.id,
    title: data.title,
    subtitle: data.subtitle,
    imageUrl: data.image_url,
    body: data.body,
    author: {
      id: data.author_id,
      name: postProfile?.name || data.author_name || "Anônimo",
      avatarUrl: postProfile?.avatar_url,
    },
    createdAt: data.created_at,
    commentCount: rawComments.length,
    comments: commentTree,
    likesCount: data.likesCount?.[0]?.count || 0,
    isLiked: false, 
    courseId: data.course_id,
    lessonId: data.lesson_id,
    courseTitle: data.course_title,
    lessonTitle: data.lesson_title,
    videoUrl: data.video_url,
  };
};
