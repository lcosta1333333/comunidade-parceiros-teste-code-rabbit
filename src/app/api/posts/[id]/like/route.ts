import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { query } from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params;
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Não autorizado", { status: 401 });
    }

    const userId = session.user.id;

    // 1. Get post author to notify
    const { rows: postRows } = await query(
      "SELECT author_id FROM posts WHERE id = $1",
      [postId]
    );
    const post = postRows[0];

    if (!post) {
      return new NextResponse("Post não encontrado", { status: 404 });
    }

    const authorId = post.author_id;

    // 2. Check if already liked
    const { rows: likeRows } = await query(
      "SELECT id FROM likes WHERE post_id = $1 AND user_id = $2",
      [postId, userId]
    );
    const existingLike = likeRows[0];

    if (existingLike) {
      // 3. Unlike: Delete like
      await query(
        "DELETE FROM likes WHERE id = $1",
        [existingLike.id]
      );
      
      // Delete corresponding notification
      await query(
        "DELETE FROM notifications WHERE type = 'like' AND user_id = $1 AND actor_id = $2 AND link = $3",
        [authorId, userId, `/comunidade?openPostId=${postId}`]
      );

      return NextResponse.json({ liked: false });
    } else {
      // 4. Like: Insert like
      await query(
        "INSERT INTO likes (post_id, user_id) VALUES ($1, $2)",
        [postId, userId]
      );

      // 5. Create notification (only if not liking own post)
      if (authorId && authorId !== userId) {
        await query(
          "INSERT INTO notifications (user_id, actor_id, type, link, content) VALUES ($1, $2, 'like', $3, $4::jsonb)",
          [
            authorId, 
            userId, 
            'like', 
            `/comunidade?openPostId=${postId}`, 
            JSON.stringify({ post_id: postId })
          ]
        );
      }

      return NextResponse.json({ liked: true });
    }
  } catch (err: any) {
    console.error("❌ [API LIKES POST] Error toggling like:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}
