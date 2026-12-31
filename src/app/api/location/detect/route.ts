import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { normalizeDetectedCity } from "@/lib/constants";

/**
 * Privacy-first Indian city detection:
 * 1) Without lat/lon: uses Vercel edge IP geo headers (zero prompt, zero storage).
 * 2) With ?lat=&lon=: reverse-geocodes via OpenStreetMap Nominatim and returns
 *    ONLY city/locality/state — exact GPS coordinates are never stored or logged.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latRaw = searchParams.get("lat");
  const lonRaw = searchParams.get("lon");

  if (latRaw && lonRaw) {
    const rl = await checkRateLimit(`geo:${getClientIp(req)}`, 15, 600);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many location lookups. Please select your city manually." },
        { status: 429 }
      );
    }

    const lat = Number(latRaw);
    const lon = Number(lonRaw);
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }

    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(
        4
      )}&lon=${lon.toFixed(4)}&zoom=14&addressdetails=1`;
      const res = await fetch(url, {
        headers: { "User-Agent": "NivaarMarketplace/1.0" },
        cache: "no-store",
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: "Could not resolve city right now. Please choose manually." },
          { status: 502 }
        );
      }
      const data = await res.json();
      const addr = data?.address || {};
      const rawCity =
        addr.city ||
        addr.town ||
        addr.state_district ||
        addr.county ||
        addr.village ||
        "";
      const locality =
        addr.suburb || addr.neighbourhood || addr.residential || addr.road || "";
      const state = addr.state || "";
      const city = normalizeDetectedCity(rawCity);

      return NextResponse.json({
        city,
        locality,
        state,
        source: "gps",
      });
    } catch {
      return NextResponse.json(
        { error: "Location lookup failed. Please select your city manually." },
        { status: 502 }
      );
    }
  }

  // Fallback: zero-prompt Vercel IP geo headers (unavailable on localhost)
  const ipCity = req.headers.get("x-vercel-ip-city");
  const ipRegion = req.headers.get("x-vercel-ip-country-region") || "";
  const ipCountry = req.headers.get("x-vercel-ip-country") || "";

  if (!ipCity || (ipCountry && ipCountry !== "IN")) {
    return NextResponse.json({
      city: "",
      locality: "",
      state: "",
      source: "unavailable",
    });
  }

  return NextResponse.json({
    city: normalizeDetectedCity(ipCity),
    locality: "",
    state: decodeURIComponent(ipRegion),
    source: "ip",
  });
}
