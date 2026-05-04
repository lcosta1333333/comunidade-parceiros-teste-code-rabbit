// api.ts
import { supabase } from '@/lib/supabase/client';
import { Course, Module, Lesson, UserProgress } from './types';

export const coursesApi = {
  // Buscar lista de cursos publicados com contagem de aulas
  async getCourses() {
    const { data: courses, error: coursesError } = await supabase
      .from('vw_courses_with_lesson_count')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (coursesError) throw coursesError;

    return courses || [];
  },

  // Buscar trilhas de aprendizado
  async getLearningPaths() {
    try {
      const { data: paths, error } = await supabase
        .from('learning_paths')
        .select(`
          *,
          path_courses (
            order,
            course:courses (*)
          )
        `)
        .order('created_at', { ascending: true });

      if (error) {
        // Tabela pode não existir ainda — retorna vazio sem poluir console
        console.debug('learning_paths indisponível:', error.message);
        return [];
      }
      
      // Transformar para um formato mais amigável
      return (paths || []).map(p => ({
        ...p,
        courses: p.path_courses
          .sort((a: any, b: any) => a.order - b.order)
          .map((pc: any) => pc.course)
      }));
    } catch {
      return [];
    }
  },

  // Buscar detalhes do curso (modulos e aulas incluidos)
  async getCourseDetail(courseId: string) {
    // Busca o curso
    const courseRes = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (courseRes.error) throw courseRes.error;

    // Busca módulos
    const modulesRes = await supabase
      .from('modules')
      .select('*')
      .eq('course_id', courseId)
      .order('order', { ascending: true });

    if (modulesRes.error) throw modulesRes.error;

    // Busca todas as aulas dos módulos
    const moduleIds = modulesRes.data.map(m => m.id);
    const lessonsRes = await supabase
      .from('lessons')
      .select('*')
      .in('module_id', moduleIds)
      .order('order', { ascending: true });

    if (lessonsRes.error) throw lessonsRes.error;

    // Busca materiais das aulas (tabela pode não existir ainda)
    const lessonIds = lessonsRes.data.map(l => l.id);
    let materials: any[] = [];
    try {
      const { data: materialsData, error: materialsError } = await supabase
        .from('lesson_materials')
        .select('*')
        .in('lesson_id', lessonIds);

      if (!materialsError) {
        materials = materialsData || [];
      } else {
        console.debug('lesson_materials indisponível:', materialsError.message);
      }
    } catch {
      // tabela inexistente — prossegue com array vazio
    }

    // Sort lessons correctly: by module index in modulesRes and then by order
    const moduleOrderMap = new Map(modulesRes.data.map((m, index) => [m.id, index]));
    const sortedLessons = [...(lessonsRes.data || [])].map(lesson => ({
      ...lesson,
      materials: materials?.filter(m => m.lesson_id === lesson.id) || []
    })).sort((a, b) => {
      const moduleAOrder = moduleOrderMap.get(a.module_id) ?? 0;
      const moduleBOrder = moduleOrderMap.get(b.module_id) ?? 0;
      
      if (moduleAOrder !== moduleBOrder) {
        return moduleAOrder - moduleBOrder;
      }
      return a.order - b.order;
    });

    return {
      course: courseRes.data as Course,
      modules: modulesRes.data as Module[],
      lessons: sortedLessons as Lesson[],
    };
  },

  // Buscar progresso do usuario para um curso especifico
  async getUserProgress(userId: string) {
    const { data, error } = await supabase
      .from('user_progress')
      .select('lesson_id, completed, completed_at')
      .eq('user_id', userId);

    if (error) throw error;
    return data as UserProgress[];
  },

  // Marcar aula como concluida (ou remover conclusao se necessario)
  async toggleLessonProgress(userId: string, lessonId: string, completed: boolean) {
    if (completed) {
      const { error } = await supabase
        .from('user_progress')
        .upsert({ user_id: userId, lesson_id: lessonId, completed: true })
        .select();
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('user_progress')
        .delete()
        .match({ user_id: userId, lesson_id: lessonId });
      if (error) throw error;
    }
  },

  // --- ADMIN API ---
  async adminCreateCourse(course: Partial<Course>) {
    const { data, error } = await supabase
      .from('courses')
      .insert(course)
      .select()
      .single();
    if (error) throw error;
    return data as Course;
  },

  async adminUpdateCourse(courseId: string, updates: Partial<Course>) {
    const { data, error } = await supabase
      .from('courses')
      .update(updates)
      .eq('id', courseId)
      .select()
      .single();
    if (error) throw error;
    return data as Course;
  },

  async adminDeleteCourse(courseId: string) {
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', courseId);
    if (error) throw error;
  },

  async adminCreateModule(module: Partial<Module>) {
    const { data, error } = await supabase
      .from('modules')
      .insert(module)
      .select()
      .single();
    if (error) throw error;
    return data as Module;
  },

  async adminUpdateModule(moduleId: string, updates: Partial<Module>) {
    const { data, error } = await supabase
      .from('modules')
      .update(updates)
      .eq('id', moduleId)
      .select()
      .single();
    if (error) throw error;
    return data as Module;
  },

  async adminDeleteModule(moduleId: string) {
    const { error } = await supabase
      .from('modules')
      .delete()
      .eq('id', moduleId);
    if (error) throw error;
  },

  async adminCreateLesson(lesson: Partial<Lesson>) {
    const { data, error } = await supabase
      .from('lessons')
      .insert(lesson)
      .select()
      .single();
    if (error) throw error;
    return data as Lesson;
  },

  async adminUpdateLesson(lessonId: string, updates: Partial<Lesson>) {
    const { data, error } = await supabase
      .from('lessons')
      .update(updates)
      .eq('id', lessonId)
      .select()
      .single();
    if (error) throw error;
    return data as Lesson;
  },

  async adminDeleteLesson(lessonId: string) {
    const { error } = await supabase
      .from('lessons')
      .delete()
      .eq('id', lessonId);
    if (error) throw error;
  },

  async adminAddLessonMaterial(material: any) {
    const { data, error } = await supabase
      .from('lesson_materials')
      .insert(material)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async adminDeleteLessonMaterial(materialId: string) {
    const { error } = await supabase
      .from('lesson_materials')
      .delete()
      .eq('id', materialId);
    if (error) throw error;
  },

  async uploadMaterialFile(file: File) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
    const filePath = `materials/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('course-materials')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('course-materials')
      .getPublicUrl(filePath);

    return publicUrl;
  }
};
