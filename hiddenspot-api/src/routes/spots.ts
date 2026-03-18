import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";
import { checkRateLimit } from "../ratelimit";
import { logActivity } from "../activity";

export async function handleSpots(
	request: Request,
	env: Env,
	auth: AuthContext,
	url: URL,
): Promise<Response> {
	const { pathname, searchParams } = url;

	// GET /api/v1/spots/search
	if (request.method === "GET" && pathname === "/api/v1/spots/search") {
		return searchSpots(env, searchParams);
	}

	// GET /api/v1/spots/trending
	if (request.method === "GET" && pathname === "/api/v1/spots/trending") {
		return getTrending(env);
	}

	// GET /api/v1/spots/random
	if (request.method === "GET" && pathname === "/api/v1/spots/random") {
		return getRandom(env, searchParams);
	}

	// GET /api/v1/spots/:id
	const detailMatch = pathname.match(/^\/api\/v1\/spots\/([^/]+)$/);
	if (request.method === "GET" && detailMatch) {
		return getSpotDetail(env, detailMatch[1]);
	}

	// GET /api/v1/spots (viewport)
	if (request.method === "GET" && pathname === "/api/v1/spots") {
		return getViewportSpots(env, searchParams);
	}

	// POST /api/v1/spots/:id/dishes — add must-try dish to existing spot
	const dishMatch = pathname.match(
		/^\/api\/v1\/spots\/([^/]+)\/dishes$/,
	);
	if (request.method === "POST" && dishMatch) {
		return addDishToSpot(request, env, auth, dishMatch[1]);
	}

	// POST /api/v1/spots
	if (request.method === "POST" && pathname === "/api/v1/spots") {
		return addSpot(request, env, auth);
	}

	return jsonError("Not found", 404);
}

async function searchSpots(env: Env, sp: URLSearchParams) {
	const q = (sp.get("q") || "").trim();
	const limit = Math.min(Number(sp.get("limit")) || 20, 50);

	if (q.length < 2) {
		return jsonOk({ spots: [] });
	}

	const pattern = `%${q}%`;

	const { results } = await env.DB.prepare(
		`SELECT DISTINCT s.id, s.name, s.lat, s.lng, s.city, s.price_range,
      (SELECT p.image_url FROM photos p WHERE p.spot_id = s.id LIMIT 1) as photo,
      (SELECT GROUP_CONCAT(d2.dish_name, ', ') FROM spot_dishes d2 WHERE d2.spot_id = s.id) as mustTry
     FROM spots s
     LEFT JOIN spot_dishes d ON d.spot_id = s.id
     WHERE s.status = 'active'
       AND (s.name LIKE ?1 OR s.city LIKE ?1 OR d.dish_name LIKE ?1)
     ORDER BY s.name ASC
     LIMIT ?2`,
	)
		.bind(pattern, limit)
		.all();

	return jsonOk({ spots: results });
}

async function getViewportSpots(env: Env, sp: URLSearchParams) {
	const minLat = Number(sp.get("minLat"));
	const maxLat = Number(sp.get("maxLat"));
	const minLng = Number(sp.get("minLng"));
	const maxLng = Number(sp.get("maxLng"));
	const limit = Math.min(Number(sp.get("limit")) || 100, 200);

	if ([minLat, maxLat, minLng, maxLng].some(Number.isNaN)) {
		return jsonError("Invalid viewport bounds");
	}

	const { results } = await env.DB.prepare(
		`SELECT s.id, s.name, s.lat, s.lng, s.city, s.price_range,
      (SELECT p.image_url FROM photos p WHERE p.spot_id = s.id LIMIT 1) as photo,
      (SELECT GROUP_CONCAT(d.dish_name, ', ') FROM spot_dishes d WHERE d.spot_id = s.id) as mustTry
     FROM spots s
     WHERE s.lat BETWEEN ?1 AND ?2
       AND s.lng BETWEEN ?3 AND ?4
       AND s.status = 'active'
     LIMIT ?5`,
	)
		.bind(minLat, maxLat, minLng, maxLng, limit)
		.all();

	return jsonOk({ spots: results });
}

async function getSpotDetail(env: Env, id: string) {
	const spot = await env.DB.prepare(
		"SELECT * FROM spots WHERE id = ?1 AND status = 'active'",
	)
		.bind(id)
		.first();

	if (!spot) return jsonError("Spot not found", 404);

	const [dishes, photos, comments] = await Promise.all([
		env.DB.prepare(
			"SELECT id, dish_name FROM spot_dishes WHERE spot_id = ?1",
		)
			.bind(id)
			.all(),
		env.DB.prepare(
			"SELECT id, image_url, created_at FROM photos WHERE spot_id = ?1 ORDER BY created_at DESC",
		)
			.bind(id)
			.all(),
		env.DB.prepare(
			`SELECT c.id, c.comment, c.created_at, c.user_id, u.name, u.avatar
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.spot_id = ?1
       ORDER BY c.created_at DESC
       LIMIT 50`,
		)
			.bind(id)
			.all(),
	]);

	return jsonOk({
		...spot,
		mustTry: dishes.results.map((d: Record<string, unknown>) => ({
			id: d.id,
			name: d.dish_name,
		})),
		photos: photos.results,
		comments: comments.results,
	});
}

async function addSpot(request: Request, env: Env, auth: AuthContext) {
	const rl = await checkRateLimit(env, auth, "add_spot");
	if (!rl.allowed) return jsonError(rl.message!, 429);

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const name = String(body.name ?? "").trim();
	const lat = Number(body.lat);
	const lng = Number(body.lng);
	const city = String(body.city ?? "").trim();
	const priceRange = String(body.priceRange ?? "").trim();
	const mustTry = body.mustTry;

	if (!name || Number.isNaN(lat) || Number.isNaN(lng)) {
		return jsonError("name, lat, lng are required");
	}

	const id = `spot_${crypto.randomUUID().slice(0, 12)}`;

	await env.DB.prepare(
		`INSERT INTO spots (id, name, lat, lng, city, price_range, created_by_device, created_by_user, status, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'active', datetime('now'), datetime('now'))`,
	)
		.bind(
			id,
			name,
			lat,
			lng,
			city || null,
			priceRange || null,
			auth.deviceId,
			auth.userId,
		)
		.run();

	if (Array.isArray(mustTry)) {
		for (const dish of mustTry) {
			const dishName = String(dish).trim();
			if (!dishName) continue;
			const dishId = `dish_${crypto.randomUUID().slice(0, 12)}`;
			await env.DB.prepare(
				"INSERT INTO spot_dishes (id, spot_id, dish_name) VALUES (?1, ?2, ?3)",
			)
				.bind(dishId, id, dishName)
				.run();
		}
	} else if (typeof mustTry === "string" && mustTry.trim()) {
		const dishId = `dish_${crypto.randomUUID().slice(0, 12)}`;
		await env.DB.prepare(
			"INSERT INTO spot_dishes (id, spot_id, dish_name) VALUES (?1, ?2, ?3)",
		)
			.bind(dishId, id, mustTry.trim())
			.run();
	}

	await logActivity(env, request, auth, {
		action: "add_spot",
		detail: `Added spot "${name}" in ${city || "unknown city"}`,
		targetType: "spot",
		targetId: id,
	});

	return jsonOk({ spotId: id }, 201);
}

async function getTrending(env: Env) {
	const { results } = await env.DB.prepare(
		`SELECT s.id, s.name, s.lat, s.lng, s.city,
      (SELECT COUNT(*) FROM comments c WHERE c.spot_id = s.id) as comment_count,
      (SELECT COUNT(*) FROM photos p WHERE p.spot_id = s.id) as photo_count,
      (SELECT GROUP_CONCAT(d.dish_name, ', ') FROM spot_dishes d WHERE d.spot_id = s.id) as mustTry,
      (SELECT p.image_url FROM photos p WHERE p.spot_id = s.id LIMIT 1) as photo
     FROM spots s
     WHERE s.status = 'active'
     ORDER BY (comment_count + photo_count) DESC, s.created_at DESC
     LIMIT 20`,
	).all();

	return jsonOk({ spots: results });
}

async function addDishToSpot(
	request: Request,
	env: Env,
	auth: AuthContext,
	spotId: string,
) {
	const rl = await checkRateLimit(env, auth, "add_dish");
	if (!rl.allowed) return jsonError(rl.message!, 429);

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const dishName = String(body.dishName ?? "").trim();
	if (!dishName) return jsonError("dishName is required");

	const spot = await env.DB.prepare(
		"SELECT id FROM spots WHERE id = ?1 AND status = 'active'",
	)
		.bind(spotId)
		.first();
	if (!spot) return jsonError("Spot not found", 404);

	const existing = await env.DB.prepare(
		"SELECT id FROM spot_dishes WHERE spot_id = ?1 AND LOWER(dish_name) = LOWER(?2)",
	)
		.bind(spotId, dishName)
		.first();
	if (existing) return jsonError("This dish already exists for this spot");

	const id = `dish_${crypto.randomUUID().slice(0, 12)}`;
	await env.DB.prepare(
		"INSERT INTO spot_dishes (id, spot_id, dish_name) VALUES (?1, ?2, ?3)",
	)
		.bind(id, spotId, dishName)
		.run();

	await logActivity(env, request, auth, {
		action: "add_dish",
		detail: `Added dish "${dishName}"`,
		targetType: "spot",
		targetId: spotId,
	});

	return jsonOk({ id, dishName }, 201);
}

async function getRandom(env: Env, sp: URLSearchParams) {
	const lat = Number(sp.get("lat"));
	const lng = Number(sp.get("lng"));
	const radius = Number(sp.get("radius")) || 0.1;

	if (Number.isNaN(lat) || Number.isNaN(lng)) {
		return jsonError("lat, lng required");
	}

	const spot = await env.DB.prepare(
		`SELECT s.id, s.name, s.lat, s.lng, s.city,
      (SELECT GROUP_CONCAT(d.dish_name, ', ') FROM spot_dishes d WHERE d.spot_id = s.id) as mustTry,
      (SELECT p.image_url FROM photos p WHERE p.spot_id = s.id LIMIT 1) as photo
     FROM spots s
     WHERE s.lat BETWEEN ?1 AND ?2
       AND s.lng BETWEEN ?3 AND ?4
       AND s.status = 'active'
     ORDER BY RANDOM()
     LIMIT 1`,
	)
		.bind(lat - radius, lat + radius, lng - radius, lng + radius)
		.first();

	if (!spot) return jsonError("No spots found nearby", 404);
	return jsonOk(spot);
}
