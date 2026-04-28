import { supabase } from "@/lib/supabase/client";
import { PostSummary } from "../types";

export async function updatePost(
  postId: string, 
  title: string, 
  body: string, 
  subtitle?: string, 
  imageUrl?: string,
  courseId?: string,
  lessonId?: string,
  courseTitle?: string,
  lessonTitle?: string,
  videoUrl?: string
): Promise<PostSummary> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("Not authenticated");

  const updatePayload: Record<string, any> = { title, body };
  if (subtitle !== undefined) updatePayload.subtitle = subtitle;
  if (imageUrl !== undefined) updatePayload.image_url = imageUrl;
  
  // Lesson fields (always set if provided, allow clearing by passing empty string or null)
  updatePayload.course_id = courseId || null;
  updatePayload.lesson_id = lessonId || null;
  updatePayload.course_title = courseTitle || null;
  updatePayload.lesson_title = lessonTitle || null;
  updatePayload.video_url = videoUrl || null;

  const { data, error } = await supabase
    .from("posts")
    .update(updatePayload)
    .eq("id", postId)
    .eq("author_id", session.user.id)
    .select()
    .single();

  if (error) throw error;
  
  return {
    id: data.id,
    title: data.title,
    subtitle: data.subtitle || "",
    author: {
      id: data.author_id,
      name: data.author_name || "Membro",
    },
    likesCount: 0,
    commentCount: 0,
    isLiked: false,
    createdAt: data.created_at,
    courseId: data.course_id,
    lessonId: data.lesson_id,
    courseTitle: data.course_title,
    lessonTitle: data.lesson_title,
    videoUrl: data.video_url,
  };
}
