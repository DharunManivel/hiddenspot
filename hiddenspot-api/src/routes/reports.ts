import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";
import { logActivity } from "../activity";

export async function handleReports(
	request: Request,
	env: Env,
	auth: AuthContext,
): Promise<Response> {
	if (request.method !== "POST") return jsonError("Method not allowed", 405);

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return jsonError("Invalid JSON body");
	}

	const spotId = String(body.spotId ?? "").trim();
	const reason = String(body.reason ?? "").trim();

	if (!spotId || !reason) {
		return jsonError("spotId and reason are required");
	}

	const id = `rpt_${crypto.randomUUID().slice(0, 12)}`;
	await env.DB.prepare(
		`INSERT INTO reports (id, spot_id, user_id, device_id, reason)
     VALUES (?1, ?2, ?3, ?4, ?5)`,
	)
		.bind(id, spotId, auth.userId, auth.deviceId, reason)
		.run();

	await logActivity(env, request, auth, {
		action: "report_spot",
		detail: reason,
		targetType: "spot",
		targetId: spotId,
	});

	return jsonOk({ id }, 201);
}
