import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";
import { logActivity } from "../activity";

export async function handleAdmin(
	request: Request,
	env: Env,
	auth: AuthContext,
	url: URL,
): Promise<Response> {
	if (!auth.isAdmin) {
		return jsonError("Forbidden", 403);
	}

	const { pathname } = url;

	// GET /api/v1/admin/stats
	if (request.method === "GET" && pathname === "/api/v1/admin/stats") {
		return getStats(env);
	}

	// GET /api/v1/admin/reports
	if (request.method === "GET" && pathname === "/api/v1/admin/reports") {
		return getReports(env, url.searchParams);
	}

	// POST /api/v1/admin/reports/:id/resolve
	const resolveMatch = pathname.match(
		/^\/api\/v1\/admin\/reports\/([^/]+)\/resolve$/,
	);
	if (request.method === "POST" && resolveMatch) {
		return resolveReport(env, resolveMatch[1], request, auth);
	}

	// GET /api/v1/admin/spots
	if (request.method === "GET" && pathname === "/api/v1/admin/spots") {
		return searchSpots(env, url.searchParams);
	}

	// POST /api/v1/admin/spots/:id/hide
	const hideMatch = pathname.match(
		/^\/api\/v1\/admin\/spots\/([^/]+)\/hide$/,
	);
	if (request.method === "POST" && hideMatch) {
		return setSpotStatus(env, hideMatch[1], "hidden", request, auth);
	}

	// POST /api/v1/admin/spots/:id/unhide
	const unhideMatch = pathname.match(
		/^\/api\/v1\/admin\/spots\/([^/]+)\/unhide$/,
	);
	if (request.method === "POST" && unhideMatch) {
		return setSpotStatus(env, unhideMatch[1], "active", request, auth);
	}

	// POST /api/v1/admin/spots/:id/duplicate
	const dupMatch = pathname.match(
		/^\/api\/v1\/admin\/spots\/([^/]+)\/duplicate$/,
	);
	if (request.method === "POST" && dupMatch) {
		return markDuplicate(env, dupMatch[1], request, auth);
	}

	// DELETE /api/v1/admin/spots/:id
	const deleteSpotMatch = pathname.match(
		/^\/api\/v1\/admin\/spots\/([^/]+)$/,
	);
	if (request.method === "DELETE" && deleteSpotMatch) {
		return deleteSpot(env, deleteSpotMatch[1], request, auth);
	}

	// PATCH /api/v1/admin/spots/:id
	const editSpotMatch = pathname.match(
		/^\/api\/v1\/admin\/spots\/([^/]+)$/,
	);
	if (request.method === "PATCH" && editSpotMatch) {
		return editSpot(request, env, editSpotMatch[1], auth);
	}

	// GET /api/v1/admin/activity
	if (request.method === "GET" && pathname === "/api/v1/admin/activity") {
		return getActivityLog(env, url.searchParams);
	}

	// DELETE /api/v1/admin/comments/:id
	const deleteCommentMatch = pathname.match(
		/^\/api\/v1\/admin\/comments\/([^/]+)$/,
	);
	if (request.method === "DELETE" && deleteCommentMatch) {
		return deleteComment(env, deleteCommentMatch[1], request, auth);
	}

	// POST /api/v1/admin/comments — admin posts comment on behalf of system
	if (request.method === "POST" && pathname === "/api/v1/admin/comments") {
		return adminComment(request, env, auth);
	}

	// DELETE /api/v1/admin/dishes/:id
	const deleteDishMatch = pathname.match(
		/^\/api\/v1\/admin\/dishes\/([^/]+)$/,
	);
	if (request.method === "DELETE" && deleteDishMatch) {
		return deleteDish(env, deleteDishMatch[1], request, auth);
	}

	// GET /api/v1/admin/users
	if (request.method === "GET" && pathname === "/api/v1/admin/users") {
		return listUsers(env, url.searchParams);
	}

	// GET /api/v1/admin/admins
	if (request.method === "GET" && pathname === "/api/v1/admin/admins") {
		return listAdmins(env);
	}

	// POST /api/v1/admin/admins
	if (request.method === "POST" && pathname === "/api/v1/admin/admins") {
		return addAdmin(request, env, auth);
	}

	// DELETE /api/v1/admin/admins/:id
	const removeAdminMatch = pathname.match(
		/^\/api\/v1\/admin\/admins\/([^/]+)$/,
	);
	if (request.method === "DELETE" && removeAdminMatch) {
		return removeAdmin(env, removeAdminMatch[1], auth, request);
	}

	return jsonError("Not found", 404);
}

async function getStats(env: Env) {
	const [spots, hidden, openReports, users] = await Promise.all([
		env.DB
			.prepare("SELECT COUNT(*) as c FROM spots WHERE status = 'active'")
			.first<{ c: number }>(),
		env.DB
			.prepare("SELECT COUNT(*) as c FROM spots WHERE status = 'hidden'")
			.first<{ c: number }>(),
		env.DB
			.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'")
			.first<{ c: number }>(),
		env.DB.prepare("SELECT COUNT(*) as c FROM users").first<{ c: number }>(),
	]);

	return jsonOk({
		activeSpots: spots?.c ?? 0,
		hiddenSpots: hidden?.c ?? 0,
		openReports: openReports?.c ?? 0,
		totalUsers: users?.c ?? 0,
	});
}

async function getReports(env: Env, sp: URLSearchParams) {
	const status = sp.get("status") || "open";

	const { results } = await env.DB.prepare(
		`SELECT r.id, r.spot_id, r.reason, r.status, r.created_at,
      s.name as spot_name, s.city as spot_city
     FROM reports r
     LEFT JOIN spots s ON r.spot_id = s.id
     WHERE r.status = ?1
     ORDER BY r.created_at DESC
     LIMIT 100`,
	)
		.bind(status)
		.all();

	return jsonOk({ reports: results });
}

async function resolveReport(
	env: Env,
	id: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.prepare("UPDATE reports SET status = 'resolved' WHERE id = ?1")
		.bind(id)
		.run();
	await logActivity(env, request, auth, {
		action: "resolve_report",
		detail: `Resolved report`,
		targetType: "report",
		targetId: id,
	});
	return jsonOk({ resolved: true });
}

async function searchSpots(env: Env, sp: URLSearchParams) {
	const q = sp.get("q") || "";
	const status = sp.get("status") || "active";

	const { results } = await env.DB.prepare(
		`SELECT s.id, s.name, s.city, s.status, s.created_at, s.updated_at,
      (SELECT COUNT(*) FROM reports r WHERE r.spot_id = s.id AND r.status = 'open') as report_count
     FROM spots s
     WHERE s.status = ?1
       AND (s.name LIKE ?2 OR s.city LIKE ?2 OR ?3 = '')
     ORDER BY s.created_at DESC
     LIMIT 100`,
	)
		.bind(status, `%${q}%`, q)
		.all();

	return jsonOk({ spots: results });
}

async function setSpotStatus(
	env: Env,
	id: string,
	status: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.prepare("UPDATE spots SET status = ?1 WHERE id = ?2")
		.bind(status, id)
		.run();

	if (status === "hidden") {
		await env.DB.prepare(
			"UPDATE reports SET status = 'resolved' WHERE spot_id = ?1 AND status = 'open'",
		)
			.bind(id)
			.run();
	}

	await logActivity(env, request, auth, {
		action: status === "hidden" ? "hide_spot" : "unhide_spot",
		detail: `Set spot status to ${status}`,
		targetType: "spot",
		targetId: id,
	});

	return jsonOk({ id, status });
}

async function deleteComment(
	env: Env,
	id: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.prepare("DELETE FROM comments WHERE id = ?1").bind(id).run();
	await logActivity(env, request, auth, {
		action: "delete_comment",
		detail: "Deleted comment",
		targetType: "comment",
		targetId: id,
	});
	return jsonOk({ deleted: true, id });
}

async function adminComment(
	request: Request,
	env: Env,
	auth: AuthContext,
) {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const spotId = String(body.spotId ?? "").trim();
	const comment = String(body.comment ?? "").trim();
	const replyTo = String(body.replyTo ?? "").trim();

	if (!spotId || !comment) return jsonError("spotId and comment are required");

	let userId = auth.userId;
	if (!userId) {
		const existing = await env.DB.prepare(
			"SELECT id FROM users WHERE id = 'user_admin_system'",
		).first();
		if (!existing) {
			await env.DB.prepare(
				"INSERT INTO users (id, name, email, is_admin, is_master) VALUES ('user_admin_system', 'Admin', 'admin@hiddenspot.app', 1, 0)",
			).run();
		}
		userId = "user_admin_system";
	}

	const prefix = replyTo ? `@reply: ${replyTo} — ` : "";
	const id = `cmt_${crypto.randomUUID().slice(0, 12)}`;
	await env.DB.prepare(
		"INSERT INTO comments (id, spot_id, user_id, comment) VALUES (?1, ?2, ?3, ?4)",
	)
		.bind(id, spotId, userId, prefix + comment)
		.run();

	return jsonOk({ id }, 201);
}

async function deleteDish(
	env: Env,
	id: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.prepare("DELETE FROM spot_dishes WHERE id = ?1")
		.bind(id)
		.run();
	await logActivity(env, request, auth, {
		action: "delete_dish",
		detail: "Removed must-try dish",
		targetType: "dish",
		targetId: id,
	});
	return jsonOk({ deleted: true, id });
}

async function listUsers(env: Env, sp: URLSearchParams) {
	const q = sp.get("q") || "";
	const limit = Math.min(Number(sp.get("limit")) || 50, 200);

	const { results } = await env.DB.prepare(
		`SELECT u.id, u.name, u.email, u.avatar, u.is_admin, u.is_master, u.created_at,
      (SELECT COUNT(*) FROM spots s WHERE s.created_by_user = u.id) as spot_count,
      (SELECT COUNT(*) FROM comments c WHERE c.user_id = u.id) as comment_count,
      (SELECT COUNT(*) FROM photos p WHERE p.uploaded_by_user = u.id) as photo_count
     FROM users u
     WHERE u.name LIKE ?1 OR u.email LIKE ?1 OR ?2 = ''
     ORDER BY u.created_at DESC
     LIMIT ?3`,
	)
		.bind(`%${q}%`, q, limit)
		.all();

	return jsonOk({ users: results });
}

async function listAdmins(env: Env) {
	const { results } = await env.DB.prepare(
		"SELECT id, name, email, avatar, is_master, created_at FROM users WHERE is_admin = 1 ORDER BY is_master DESC, created_at ASC",
	).all();
	return jsonOk({ admins: results });
}

async function addAdmin(request: Request, env: Env, auth: AuthContext) {
	const isMaster = await checkIsMaster(env, auth);
	if (!isMaster) return jsonError("Only master admin can add admins", 403);

	const body = (await request.json()) as { email?: string };
	if (!body.email) return jsonError("email is required");

	const user = await env.DB.prepare(
		"SELECT id, name, email FROM users WHERE email = ?1",
	)
		.bind(body.email)
		.first<{ id: string }>();

	if (!user) return jsonError("User not found. They must log in at least once first.", 404);

	await env.DB.prepare("UPDATE users SET is_admin = 1 WHERE email = ?1")
		.bind(body.email)
		.run();

	await logActivity(env, request, auth, {
		action: "add_admin",
		detail: `Granted admin to ${body.email}`,
		targetType: "user",
		targetId: user.id,
	});

	return jsonOk({ granted: true, email: body.email });
}

async function removeAdmin(
	env: Env,
	id: string,
	auth: AuthContext,
	request: Request,
) {
	if (auth.userId === id) {
		return jsonError("Cannot remove yourself as admin", 400);
	}

	const isMaster = await checkIsMaster(env, auth);
	if (!isMaster) return jsonError("Only master admin can remove admins", 403);

	const target = await env.DB.prepare(
		"SELECT is_master FROM users WHERE id = ?1",
	)
		.bind(id)
		.first<{ is_master: number }>();
	if (target?.is_master) return jsonError("Cannot remove the master admin", 400);

	await env.DB.prepare("UPDATE users SET is_admin = 0 WHERE id = ?1")
		.bind(id)
		.run();

	await logActivity(env, request, auth, {
		action: "remove_admin",
		detail: "Revoked admin privileges",
		targetType: "user",
		targetId: id,
	});

	return jsonOk({ revoked: true, id });
}

async function getActivityLog(env: Env, sp: URLSearchParams) {
	const action = sp.get("action") || "";
	const deviceId = sp.get("device_id") || "";
	const limit = Math.min(Number(sp.get("limit")) || 50, 200);
	const offset = Number(sp.get("offset")) || 0;

	let where = "WHERE 1=1";
	const bindings: unknown[] = [];
	let idx = 1;

	if (action) {
		where += ` AND a.action = ?${idx++}`;
		bindings.push(action);
	}
	if (deviceId) {
		where += ` AND a.device_id = ?${idx++}`;
		bindings.push(deviceId);
	}

	bindings.push(limit, offset);

	const { results } = await env.DB.prepare(
		`SELECT a.id, a.action, a.detail, a.device_id, a.user_id,
      a.user_agent, a.ip_address, a.target_type, a.target_id, a.created_at,
      u.name as user_name, u.email as user_email, u.avatar as user_avatar
     FROM activity_log a
     LEFT JOIN users u ON a.user_id = u.id
     ${where}
     ORDER BY a.created_at DESC
     LIMIT ?${idx++} OFFSET ?${idx}`,
	)
		.bind(...bindings)
		.all();

	const countResult = await env.DB.prepare(
		`SELECT COUNT(*) as total FROM activity_log a ${where}`,
	)
		.bind(...bindings.slice(0, bindings.length - 2))
		.first<{ total: number }>();

	return jsonOk({
		activities: results,
		total: countResult?.total ?? 0,
		limit,
		offset,
	});
}

async function checkIsMaster(env: Env, auth: AuthContext): Promise<boolean> {
	if (!auth.userId) return auth.isAdmin;
	const user = await env.DB.prepare(
		"SELECT is_master FROM users WHERE id = ?1",
	)
		.bind(auth.userId)
		.first<{ is_master: number }>();
	return user?.is_master === 1 || auth.isAdmin;
}

async function deleteSpot(
	env: Env,
	id: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM spot_dishes WHERE spot_id = ?1").bind(id),
		env.DB.prepare("DELETE FROM photos WHERE spot_id = ?1").bind(id),
		env.DB.prepare("DELETE FROM comments WHERE spot_id = ?1").bind(id),
		env.DB.prepare(
			"UPDATE reports SET status = 'resolved' WHERE spot_id = ?1 AND status = 'open'",
		).bind(id),
		env.DB.prepare("DELETE FROM spots WHERE id = ?1").bind(id),
	]);
	await logActivity(env, request, auth, {
		action: "delete_spot",
		detail: "Permanently deleted spot and all data",
		targetType: "spot",
		targetId: id,
	});
	return jsonOk({ deleted: true, id });
}

async function editSpot(
	request: Request,
	env: Env,
	id: string,
	auth: AuthContext,
) {
	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const updates: string[] = [];
	const values: unknown[] = [];
	let idx = 1;

	if (typeof body.name === "string" && body.name.trim()) {
		updates.push(`name = ?${idx++}`);
		values.push(body.name.trim());
	}
	if (typeof body.city === "string") {
		updates.push(`city = ?${idx++}`);
		values.push(body.city.trim() || null);
	}
	if (typeof body.price_range === "string") {
		updates.push(`price_range = ?${idx++}`);
		values.push(body.price_range.trim() || null);
	}

	if (updates.length === 0) return jsonError("No fields to update");

	updates.push(`updated_at = datetime('now')`);
	values.push(id);
	await env.DB.prepare(
		`UPDATE spots SET ${updates.join(", ")} WHERE id = ?${idx}`,
	)
		.bind(...values)
		.run();

	await logActivity(env, request, auth, {
		action: "edit_spot",
		detail: `Updated: ${Object.keys(body).join(", ")}`,
		targetType: "spot",
		targetId: id,
	});

	return jsonOk({ updated: true, id });
}

async function markDuplicate(
	env: Env,
	id: string,
	request: Request,
	auth: AuthContext,
) {
	await env.DB.prepare("UPDATE spots SET status = 'duplicate' WHERE id = ?1")
		.bind(id)
		.run();

	await env.DB.prepare(
		"UPDATE reports SET status = 'resolved' WHERE spot_id = ?1 AND status = 'open'",
	)
		.bind(id)
		.run();

	await logActivity(env, request, auth, {
		action: "mark_duplicate",
		detail: "Marked spot as duplicate",
		targetType: "spot",
		targetId: id,
	});

	return jsonOk({ id, status: "duplicate" });
}
