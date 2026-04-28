export interface PostAuthor {
  id?: string;
  name: string;
  avatarUrl?: string;
}

export interface PostCreateInput {
  id?: string;
  title: string;
  subtitle?: string;
  body: string;
  imageUrl?: string;
  authorId?: string;
  courseId?: string;
  lessonId?: string;
  courseTitle?: string;
  lessonTitle?: string;
  videoUrl?: string;
}

export interface PostSummary {
  id: string;
  author: PostAuthor;
  createdAt: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  commentCount: number;
  likesCount: number;
  isLiked: boolean;
  courseId?: string;
  lessonId?: string;
  courseTitle?: string;
  lessonTitle?: string;
  videoUrl?: string;
}

export interface PostComment {
  id: string;
  author: PostAuthor;
  createdAt: string;
  body: string;
  parentId?: string;
  replies?: PostComment[];
}

export interface PostDetail extends PostSummary {
  body: string;
  comments: PostComment[];
}
