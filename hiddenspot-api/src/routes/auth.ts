import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";

export async function handleAuth(
	request: Request,
	env: Env,
	auth: AuthContext,
): Promise<Response> {
	const url = new URL(request.url);

	// GET /api/v1/auth/me
	if (request.method === "GET" && url.pathname === "/api/v1/auth/me") {
		if (auth.userId) {
			const user = await env.DB.prepare(
				"SELECT id, name, email, avatar, is_admin, is_master, created_at FROM users WHERE id = ?1",
			)
				.bind(auth.userId)
				.first();
			return jsonOk(user);
		}

		if (auth.isAdmin) {
			return jsonOk({
				id: "admin_secret",
				name: "Admin",
				email: "",
				avatar: null,
				is_admin: 1,
				is_master: 1,
				created_at: new Date().toISOString(),
			});
		}

		return jsonOk(null);
	}

	// POST /api/v1/auth/claim
	if (request.method === "POST" && url.pathname === "/api/v1/auth/claim") {
		if (!auth.userId || !auth.deviceId) {
			return jsonError("Must be authenticated with a device ID to claim", 401);
		}

		await env.DB.batch([
			env.DB.prepare(
				"UPDATE spots SET created_by_user = ?1 WHERE created_by_device = ?2 AND created_by_user IS NULL",
			).bind(auth.userId, auth.deviceId),
			env.DB.prepare(
				"UPDATE photos SET uploaded_by_user = ?1 WHERE uploaded_by_device = ?2 AND uploaded_by_user IS NULL",
			).bind(auth.userId, auth.deviceId),
		]);

		return jsonOk({ claimed: true });
	}

	// DELETE /api/v1/auth/me
	if (request.method === "DELETE" && url.pathname === "/api/v1/auth/me") {
		if (!auth.userId) return jsonError("Not authenticated", 401);

		await env.DB.batch([
			env.DB.prepare(
				"UPDATE spots SET created_by_user = NULL WHERE created_by_user = ?1",
			).bind(auth.userId),
			env.DB.prepare(
				"UPDATE photos SET uploaded_by_user = NULL WHERE uploaded_by_user = ?1",
			).bind(auth.userId),
			env.DB.prepare("DELETE FROM comments WHERE user_id = ?1").bind(
				auth.userId,
			),
			env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(auth.userId),
		]);

		return jsonOk({ deleted: true });
	}

	return jsonError("Not found", 404);
}
