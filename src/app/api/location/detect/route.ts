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
        5
      )}&lon=${lon.toFixed(5)}&zoom=18&addressdetails=1`;
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "NivaarMarketplace/1.0 (https://www.nivaarmarketplace.in; support@nivaarmarketplace.in)",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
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
      const state = addr.state || "";
      const city = normalizeDetectedCity(rawCity);

      // Build an exact area / sector / locality label (e.g. "Dwarka Sector 18")
      // without storing GPS coordinates or street house numbers.
      const cityLower = city.toLowerCase();
      const candidates = [
        addr.suburb,
        addr.neighbourhood,
        addr.quarter,
        addr.residential,
        addr.city_district,
        addr.road,
      ]
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter((v) => v && v.toLowerCase() !== cityLower);

      const parts: string[] = [];
      for (const c of candidates) {
        const dup = parts.some(
          (p) =>
            p.toLowerCase() === c.toLowerCase() ||
            p.toLowerCase().includes(c.toLowerCase()) ||
            c.toLowerCase().includes(p.toLowerCase())
        );
        if (!dup) parts.push(c);
        if (parts.length === 2) break;
      }
      const locality = parts.join(", ");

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
