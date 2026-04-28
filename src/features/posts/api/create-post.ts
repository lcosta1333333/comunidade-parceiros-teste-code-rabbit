import { supabase } from "@/lib/supabase/client";
import { PostCreateInput } from "../types";

export const createPost = async (input: PostCreateInput) => {
  const insertData: any = {
    title: input.title,
    subtitle: input.subtitle,
    body: input.body,
    image_url: input.imageUrl,
    author_id: input.authorId,
    course_id: input.courseId,
    lesson_id: input.lessonId,
    course_title: input.courseTitle,
    lesson_title: input.lessonTitle,
    video_url: input.videoUrl,
  };

  if (input.id) insertData.id = input.id;

  const { data, error } = await supabase
    .from("posts")
    .insert(insertData)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
