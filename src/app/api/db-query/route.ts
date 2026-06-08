import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { query } from "@/lib/db";

// Função utilitária para verificar se o usuário é administrador
async function checkIsAdmin(userId: string): Promise<boolean> {
  const { rows } = await query("SELECT is_admin FROM profiles WHERE id = $1", [userId]);
  return rows[0]?.is_admin || false;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Não autorizado", { status: 401 });
    }
    const currentUserId = session.user.id;

    const body = await request.json();
    const { queryName, args = [] } = body;

    if (!queryName) {
      return new NextResponse("Nome da consulta é obrigatório", { status: 400 });
    }

    // Roteador de consultas seguras predefinidas
    switch (queryName) {
      
      // ==========================================
      // RANKING & STATS
      // ==========================================
      case "getRanking": {
        const period = args[0] || "total";
        const sql = `
          SELECT 
            us.user_id,
            us.weekly_points,
            us.monthly_points,
            us.total_points,
            p.name,
            p.avatar_url
          FROM user_stats us
          LEFT JOIN profiles p ON us.user_id = p.id
          ORDER BY 
            CASE 
              WHEN $1 = '7d' THEN us.weekly_points
              WHEN $1 = '30d' THEN us.monthly_points
              ELSE us.total_points
            END DESC
          LIMIT 10
        `;
        const { rows } = await query(sql, [period]);
        const mapped = rows.map((row: any) => ({
          id: row.user_id,
          name: row.name || "Membro",
          avatarUrl: row.avatar_url,
          points: period === "7d" ? (row.weekly_points || 0) : period === "30d" ? (row.monthly_points || 0) : (row.total_points || 0)
        }));
        return NextResponse.json(mapped);
      }

      case "getUserStats": {
        const userId = args[0] || currentUserId;
        const { rows } = await query("SELECT total_points FROM user_stats WHERE user_id = $1", [userId]);
        return NextResponse.json(rows[0] || { total_points: 0 });
      }

      case "getUserProfile": {
        const userId = args[0] || currentUserId;
        const { rows } = await query("SELECT id, name, avatar_url, created_at, is_admin FROM profiles WHERE id = $1", [userId]);
        return NextResponse.json(rows[0] || null);
      }

      // ==========================================
      // PROFILES & FOLLOWS
      // ==========================================
      case "getProfile": {
        const id = args[0];
        const { rows } = await query("SELECT id, name, avatar_url, created_at FROM profiles WHERE id = $1", [id]);
        return NextResponse.json(rows[0] || null);
      }

      case "getFollowStatus": {
        const [currentId, targetId] = args;
        const { rows } = await query(
          "SELECT EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2) AS is_following",
          [currentId, targetId]
        );
        return NextResponse.json(rows[0]?.is_following || false);
      }

      case "getFollowers": {
        const userId = args[0];
        const sql = `
          SELECT f.follower_id AS id, p.name, p.avatar_url, p.created_at
          FROM follows f
          JOIN profiles p ON f.follower_id = p.id
          WHERE f.following_id = $1
        `;
        const { rows } = await query(sql, [userId]);
        const mapped = rows.map((r: any) => ({
          id: r.id,
          name: r.name || "Membro",
          avatarUrl: r.avatar_url,
          createdAt: r.created_at,
        }));
        return NextResponse.json(mapped);
      }

      case "getFollowing": {
        const userId = args[0];
        const sql = `
          SELECT f.following_id AS id, p.name, p.avatar_url, p.created_at
          FROM follows f
          JOIN profiles p ON f.following_id = p.id
          WHERE f.follower_id = $1
        `;
        const { rows } = await query(sql, [userId]);
        const mapped = rows.map((r: any) => ({
          id: r.id,
          name: r.name || "Membro",
          avatarUrl: r.avatar_url,
          createdAt: r.created_at,
        }));
        return NextResponse.json(mapped);
      }

      case "followUser": {
        const followingId = args[0];
        await query(
          "INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [currentUserId, followingId]
        );
        return NextResponse.json({ success: true });
      }

      case "unfollowUser": {
        const followingId = args[0];
        await query(
          "DELETE FROM follows WHERE follower_id = $1 AND following_id = $2",
          [currentUserId, followingId]
        );
        return NextResponse.json({ success: true });
      }

      case "getUserPosts": {
        const [userId, limit, cursor] = args;
        let sql = `
          SELECT 
            p.id, p.title, p.subtitle, p.author_id, p.author_name, p.created_at, p.image_url,
            pr.name AS author_profile_name, pr.avatar_url AS author_avatar_url,
            (SELECT COUNT(*)::integer FROM comments c WHERE c.post_id = p.id) AS comment_count,
            (SELECT COUNT(*)::integer FROM likes l WHERE l.post_id = p.id) AS likes_count,
            CASE WHEN $3::uuid IS NOT NULL AND EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = $3::uuid) THEN TRUE ELSE FALSE END AS is_liked
          FROM posts p
          LEFT JOIN profiles pr ON p.author_id = pr.id
          WHERE p.author_id = $1
        `;
        const params: any[] = [userId, limit || 20, currentUserId];

        if (cursor) {
          sql += " AND p.created_at < $4";
          params.push(cursor);
        }

        sql += " ORDER BY p.created_at DESC LIMIT $2";

        const { rows } = await query(sql, params);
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
        }));
        return NextResponse.json(mapped);
      }

      case "getUserComments": {
        const userId = args[0];
        const sql = `
          SELECT c.id, c.body, c.created_at, c.post_id, p.title AS post_title
          FROM comments c
          LEFT JOIN posts p ON c.post_id = p.id
          WHERE c.author_id = $1
          ORDER BY c.created_at DESC
          LIMIT 30
        `;
        const { rows } = await query(sql, [userId]);
        const mapped = rows.map((c: any) => ({
          id: c.id,
          body: c.body,
          createdAt: c.created_at,
          postId: c.post_id,
          postTitle: c.post_title || "Post sem título",
        }));
        return NextResponse.json(mapped);
      }

      // ==========================================
      // CAMPAIGNS & MISSIONS
      // ==========================================
      case "getActiveCampaignForUser": {
        const { rows: campaigns } = await query(
          `SELECT * FROM campaigns 
           WHERE status IN ('active', 'finished') 
           ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END ASC, end_date DESC 
           LIMIT 1`
        );
        const campaign = campaigns[0];
        if (!campaign) {
          return NextResponse.json(null);
        }

        const { rows: missions } = await query(
          'SELECT * FROM campaign_missions WHERE campaign_id = $1 AND status = \'active\' ORDER BY "order" ASC',
          [campaign.id]
        );

        const { rows: submissions } = await query(
          "SELECT * FROM user_mission_submissions WHERE user_id = $1",
          [currentUserId]
        );

        const missionsMapped = missions.map((m: any) => {
          const relatedSubmissions = submissions
            .filter((s: any) => s.mission_id === m.id)
            .sort((a: any, b: any) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());

          const latestSubmission = relatedSubmissions[0] || null;

          return {
            id: m.id,
            campaign_id: m.campaign_id,
            title: m.title,
            description: m.description,
            points: m.points,
            status: m.status,
            order: m.order,
            type: m.type,
            validation_type: m.validation_type,
            external_link: m.external_link,
            placeholder: m.placeholder,
            completed: relatedSubmissions.some((s: any) => s.status === 'approved'),
            latest_submission: latestSubmission,
            submissions_count: relatedSubmissions.length
          };
        });

        return NextResponse.json({
          id: campaign.id,
          name: campaign.name,
          description: campaign.description,
          rules_text: campaign.rules_text,
          start_date: campaign.start_date,
          end_date: campaign.end_date,
          status: campaign.status,
          missions: missionsMapped
        });
      }

      case "getCampaignRanking": {
        const campaignId = args[0];
        try {
          // Tenta chamar a RPC
          const { rows } = await query("SELECT * FROM get_campaign_ranking($1)", [campaignId]);
          const mapped = rows.map((r: any) => ({
            id: r.user_id || r.id,
            name: r.name || "Membro",
            avatarUrl: r.avatar_url || r.avatarUrl,
            points: r.xp_total || r.points || 0
          }));
          return NextResponse.json(mapped);
        } catch (rpcErr) {
          console.warn("get_campaign_ranking RPC failed, running fallback query:", rpcErr);
          // Fallback se a RPC não existir
          const sql = `
            SELECT 
              cx.user_id, cx.xp_total AS points,
              p.name, p.avatar_url
            FROM user_campaign_xp cx
            JOIN profiles p ON cx.user_id = p.id
            WHERE cx.campaign_id = $1
            ORDER BY cx.xp_total DESC
          `;
          const { rows } = await query(sql, [campaignId]);
          const mapped = rows.map((r: any) => ({
            id: r.user_id,
            name: r.name || "Membro",
            avatarUrl: r.avatar_url,
            points: r.points || 0
          }));
          return NextResponse.json(mapped);
        }
      }

      case "submitMissionProof": {
        const [missionId, proofData] = args;

        // Validar se a campanha está ativa antes de submeter
        const { rows: missions } = await query(
          `SELECT c.status FROM campaign_missions m
           JOIN campaigns c ON m.campaign_id = c.id
           WHERE m.id = $1`,
          [missionId]
        );

        if (missions.length === 0 || missions[0].status !== "active") {
          return new NextResponse("Esta campanha não está aceitando novas submissões.", { status: 400 });
        }

        await query(
          `INSERT INTO user_mission_submissions (user_id, mission_id, proof_data, status, submitted_at)
           VALUES ($1, $2, $3, 'pending', NOW())`,
          [currentUserId, missionId, JSON.stringify(proofData)]
        );

        return NextResponse.json({ success: true });
      }

      // ==========================================
      // NOTIFICATIONS
      // ==========================================
      case "getNotifications": {
        const { rows } = await query(
          `SELECT n.id, n.user_id, n.type, n.actor_id, n.title, n.message, n.link, n.is_read, n.created_at,
                  p.name AS actor_name, p.avatar_url AS actor_avatar_url
           FROM notifications n
           LEFT JOIN profiles p ON n.actor_id = p.id
           WHERE n.user_id = $1
           ORDER BY n.created_at DESC
           LIMIT 20`,
          [currentUserId]
        );
        const mapped = rows.map((n: any) => ({
          id: n.id,
          user_id: n.user_id,
          type: n.type,
          actor_id: n.actor_id,
          actor: n.actor_id ? { name: n.actor_name || "Membro", avatar_url: n.actor_avatar_url } : null,
          title: n.title,
          message: n.message,
          link: n.link,
          is_read: n.is_read,
          created_at: n.created_at
        }));
        return NextResponse.json(mapped);
      }

      case "markNotificationAsRead": {
        const notificationId = args[0];
        await query(
          "UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2",
          [notificationId, currentUserId]
        );
        return NextResponse.json({ success: true });
      }

      case "markAllNotificationsAsRead": {
        try {
          await query("SELECT mark_all_notifications_as_read($1)", [currentUserId]);
        } catch (_err) {
          // Fallback manual se a RPC não existir
          await query("UPDATE notifications SET is_read = TRUE WHERE user_id = $1", [currentUserId]);
        }
        return NextResponse.json({ success: true });
      }

      // ==========================================
      // FEATURE FLAGS
      // ==========================================
      case "getFeatureFlag": {
        const key = args[0];
        const { rows } = await query("SELECT enabled FROM feature_flags WHERE key = $1", [key]);
        return NextResponse.json(rows[0]?.enabled ?? true); // fail open
      }

      case "getFeatureFlags": {
        const { rows } = await query("SELECT * FROM feature_flags ORDER BY key");
        return NextResponse.json(rows);
      }

      case "getAnnouncements": {
        const { rows } = await query("SELECT * FROM announcements ORDER BY priority DESC, created_at DESC");
        return NextResponse.json(rows);
      }

      case "getCmsContent": {
        const { rows } = await query("SELECT key, value FROM cms_content");
        return NextResponse.json(rows);
      }

      // ==========================================
      // MODERATION
      // ==========================================
      case "createReport": {
        const { target_id, target_type, reason, reporter_id } = args[0];
        
        // Garantir perfil do denunciante
        await query("INSERT INTO profiles (id, name) VALUES ($1, 'Membro') ON CONFLICT DO NOTHING", [reporter_id]);

        await query(
          `INSERT INTO reports (target_id, target_type, reason, reporter_id, status, created_at)
           VALUES ($1, $2, $3, $4, 'pending', NOW())`,
          [target_id, target_type, reason, reporter_id]
        );
        return NextResponse.json({ success: true });
      }

      // ==========================================
      // ADMIN QUERIES (REQUEREM ROLE ADMIN)
      // ==========================================
      default: {
        // Consultas administrativas são isoladas e verificadas contra a role Admin
        const isAdmin = await checkIsAdmin(currentUserId);
        if (!isAdmin) {
          return new NextResponse("Acesso proibido: Requer privilégios de administrador", { status: 403 });
        }

        switch (queryName) {
          // Gestão de Campanhas
          case "adminGetCampaigns": {
            const { rows } = await query("SELECT * FROM campaigns ORDER BY created_at DESC");
            return NextResponse.json(rows);
          }

          case "adminCreateCampaign": {
            const c = args[0];
            const { rows } = await query(
              `INSERT INTO campaigns (name, description, rules_text, start_date, end_date, status)
               VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
              [c.name, c.description, c.rules_text || null, c.start_date || null, c.end_date || null, c.status || "draft"]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminUpdateCampaign": {
            const [campaignId, updates] = args;
            const { rows } = await query(
              `UPDATE campaigns SET name = $1, description = $2, rules_text = $3, start_date = $4, end_date = $5, status = $6
               WHERE id = $7 RETURNING *`,
              [updates.name, updates.description, updates.rules_text || null, updates.start_date || null, updates.end_date || null, updates.status, campaignId]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminDeleteCampaign": {
            const campaignId = args[0];
            await query("DELETE FROM campaigns WHERE id = $1", [campaignId]);
            return NextResponse.json({ success: true });
          }

          case "adminDeactivateAllCampaigns": {
            await query("UPDATE campaigns SET status = 'finished' WHERE status = 'active'");
            return NextResponse.json({ success: true });
          }

          // Gestão de Missões
          case "adminGetMissions": {
            const campaignId = args[0];
            const { rows } = await query(
              'SELECT * FROM campaign_missions WHERE campaign_id = $1 ORDER BY "order" ASC',
              [campaignId]
            );
            return NextResponse.json(rows);
          }

          case "adminCreateMission": {
            const m = args[0];
            const { rows } = await query(
              `INSERT INTO campaign_missions (campaign_id, title, description, points, status, "order", type, validation_type, external_link, placeholder)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
              [m.campaign_id, m.title, m.description || null, m.points || 0, m.status || "active", m.order || 0, m.type || "text", m.validation_type || "manual", m.external_link || null, m.placeholder || null]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminUpdateMission": {
            const [missionId, updates] = args;
            const { rows } = await query(
              `UPDATE campaign_missions SET campaign_id = $1, title = $2, description = $3, points = $4, status = $5, "order" = $6, type = $7, validation_type = $8, external_link = $9, placeholder = $10
               WHERE id = $11 RETURNING *`,
              [updates.campaign_id, updates.title, updates.description || null, updates.points || 0, updates.status, updates.order || 0, updates.type, updates.validation_type, updates.external_link || null, updates.placeholder || null, missionId]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminDeleteMission": {
            const missionId = args[0];
            await query("DELETE FROM campaign_missions WHERE id = $1", [missionId]);
            return NextResponse.json({ success: true });
          }

          // Gestão de Submissões
          case "adminGetSubmissionsForCampaign": {
            const [campaignId, statusFilter] = args;
            let sql = `
              SELECT 
                s.*,
                p.name AS user_name, p.avatar_url AS user_avatar_url,
                m.title AS mission_title, m.points AS mission_points, m.type AS mission_type, m.validation_type AS mission_validation_type,
                c.id AS campaign_id, c.name AS campaign_name, c.status AS campaign_status
              FROM user_mission_submissions s
              JOIN profiles p ON s.user_id = p.id
              JOIN campaign_missions m ON s.mission_id = m.id
              JOIN campaigns c ON m.campaign_id = c.id
              WHERE m.campaign_id = $1
            `;
            const params: any[] = [campaignId];
            if (statusFilter) {
              sql += " AND s.status = $2";
              params.push(statusFilter);
            }
            sql += " ORDER BY s.submitted_at DESC";
            
            const { rows } = await query(sql, params);
            const mapped = rows.map((r: any) => ({
              ...r,
              user: { name: r.user_name || "Membro", avatar_url: r.user_avatar_url },
              mission: {
                id: r.mission_id,
                campaign_id: r.campaign_id,
                title: r.mission_title,
                points: r.mission_points,
                type: r.mission_type,
                validation_type: r.mission_validation_type,
                campaign: {
                  id: r.campaign_id,
                  name: r.campaign_name,
                  status: r.campaign_status
                }
              }
            }));
            return NextResponse.json(mapped);
          }

          case "adminApproveSubmission": {
            const [submissionId, reviewerId] = args;
            // Tenta chamar RPC. Nota: p_submission_id e p_reviewer_id
            try {
              await query("SELECT approve_mission_submission(p_submission_id => $1, p_reviewer_id => $2)", [submissionId, reviewerId]);
            } catch (err: any) {
              // Tenta posicional
              try {
                await query("SELECT approve_mission_submission($1, $2)", [submissionId, reviewerId]);
              } catch (innerErr: any) {
                // Propagar erro com detalhe
                throw new Error(innerErr.message || err.message);
              }
            }
            return NextResponse.json({ success: true });
          }

          case "adminRejectSubmission": {
            const [submissionId, reviewerId, reason] = args;
            await query(
              `UPDATE user_mission_submissions
               SET status = 'rejected', rejection_reason = $1, reviewed_at = NOW(), reviewed_by = $2
               WHERE id = $3`,
              [reason || null, reviewerId, submissionId]
            );
            return NextResponse.json({ success: true });
          }

          case "adminGetAllPendingSubmissions": {
            const [page = 1, limit = 20] = args;
            const offset = (page - 1) * limit;

            const sql = `
              SELECT 
                s.*,
                p.name AS user_name, p.avatar_url AS user_avatar_url,
                m.title AS mission_title, m.points AS mission_points, m.type AS mission_type, m.validation_type AS mission_validation_type,
                c.id AS campaign_id, c.name AS campaign_name, c.status AS campaign_status,
                COUNT(*) OVER() AS total_count
              FROM user_mission_submissions s
              JOIN profiles p ON s.user_id = p.id
              JOIN campaign_missions m ON s.mission_id = m.id
              JOIN campaigns c ON m.campaign_id = c.id
              WHERE s.status = 'pending'
              ORDER BY s.submitted_at ASC
              LIMIT $1 OFFSET $2
            `;
            const { rows } = await query(sql, [limit, offset]);
            const totalCount = parseInt(rows[0]?.total_count || "0", 10);
            
            const submissions = rows.map((r: any) => ({
              ...r,
              user: { name: r.user_name || "Membro", avatar_url: r.user_avatar_url },
              mission: {
                id: r.mission_id,
                campaign_id: r.campaign_id,
                title: r.mission_title,
                points: r.mission_points,
                type: r.mission_type,
                validation_type: r.mission_validation_type,
                campaign: {
                  id: r.campaign_id,
                  name: r.campaign_name,
                  status: r.campaign_status
                }
              }
            }));

            return NextResponse.json({
              submissions,
              hasMore: (offset + submissions.length) < totalCount,
              totalCount
            });
          }

          case "adminGetPendingReportsCount": {
            const { rows } = await query("SELECT COUNT(*)::integer AS count FROM reports WHERE status = 'pending'");
            return NextResponse.json(rows[0]?.count || 0);
          }

          // Gestão de Denúncias
          case "adminGetPendingReports": {
            const sql = `
              SELECT 
                r.*,
                rep.name AS reporter_name, rep.avatar_url AS reporter_avatar_url,
                ta.id AS target_author_id, ta.name AS target_author_name, ta.avatar_url AS target_author_avatar_url
              FROM reports r
              LEFT JOIN profiles rep ON r.reporter_id = rep.id
              LEFT JOIN profiles ta ON r.author_id = ta.id
              WHERE r.status = 'pending'
              ORDER BY r.created_at DESC
            `;
            const { rows } = await query(sql);
            const mapped = rows.map((report: any) => ({
              ...report,
              reporter: { name: report.reporter_name || "Membro", avatar_url: report.reporter_avatar_url },
              target_author: report.target_author_id ? { id: report.target_author_id, name: report.target_author_name, avatar_url: report.target_author_avatar_url } : null
            }));
            return NextResponse.json(mapped);
          }

          case "adminUpdateReportStatus": {
            const [reportId, status] = args;
            await query("UPDATE reports SET status = $1 WHERE id = $2", [status, reportId]);
            return NextResponse.json({ success: true });
          }

          case "adminDeleteReportedContent": {
            const [targetId, targetType] = args;
            const table = targetType === "post" ? "posts" : "comments";
            await query(`DELETE FROM ${table} WHERE id = $1`, [targetId]);
            return NextResponse.json({ success: true });
          }

          // Gestão de Moderação de Usuários
          case "adminBanUser": {
            const userId = args[0];
            await query("UPDATE profiles SET is_banned = TRUE WHERE id = $1", [userId]);
            return NextResponse.json({ success: true });
          }

          case "adminSuspendUser": {
            const [userId, days] = args;
            const until = new Date();
            until.setDate(until.getDate() + days);
            await query("UPDATE profiles SET suspended_until = $1 WHERE id = $2", [until.toISOString(), userId]);
            return NextResponse.json({ success: true });
          }

          case "adminUnmoderateUser": {
            const userId = args[0];
            await query("UPDATE profiles SET is_banned = FALSE, suspended_until = NULL WHERE id = $1", [userId]);
            return NextResponse.json({ success: true });
          }

           // Log de Auditoria
          case "adminLogAction": {
            const { action, target_type, target_id, performed_by, meta = {} } = args[0];
            await query(
              `INSERT INTO admin_audit_log (action, target_type, target_id, performed_by, meta)
               VALUES ($1, $2, $3, $4, $5)`,
              [action, target_type, target_id, performed_by, JSON.stringify(meta)]
            );
            return NextResponse.json({ success: true });
          }

          // Feature Flags Admin
          case "adminUpdateFeatureFlag": {
            const [key, enabled, userId] = args;
            await query(
              `UPDATE feature_flags SET enabled = $1, updated_by = $2, updated_at = NOW() WHERE key = $3`,
              [enabled, userId, key]
            );
            return NextResponse.json({ success: true });
          }

          // Announcements Admin
          case "adminGetAnnouncements": {
            const { rows } = await query("SELECT * FROM announcements ORDER BY priority DESC, created_at DESC");
            return NextResponse.json(rows);
          }

          case "adminCreateAnnouncement": {
            const [ann] = args;
            const { rows } = await query(
              `INSERT INTO announcements (title, content, type, status, priority, badge_text, badge_color, external_link, expires_at, created_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
               RETURNING *`,
              [ann.title, ann.content || null, ann.type || "info", ann.status || "active", ann.priority || 0, ann.badge_text || null, ann.badge_color || null, ann.external_link || null, ann.expires_at || null]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminUpdateAnnouncement": {
            const [id, ann] = args;
            const { rows } = await query(
              `UPDATE announcements 
               SET title = $1, content = $2, type = $3, status = $4, priority = $5, badge_text = $6, badge_color = $7, external_link = $8, expires_at = $9
               WHERE id = $10
               RETURNING *`,
              [ann.title, ann.content || null, ann.type || "info", ann.status || "active", ann.priority || 0, ann.badge_text || null, ann.badge_color || null, ann.external_link || null, ann.expires_at || null, id]
            );
            return NextResponse.json(rows[0]);
          }

          case "adminDeleteAnnouncement": {
            const id = args[0];
            await query("DELETE FROM announcements WHERE id = $1", [id]);
            return NextResponse.json({ success: true });
          }

          // CMS Content Admin
          case "adminUpsertCmsContent": {
            const [key, value] = args;
            await query(
              `INSERT INTO cms_content (key, value, updated_at) 
               VALUES ($1, $2, NOW()) 
               ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
              [key, value]
            );
            return NextResponse.json({ success: true });
          }

          // Audit Logs Admin
          case "adminGetAuditLogs": {
            const { rows } = await query(
              `SELECT l.*, p.name AS performer_name, p.avatar_url AS performer_avatar_url
               FROM admin_audit_log l
               LEFT JOIN profiles p ON l.performed_by = p.id
               ORDER BY l.created_at DESC`
            );
            return NextResponse.json(rows);
          }

          default:
            return new NextResponse("Consulta administrativa desconhecida", { status: 404 });
        }
      }
    }
  } catch (err: any) {
    console.error("❌ [API DB-QUERY] Error executing database query route:", err);
    return new NextResponse(err.message || "Erro interno do servidor", { status: 500 });
  }
}
