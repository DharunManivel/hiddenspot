import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";
import { checkRateLimit } from "../ratelimit";
import { logActivity } from "../activity";

const ADMIN_USER_ID = "user_admin_system";

async function getOrCreateAdminUser(env: Env): Promise<string> {
	const existing = await env.DB.prepare(
		"SELECT id FROM users WHERE id = ?1",
	)
		.bind(ADMIN_USER_ID)
		.first();

	if (existing) return ADMIN_USER_ID;

	await env.DB.prepare(
		"INSERT INTO users (id, name, email, is_admin, is_master) VALUES (?1, ?2, ?3, 1, 0)",
	)
		.bind(ADMIN_USER_ID, "Admin", "admin@hiddenspot.app")
		.run();

	return ADMIN_USER_ID;
}

export async function handleComments(
	request: Request,
	env: Env,
	auth: AuthContext,
	_url: URL,
): Promise<Response> {
	if (request.method !== "POST") return jsonError("Method not allowed", 405);

	let userId = auth.userId;

	if (!userId && auth.isAdmin) {
		userId = await getOrCreateAdminUser(env);
	}

	if (!userId) {
		return jsonError("Sign in to comment", 401);
	}

	const rl = await checkRateLimit(env, auth, "comment");
	if (!rl.allowed) return jsonError(rl.message!, 429);

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const spotId = String(body.spotId ?? "").trim();
	const comment = String(body.comment ?? "").trim();

	if (!spotId || !comment) {
		return jsonError("spotId and comment are required");
	}

	const id = `cmt_${crypto.randomUUID().slice(0, 12)}`;
	await env.DB.prepare(
		`INSERT INTO comments (id, spot_id, user_id, comment)
     VALUES (?1, ?2, ?3, ?4)`,
	)
		.bind(id, spotId, userId, comment)
		.run();

	await logActivity(env, request, auth, {
		action: "add_comment",
		detail: comment.slice(0, 100),
		targetType: "spot",
		targetId: spotId,
	});

	return jsonOk({ id }, 201);
}
