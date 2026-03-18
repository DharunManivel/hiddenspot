import type { Env } from "../index";
import { jsonOk, jsonError } from "../index";

export async function handlePlaces(request: Request, env: Env, url: URL): Promise<Response> {
	if (request.method !== "GET") {
		return jsonError("Method not allowed", 405, request);
	}

	// Diagnostic endpoint to check Google API key status
	if (url.pathname.endsWith("/debug")) {
		const key = env.GOOGLE_MAPS_KEY;
		if (!key) {
			return jsonOk(
				{
					google_key_set: false,
					message: "GOOGLE_MAPS_KEY is not configured. Falling back to Nominatim.",
				},
				200,
				request,
			);
		}
		try {
			const res = await fetch(
				`https://maps.googleapis.com/maps/api/place/textsearch/json?query=test&key=${key}`,
			);
			const data = (await res.json()) as { status?: string; error_message?: string };
			return jsonOk(
				{
					google_key_set: true,
					google_api_status: data.status,
					google_error_message: data.error_message || null,
				},
				200,
				request,
			);
		} catch (e) {
			return jsonOk(
				{ google_key_set: true, error: String(e) },
				200,
				request,
			);
		}
	}

	const q = url.searchParams.get("q");
	if (!q || q.trim().length < 3) {
		return jsonOk({ places: [] }, 200, request);
	}

	const key = env.GOOGLE_MAPS_KEY;
	if (key) {
		try {
			const googleUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(q.trim())}&key=${key}`;
			const res = await fetch(googleUrl);
			const data = (await res.json()) as {
				status?: string;
				error_message?: string;
				results?: {
					name: string;
					formatted_address: string;
					geometry: { location: { lat: number; lng: number } };
					address_components?: { long_name: string; types: string[] }[];
				}[];
			};

			console.log("Google Places API status:", data.status, data.error_message || "");

			if (data.status === "OK" || data.status === "ZERO_RESULTS") {
				const results = (data.results || []).slice(0, 5).map((r) => {
					const cityComp = r.address_components?.find(
						(c) =>
							c.types.includes("locality") ||
							c.types.includes("administrative_area_level_2"),
					);
					const city =
						cityComp?.long_name ||
						r.formatted_address?.split(",").slice(1, 2).join("").trim() ||
						"";
					return {
						name: r.name,
						displayName: `${r.name}, ${r.formatted_address}`,
						lat: r.geometry.location.lat,
						lng: r.geometry.location.lng,
						city,
					};
				});
				return jsonOk({ places: results, provider: "google" }, 200, request);
			}

			// Non-OK status — log and fall through to Nominatim
			console.error(
				"Google Places API returned non-OK status:",
				data.status,
				data.error_message,
			);
		} catch (e) {
			console.error("Google Places error:", e);
		}
	}

	// Fallback to Nominatim
	try {
		const res = await fetch(
			`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q.trim())}&format=json&addressdetails=1&limit=5`,
			{ headers: { "Accept-Language": "en", "User-Agent": "HiddenSpot/1.0" } },
		);
		const data = (await res.json()) as {
			display_name: string;
			lat: string;
			lon: string;
			address?: { city?: string; town?: string; village?: string };
		}[];
		const places = data.map((p) => ({
			name: p.display_name.split(",")[0].trim(),
			displayName: p.display_name,
			lat: parseFloat(p.lat),
			lng: parseFloat(p.lon),
			city: p.address?.city || p.address?.town || p.address?.village || "",
		}));
		return jsonOk({ places, provider: "nominatim" }, 200, request);
	} catch (e) {
		console.error("Nominatim error:", e);
		return jsonOk({ places: [] }, 200, request);
	}
}
