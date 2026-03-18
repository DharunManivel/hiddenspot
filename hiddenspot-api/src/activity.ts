import type { Env, AuthContext } from "./index";

export interface ActivityEntry {
	action: string;
	detail?: string;
	targetType?: string;
	targetId?: string;
}

export async function logActivity(
	env: Env,
	request: Request,
	auth: AuthContext,
	entry: ActivityEntry,
): Promise<void> {
	try {
		const id = `act_${crypto.randomUUID().slice(0, 16)}`;
		const userAgent = request.headers.get("user-agent") || null;
		const ip =
			request.headers.get("cf-connecting-ip") ||
			request.headers.get("x-forwarded-for") ||
			request.headers.get("x-real-ip") ||
			null;

		await env.DB.prepare(
			`INSERT INTO activity_log (id, action, detail, device_id, user_id, user_agent, ip_address, target_type, target_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
		)
			.bind(
				id,
				entry.action,
				entry.detail || null,
				auth.deviceId,
				auth.userId,
				userAgent,
				ip,
				entry.targetType || null,
				entry.targetId || null,
			)
			.run();
	} catch {
		// Never let logging failures break the main request
	}
}
