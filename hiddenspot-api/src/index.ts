import { handleSpots } from "./routes/spots";
import { handlePlaces } from "./routes/places";
import { handlePhotos } from "./routes/photos";
import { handleComments } from "./routes/comments";
import { handleTrails } from "./routes/trails";
import { handleLeaderboard } from "./routes/leaderboard";
import { handleReports } from "./routes/reports";
import { handleAuth } from "./routes/auth";
import { handleAdmin } from "./routes/admin";
import { getCorsHeaders, handleCors } from "./cors";
import { parseAuth } from "./auth";

export interface Env {
	DB: D1Database;
	PHOTOS: R2Bucket;
	GOOGLE_CLIENT_ID?: string;
	GOOGLE_MAPS_KEY?: string;
	ADMIN_SECRET?: string;
}

export interface AuthContext {
	deviceId: string | null;
	userId: string | null;
	isAdmin: boolean;
}

export function jsonOk(data: unknown, status = 200, request?: Request) {
	return new Response(JSON.stringify({ success: true, data }), {
		status,
		headers: { "content-type": "application/json", ...getCorsHeaders(request) },
	});
}

export function jsonError(message: string, status = 400, request?: Request) {
	return new Response(JSON.stringify({ success: false, error: message }), {
		status,
		headers: { "content-type": "application/json", ...getCorsHeaders(request) },
	});
}

export default {
	async fetch(request, env): Promise<Response> {
		if (request.method === "OPTIONS") {
			return handleCors(request);
		}

		const url = new URL(request.url);
		const { pathname } = url;

		if (pathname === "/api/v1/health") {
			return jsonOk({ status: "ok" });
		}

		const auth = await parseAuth(request, env);

		if (pathname.startsWith("/api/v1/admin")) {
			return handleAdmin(request, env, auth, url);
		}
		if (pathname.startsWith("/api/v1/places")) {
			return handlePlaces(request, env, url);
		}
		if (pathname.startsWith("/api/v1/spots")) {
			return handleSpots(request, env, auth, url);
		}
		if (pathname.startsWith("/api/v1/photos")) {
			return handlePhotos(request, env, auth, url);
		}
		if (pathname.startsWith("/api/v1/comments")) {
			return handleComments(request, env, auth, url);
		}
		if (pathname.startsWith("/api/v1/trails")) {
			return handleTrails(request, env, url);
		}
		if (pathname === "/api/v1/leaderboard") {
			return handleLeaderboard(request, env);
		}
		if (pathname.startsWith("/api/v1/reports")) {
			return handleReports(request, env, auth);
		}
		if (pathname.startsWith("/api/v1/auth")) {
			return handleAuth(request, env, auth);
		}

		// Serve R2 photos
		if (pathname.startsWith("/photos/")) {
			const key = pathname.slice("/photos/".length);
			const object = await env.PHOTOS.get(key);
			if (!object) {
				return new Response("Not found", { status: 404 });
			}
			const headers = new Headers(getCorsHeaders(request));
			headers.set(
				"content-type",
				object.httpMetadata?.contentType ?? "image/jpeg",
			);
			headers.set("cache-control", "public, max-age=31536000, immutable");
			return new Response(object.body, { headers });
		}

		if (pathname.startsWith("/api/")) {
			return jsonError("Not found", 404);
		}

		return new Response("HiddenSpot API", { status: 200 });
	},
} satisfies ExportedHandler<Env>;
