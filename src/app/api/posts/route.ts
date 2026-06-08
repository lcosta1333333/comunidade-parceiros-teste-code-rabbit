import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || null;
    const mode = searchParams.get("mode") || "recent";

    const limit = mode === "hot" ? 50 : 20;

    const sql = `
      SELECT 
        p.id, p.title, p.subtitle, p.author_id, p.author_name, p.created_at, p.image_url,
        p.course_id, p.lesson_id, p.course_title, p.lesson_title, p.video_url,
        pr.name AS author_profile_name, pr.avatar_url AS author_avatar_url,
        (SELECT COUNT(*)::integer FROM comments c WHERE c.post_id = p.id) AS comment_count,
        (SELECT COUNT(*)::integer FROM likes l WHERE l.post_id = p.id) AS likes_count,
        CASE WHEN $1::uuid IS NOT NULL AND EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = $1::uuid) THEN TRUE ELSE FALSE END AS is_liked
      FROM posts p
      LEFT JOIN profiles pr ON p.author_id = pr.id
      WHERE ($3::text = 'unanswered' AND (SELECT COUNT(*) FROM comments c2 WHERE c2.post_id = p.id) = 0) OR ($3::text <> 'unanswered')
      ORDER BY p.created_at DESC
      LIMIT $2
    `;

    const { rows } = await query(sql, [userId, limit, mode]);

    const mapped = rows.map((post: any) => ({
      id: post.id,
      title: post.title,
      subtitle: post.subtitle,
      imageUrl: post.image_url,
      author: {
        id: post.author_id,
        name: post.author_profile_name || post.author_name || "Anônimo",
        avatarUrl: post.author_avatar_url,
      },
      createdAt: post.created_at,
      commentCount: post.comment_count,
      likesCount: post.likes_count,
      isLiked: post.is_liked,
      courseId: post.course_id,
      lessonId: post.lesson_id,
      courseTitle: post.course_title,
      lessonTitle: post.lesson_title,
      videoUrl: post.video_url,
    }));

    if (mode === "hot") {
      const now = Date.now();
      const hotPosts = mapped
        .map((p: any) => {
          const ageHours = (now - new Date(p.createdAt).getTime()) / 3600000;
          const score = (p.likesCount * 2 + p.commentCount * 3) / Math.pow(ageHours + 2, 1.2);
          return { ...p, _score: score };
        })
        .sort((a: any, b: any) => b._score - a._score)
        .slice(0, 20)
        .map(({ _score, ...p }: any) => p);

      return NextResponse.json(hotPosts);
    }

    return NextResponse.json(mapped);
  } catch (err: any) {
    console.error("❌ [API POSTS GET] Error fetching posts:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Não autorizado", { status: 401 });
    }

    const body = await request.json();
    const { 
      title, subtitle, body: postBody, imageUrl, 
      courseId, lessonId, courseTitle, lessonTitle, videoUrl 
    } = body;

    if (!title || !postBody) {
      return new NextResponse("Título e corpo são obrigatórios", { status: 400 });
    }

    // Fetch author profile
    const { rows: profiles } = await query(
      "SELECT name FROM profiles WHERE id = $1",
      [session.user.id]
    );
    const authorName = profiles[0]?.name || session.user.name || "Anônimo";

    const insertSql = `
      INSERT INTO posts (
        title, subtitle, body, author_id, author_name, image_url, 
        course_id, lesson_id, course_title, lesson_title, video_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, created_at
    `;

    const { rows: inserted } = await query(insertSql, [
      title, subtitle, postBody, session.user.id, authorName, imageUrl || null,
      courseId || null, lessonId || null, courseTitle || null, lessonTitle || null, videoUrl || null
    ]);

    return NextResponse.json({
      id: inserted[0].id,
      createdAt: inserted[0].created_at,
    });
  } catch (err: any) {
    console.error("❌ [API POSTS POST] Error creating post:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}
