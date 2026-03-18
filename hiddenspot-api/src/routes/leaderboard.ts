import type { Env } from "../index";
import { jsonOk, jsonError } from "../index";

export async function handleLeaderboard(
	request: Request,
	env: Env,
): Promise<Response> {
	if (request.method !== "GET") return jsonError("Method not allowed", 405);

	const { results } = await env.DB.prepare(
		`SELECT
       u.id, u.name, u.avatar,
       (SELECT COUNT(*) FROM spots s WHERE s.created_by_user = u.id) as spots,
       (SELECT COUNT(*) FROM photos p WHERE p.uploaded_by_user = u.id) as photos,
       (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) as comments,
       (
         (SELECT COUNT(*) FROM spots s WHERE s.created_by_user = u.id) * 5 +
         (SELECT COUNT(*) FROM photos p WHERE p.uploaded_by_user = u.id) * 2 +
         (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) * 1
       ) as score
     FROM users u
     WHERE (
       (SELECT COUNT(*) FROM spots s WHERE s.created_by_user = u.id) +
       (SELECT COUNT(*) FROM photos p WHERE p.uploaded_by_user = u.id) +
       (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id)
     ) > 0
     ORDER BY score DESC
     LIMIT 50`,
	).all();

	return jsonOk({ leaders: results });
}
