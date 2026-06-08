import { PostCreateInput } from "../types";

export const createPost = async (input: PostCreateInput) => {
  const insertData: any = {
    title: input.title,
    subtitle: input.subtitle,
    body: input.body,
    imageUrl: input.imageUrl,
    courseId: input.courseId,
    lessonId: input.lessonId,
    courseTitle: input.courseTitle,
    lessonTitle: input.lessonTitle,
    videoUrl: input.videoUrl,
  };

  if (input.id) insertData.id = input.id;

  const res = await fetch("/api/posts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(insertData),
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao criar post");
  }

  return res.json();
};
