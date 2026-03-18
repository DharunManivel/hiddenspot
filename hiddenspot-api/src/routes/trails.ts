import type { Env } from "../index";
import { jsonOk, jsonError } from "../index";

export async function handleTrails(
	request: Request,
	env: Env,
	url: URL,
): Promise<Response> {
	if (request.method !== "GET") return jsonError("Method not allowed", 405);

	const { pathname } = url;

	const detailMatch = pathname.match(/^\/api\/v1\/trails\/([^/]+)$/);
	if (detailMatch) {
		return getTrailDetail(env, detailMatch[1]);
	}

	return getTrails(env);
}

async function getTrails(env: Env) {
	const { results } = await env.DB.prepare(
		`SELECT t.id, t.name, t.description, t.city,
      (SELECT COUNT(*) FROM trail_spots ts WHERE ts.trail_id = t.id) as stop_count
     FROM trails t
     ORDER BY t.created_at DESC`,
	).all();

	return jsonOk({ trails: results });
}

async function getTrailDetail(env: Env, id: string) {
	const trail = await env.DB.prepare("SELECT * FROM trails WHERE id = ?1")
		.bind(id)
		.first();

	if (!trail) return jsonError("Trail not found", 404);

	const { results: stops } = await env.DB.prepare(
		`SELECT ts.position, s.id, s.name, s.lat, s.lng, s.city,
      (SELECT d.dish_name FROM spot_dishes d WHERE d.spot_id = s.id LIMIT 1) as mustTry,
      (SELECT p.image_url FROM photos p WHERE p.spot_id = s.id LIMIT 1) as photo
     FROM trail_spots ts
     JOIN spots s ON ts.spot_id = s.id
     WHERE ts.trail_id = ?1
     ORDER BY ts.position`,
	)
		.bind(id)
		.all();

	return jsonOk({ ...trail, spots: stops });
}
