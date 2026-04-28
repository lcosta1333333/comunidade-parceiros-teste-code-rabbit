export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  is_published: boolean;
  created_at: string;
  total_lessons: number;
  category: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  duration_minutes: number;
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  badge_url?: string;
  courses?: Course[];
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  order: number;
}

export interface LessonMaterial {
  id: string;
  lesson_id: string;
  type: 'file' | 'link';
  title: string;
  url: string;
  created_at: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content: string;
  video_url: string | null;
  order: number;
  materials?: LessonMaterial[];
}

export interface UserProgress {
  lesson_id: string;
  completed: boolean;
  completed_at?: string;
}

export interface CourseWithProgress extends Course {
  modules: (Module & {
    lessons: (Lesson & {
      completed: boolean;
    })[];
  })[];
  progress_percentage: number;
}
