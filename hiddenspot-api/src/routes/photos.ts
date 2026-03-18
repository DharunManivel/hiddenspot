import type { Env, AuthContext } from "../index";
import { jsonOk, jsonError } from "../index";
import { checkRateLimit } from "../ratelimit";
import { logActivity } from "../activity";

export async function handlePhotos(
	request: Request,
	env: Env,
	auth: AuthContext,
	url: URL,
): Promise<Response> {
	// Serve photo files from R2: GET /api/v1/photos/file/spots/{spotId}/{filename}
	if (request.method === "GET") {
		const filePrefix = "/api/v1/photos/file/";
		if (url.pathname.startsWith(filePrefix)) {
			const key = url.pathname.slice(filePrefix.length);
			if (!key) {
				return jsonError("Photo key is required", 400, request);
			}
			const object = await env.PHOTOS.get(key);
			if (!object) {
				return new Response("Not found", { status: 404 });
			}
			const headers = new Headers();
			headers.set(
				"content-type",
				object.httpMetadata?.contentType ?? "image/jpeg",
			);
			headers.set("cache-control", "public, max-age=31536000, immutable");
			headers.set("Access-Control-Allow-Origin", "*");
			return new Response(object.body, { headers });
		}
		return jsonError("Not found", 404, request);
	}

	if (request.method !== "POST") return jsonError("Method not allowed", 405);

	const rl = await checkRateLimit(env, auth, "upload_photo");
	if (!rl.allowed) return jsonError(rl.message!, 429);

	const formData = await request.formData();
	const spotId = formData.get("spotId") as string;
	const image = formData.get("image") as File | null;

	if (!spotId || !image) {
		return jsonError("spotId and image are required");
	}

	const ext = image.name.split(".").pop() || "jpg";
	const key = `spots/${spotId}/${crypto.randomUUID().slice(0, 12)}.${ext}`;

	await env.PHOTOS.put(key, image.stream(), {
		httpMetadata: { contentType: image.type },
	});

	const imageUrl = `/photos/${key}`;

	const id = `photo_${crypto.randomUUID().slice(0, 12)}`;
	await env.DB.prepare(
		`INSERT INTO photos (id, spot_id, image_url, uploaded_by_device, uploaded_by_user)
     VALUES (?1, ?2, ?3, ?4, ?5)`,
	)
		.bind(id, spotId, imageUrl, auth.deviceId, auth.userId)
		.run();

	await logActivity(env, request, auth, {
		action: "upload_photo",
		detail: `Photo for spot`,
		targetType: "spot",
		targetId: spotId,
	});

	return jsonOk({ url: imageUrl }, 201);
}
