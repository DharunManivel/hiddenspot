import type { Env, AuthContext } from "./index";

export async function parseAuth(
	request: Request,
	env: Env,
): Promise<AuthContext> {
	const deviceId = request.headers.get("x-device-id");
	const authHeader = request.headers.get("authorization");
	const adminSecret = request.headers.get("x-admin-secret");

	let userId: string | null = null;
	let isAdmin = false;

	if (adminSecret && env.ADMIN_SECRET && adminSecret === env.ADMIN_SECRET) {
		isAdmin = true;
	}

	if (authHeader?.startsWith("Bearer ")) {
		const token = authHeader.slice(7);
		try {
			const payload = await verifyGoogleToken(token, env.GOOGLE_CLIENT_ID);
			if (payload) {
				const user = await upsertUser(env.DB, payload);
				userId = user.id;
				isAdmin = isAdmin || user.is_admin === 1;
			}
		} catch {
			// invalid token, continue as anonymous
		}
	}

	return { deviceId, userId, isAdmin };
}

interface GooglePayload {
	sub: string;
	name?: string;
	email?: string;
	picture?: string;
}

async function verifyGoogleToken(
	token: string,
	_clientId?: string,
): Promise<GooglePayload | null> {
	try {
		const res = await fetch(
			`https://oauth2.googleapis.com/tokeninfo?id_token=${token}`,
		);
		if (!res.ok) return null;
		const data = (await res.json()) as Record<string, string>;
		return {
			sub: data.sub,
			name: data.name,
			email: data.email,
			picture: data.picture,
		};
	} catch {
		return null;
	}
}

interface UserRow {
	id: string;
	is_admin: number;
}

async function upsertUser(
	db: D1Database,
	payload: GooglePayload,
): Promise<UserRow> {
	const existing = await db
		.prepare("SELECT id, is_admin FROM users WHERE google_id = ?1")
		.bind(payload.sub)
		.first<UserRow>();

	if (existing) return existing;

	const id = `user_${crypto.randomUUID().slice(0, 12)}`;
	await db
		.prepare(
			`INSERT INTO users (id, google_id, name, email, avatar)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
		)
		.bind(id, payload.sub, payload.name ?? "", payload.email ?? "", payload.picture ?? "")
		.run();

	return { id, is_admin: 0 };
}
