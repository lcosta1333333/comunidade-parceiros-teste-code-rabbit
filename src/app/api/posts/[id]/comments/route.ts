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

    const body = await request.json();
    const { body: commentBody, parentId } = body;
    const trimmedBody = commentBody ? commentBody.trim() : "";

    if (trimmedBody.length < 3) {
      return new NextResponse("O comentário deve ter pelo menos 3 caracteres.", { status: 400 });
    }

    // Fetch author profile
    const { rows: profiles } = await query(
      "SELECT name FROM profiles WHERE id = $1",
      [session.user.id]
    );
    const authorName = profiles[0]?.name || session.user.name || "Anônimo";

    const insertSql = `
      INSERT INTO comments (post_id, body, author_id, author_name, parent_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, body, author_id, author_name, parent_id, created_at
    `;

    const { rows } = await query(insertSql, [
      postId, trimmedBody, session.user.id, authorName, parentId || null
    ]);

    return NextResponse.json(rows[0]);
  } catch (err: any) {
    console.error("❌ [API COMMENTS POST] Error creating comment:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}
