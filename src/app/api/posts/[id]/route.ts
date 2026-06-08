import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { query } from "@/lib/db";
import { supabase } from "@/lib/supabase/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId") || null;

    // 1. Fetch post and author profile
    const postSql = `
      SELECT 
        p.id, p.title, p.subtitle, p.body, p.author_name, p.author_id, p.created_at, p.image_url,
        p.course_id, p.lesson_id, p.course_title, p.lesson_title, p.video_url,
        pr.name AS author_profile_name, pr.avatar_url AS author_avatar_url
      FROM posts p
      LEFT JOIN profiles pr ON p.author_id = pr.id
      WHERE p.id = $1
    `;
    const { rows: posts } = await query(postSql, [postId]);
    const post = posts[0];

    if (!post) {
      return new NextResponse("POST_NOT_FOUND", { status: 404 });
    }

    // 2. Fetch comments and profiles
    const commentsSql = `
      SELECT 
        c.id, c.body, c.author_name, c.author_id, c.created_at, c.parent_id,
        pr.name AS author_profile_name, pr.avatar_url AS author_avatar_url
      FROM comments c
      LEFT JOIN profiles pr ON c.author_id = pr.id
      WHERE c.post_id = $1
      ORDER BY c.created_at ASC
    `;
    const { rows: comments } = await query(commentsSql, [postId]);

    // 3. Fetch likes count
    const { rows: likesCountRows } = await query(
      "SELECT COUNT(*)::integer AS count FROM likes WHERE post_id = $1",
      [postId]
    );
    const likesCount = likesCountRows[0]?.count || 0;

    // 4. Fetch user like status
    let isLiked = false;
    if (userId) {
      const { rows: isLikedRows } = await query(
        "SELECT EXISTS(SELECT 1 FROM likes WHERE post_id = $1 AND user_id = $2) AS is_liked",
        [postId, userId]
      );
      isLiked = isLikedRows[0]?.is_liked || false;
    }

    const rawComments = comments.map((c: any) => ({
      id: c.id,
      body: c.body,
      parentId: c.parent_id,
      author: {
        id: c.author_id,
        name: c.author_profile_name || c.author_name || "Anônimo",
        avatarUrl: c.author_avatar_url || null,
      },
      createdAt: c.created_at,
      replies: [],
    }));

    // Build comment tree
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

    const responseData = {
      id: post.id,
      title: post.title,
      subtitle: post.subtitle,
      imageUrl: post.image_url,
      body: post.body,
      author: {
        id: post.author_id,
        name: post.author_profile_name || post.author_name || "Anônimo",
        avatarUrl: post.author_avatar_url || null,
      },
      createdAt: post.created_at,
      commentCount: rawComments.length,
      comments: commentTree,
      likesCount,
      isLiked,
      courseId: post.course_id,
      lessonId: post.lesson_id,
      courseTitle: post.course_title,
      lessonTitle: post.lesson_title,
      videoUrl: post.video_url,
    };

    return NextResponse.json(responseData);
  } catch (err: any) {
    console.error("❌ [API POST DETAIL GET] Error fetching post detail:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params;
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Não autorizado", { status: 401 });
    }

    // Verify ownership
    const { rows: postRows } = await query(
      "SELECT author_id FROM posts WHERE id = $1",
      [postId]
    );
    if (postRows.length === 0) {
      return new NextResponse("Post não encontrado", { status: 404 });
    }
    if (postRows[0].author_id !== session.user.id) {
      return new NextResponse("Proibido: você não é o autor deste post", { status: 403 });
    }

    const body = await request.json();
    const { 
      title, body: postBody, subtitle, imageUrl, 
      courseId, lessonId, courseTitle, lessonTitle, videoUrl 
    } = body;

    if (!title || !postBody) {
      return new NextResponse("Título e corpo são obrigatórios", { status: 400 });
    }

    const updateSql = `
      UPDATE posts SET 
        title = $1, body = $2, subtitle = $3, image_url = $4,
        course_id = $5, lesson_id = $6, course_title = $7, lesson_title = $8, video_url = $9
      WHERE id = $10 AND author_id = $11
      RETURNING id, title, subtitle, author_id, author_name, created_at, course_id, lesson_id, course_title, lesson_title, video_url
    `;

    const { rows: updated } = await query(updateSql, [
      title, postBody, subtitle || null, imageUrl || null,
      courseId || null, lessonId || null, courseTitle || null, lessonTitle || null, videoUrl || null,
      postId, session.user.id
    ]);

    const post = updated[0];

    return NextResponse.json({
      id: post.id,
      title: post.title,
      subtitle: post.subtitle || "",
      author: {
        id: post.author_id,
        name: post.author_name || "Membro",
      },
      likesCount: 0,
      commentCount: 0,
      isLiked: false,
      createdAt: post.created_at,
      courseId: post.course_id,
      lessonId: post.lesson_id,
      courseTitle: post.course_title,
      lessonTitle: post.lesson_title,
      videoUrl: post.video_url,
    });
  } catch (err: any) {
    console.error("❌ [API POST DETAIL PUT] Error updating post:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params;
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Não autorizado", { status: 401 });
    }

    // Check if admin
    const { rows: profileRows } = await query(
      "SELECT is_admin FROM profiles WHERE id = $1",
      [session.user.id]
    );
    const isAdmin = profileRows[0]?.is_admin || false;

    // Check ownership
    const { rows: postRows } = await query(
      "SELECT author_id, image_url FROM posts WHERE id = $1",
      [postId]
    );

    if (postRows.length === 0) {
      return new NextResponse("Post não encontrado", { status: 404 });
    }

    const isAuthor = postRows[0].author_id === session.user.id;
    const imageUrl = postRows[0].image_url;

    if (!isAuthor && !isAdmin) {
      return new NextResponse("Proibido: você não possui permissão para excluir este post", { status: 403 });
    }

    // Delete post in Postgres
    await query("DELETE FROM posts WHERE id = $1", [postId]);

    // Attempt storage cleanup (fail-safe) using Supabase SDK
    if (imageUrl) {
      try {
        const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET_FEED || 'feed_posts';
        const pathPart = imageUrl.split(`/${bucketName}/`)[1];
        if (pathPart) {
          await supabase.storage.from(bucketName).remove([pathPart]);
          console.log("Cleanup do Storage concluído para:", pathPart);
        }
      } catch (storageError) {
        console.warn("Falha ao remover arquivo do storage (fail-safe):", storageError);
      }
    }

    return new NextResponse("Post excluído com sucesso", { status: 200 });
  } catch (err: any) {
    console.error("❌ [API POST DETAIL DELETE] Error deleting post:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}
