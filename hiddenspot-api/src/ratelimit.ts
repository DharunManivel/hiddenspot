import type { Env, AuthContext } from "./index";

const LIMITS: Record<string, { anon: number; auth: number }> = {
	add_spot: { anon: 3, auth: 10 },
	add_dish: { anon: 10, auth: 30 },
	upload_photo: { anon: 10, auth: 30 },
	comment: { anon: 0, auth: 20 },
};

export async function checkRateLimit(
	env: Env,
	auth: AuthContext,
	action: string,
): Promise<{ allowed: boolean; message?: string }> {
	if (auth.isAdmin) return { allowed: true };

	const limits = LIMITS[action];
	if (!limits) return { allowed: true };

	const isAuth = !!auth.userId;
	const maxCount = isAuth ? limits.auth : limits.anon;

	if (maxCount === 0 && !isAuth) {
		return { allowed: false, message: "Sign in to perform this action." };
	}

	const key = auth.userId ?? auth.deviceId ?? "unknown";
	const today = new Date().toISOString().slice(0, 10);

	const row = await env.DB.prepare(
		"SELECT count FROM rate_limits WHERE key = ?1 AND action = ?2 AND date = ?3",
	)
		.bind(key, action, today)
		.first<{ count: number }>();

	const current = row?.count ?? 0;

	if (current >= maxCount) {
		return {
			allowed: false,
			message: isAuth
				? `Daily limit reached for ${action.replace("_", " ")}.`
				: "You reached the anonymous limit. Sign in to add more.",
		};
	}

	await env.DB.prepare(
		`INSERT INTO rate_limits (key, action, date, count)
     VALUES (?1, ?2, ?3, 1)
     ON CONFLICT(key, action, date) DO UPDATE SET count = count + 1`,
	)
		.bind(key, action, today)
		.run();

	return { allowed: true };
}
