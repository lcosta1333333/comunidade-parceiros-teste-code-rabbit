import { supabase } from "@/lib/supabase/client";
import { PostDetail } from "@/features/posts/types";

export const getPostDetail = async (postId: string, _userId?: string): Promise<PostDetail> => {
  // Fetch post data (sem relacionamentos complexos)
  const { data, error } = await supabase
    .from('posts')
    .select(`
      id, title, subtitle, body, author_name, author_id, created_at, image_url,
      course_id, lesson_id, course_title, lesson_title, video_url,
      profiles:author_id (name, avatar_url)
    `)
    .eq('id', postId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('POST_NOT_FOUND');
    }
    throw new Error(error.message);
  }

  // Extrair perfil do autor diretamente do join na query principal
  const postProfile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;

  // Fetch comments
  const { data: commentsData } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  // Fetch likes count
  const { count: likesCount } = await supabase
    .from('likes')
    .select('id', { count: 'exact', head: true })
    .eq('post_id', postId);

  // Mapeamento dos comentários com busca de avatars dos autores
  const commentAuthorIds = [...new Set((commentsData || []).map((c: any) => c.author_id).filter(Boolean))];
  let commentProfiles: Record<string, any> = {};
  if (commentAuthorIds.length > 0) {
    const { data: cpData } = await supabase
      .from('profiles')
      .select('id, name, avatar_url')
      .in('id', commentAuthorIds);
    commentProfiles = Object.fromEntries((cpData || []).map((p: any) => [p.id, p]));
  }

  const rawComments = (commentsData || []).map((c: any) => {
    const cp = commentProfiles[c.author_id];
    return {
      id: c.id,
      body: c.body,
      parentId: c.parent_id,
      author: {
        id: c.author_id,
        name: cp?.name || c.author_name || "Anônimo",
        avatarUrl: cp?.avatar_url || null
      },
      createdAt: c.created_at,
      replies: []
    };
  });

  // Construção da Árvore de Comentários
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

  return {
    id: data.id,
    title: data.title,
    subtitle: data.subtitle,
    imageUrl: data.image_url,
    body: data.body,
    author: {
      id: data.author_id,
      name: postProfile?.name || data.author_name || "Anônimo",
      avatarUrl: postProfile?.avatar_url || null,
    },
    createdAt: data.created_at,
    commentCount: rawComments.length,
    comments: commentTree,
    likesCount: likesCount || 0,
    isLiked: false,
    courseId: data.course_id,
    lessonId: data.lesson_id,
    courseTitle: data.course_title,
    lessonTitle: data.lesson_title,
    videoUrl: data.video_url,
  };
};
