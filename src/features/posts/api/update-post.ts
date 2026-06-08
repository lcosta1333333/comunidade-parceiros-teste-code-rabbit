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
  const updatePayload: Record<string, any> = { title, body };
  if (subtitle !== undefined) updatePayload.subtitle = subtitle;
  if (imageUrl !== undefined) updatePayload.imageUrl = imageUrl;
  
  updatePayload.courseId = courseId || null;
  updatePayload.lessonId = lessonId || null;
  updatePayload.courseTitle = courseTitle || null;
  updatePayload.lessonTitle = lessonTitle || null;
  updatePayload.videoUrl = videoUrl || null;

  const res = await fetch(`/api/posts/${postId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updatePayload),
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao atualizar post");
  }

  return res.json();
}
