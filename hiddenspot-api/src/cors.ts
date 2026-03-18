const ALLOWED_ORIGINS = [
	"https://hiddenspot.in",
	"https://www.hiddenspot.in",
	"http://localhost:5173",
];

export function getCorsHeaders(request?: Request): Record<string, string> {
	const origin = request?.headers.get("Origin") || "";
	const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
	return {
		"Access-Control-Allow-Origin": allowed,
		"Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
		"Access-Control-Allow-Headers":
			"Content-Type,Authorization,x-device-id,x-admin-secret,captcha-token",
	};
}

export const corsHeaders = getCorsHeaders();

export function handleCors(request?: Request) {
	return new Response(null, { status: 204, headers: getCorsHeaders(request) });
}
