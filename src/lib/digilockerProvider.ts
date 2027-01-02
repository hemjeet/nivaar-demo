export type DigilockerMode = "cashfree" | "demo" | "disabled";

export function getActiveDigilockerProvider(): DigilockerMode {
  if (
    process.env.NEXT_PUBLIC_DEMO_MODE !== "true" &&
    process.env.CASHFREE_CLIENT_ID &&
    process.env.CASHFREE_CLIENT_SECRET
  ) {
    return "cashfree";
  }
  if (
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    process.env.NODE_ENV !== "production"
  ) {
    return "demo";
  }
  return "disabled";
}

function getCashfreeBaseUrl(): string {
  return process.env.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com"
    : "https://sandbox.cashfree.com";
}

export async function createDigilockerSession(input: {
  verificationId: string;
  redirectUrl: string;
}): Promise<{
  ok: boolean;
  mode: DigilockerMode;
  url?: string;
  verificationId: string;
  message?: string;
}> {
  const mode = getActiveDigilockerProvider();

  if (mode === "disabled") {
    return {
      ok: false,
      mode,
      verificationId: input.verificationId,
      message: "DigiLocker identity verification is not enabled in this environment.",
    };
  }

  if (mode === "cashfree") {
    const res = await fetch(`${getCashfreeBaseUrl()}/verification/digilocker`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_CLIENT_ID!,
        "x-client-secret": process.env.CASHFREE_CLIENT_SECRET!,
      },
      body: JSON.stringify({
        verification_id: input.verificationId,
        document_requested: ["AADHAAR"],
        redirect_url: input.redirectUrl,
      }),
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.url) {
      return {
        ok: false,
        mode,
        verificationId: input.verificationId,
        message: data?.message || "Could not start DigiLocker session with Cashfree.",
      };
    }

    return {
      ok: true,
      mode,
      url: String(data.url),
      verificationId: String(data.verification_id || input.verificationId),
    };
  }

  const demoCallback = `${input.redirectUrl}?verification_id=${encodeURIComponent(
    input.verificationId
  )}&mode=demo`;
  return {
    ok: true,
    mode: "demo",
    url: demoCallback,
    verificationId: input.verificationId,
  };
}

export async function fetchDigilockerAadhaar(input: {
  verificationId: string;
  demoSeed?: string;
  demoLast4?: string;
}): Promise<{
  ok: boolean;
  mode: DigilockerMode;
  last4?: string;
  identitySeed?: string;
  verifiedName?: string;
  message?: string;
}> {
  const mode = getActiveDigilockerProvider();

  if (mode === "disabled") {
    return {
      ok: false,
      mode,
      message: "DigiLocker identity verification is not enabled in this environment.",
    };
  }

  if (mode === "cashfree") {
    const url = `${getCashfreeBaseUrl()}/verification/digilocker/document/AADHAAR?verification_id=${encodeURIComponent(
      input.verificationId
    )}`;
    const res = await fetch(url, {
      headers: {
        "x-client-id": process.env.CASHFREE_CLIENT_ID!,
        "x-client-secret": process.env.CASHFREE_CLIENT_SECRET!,
      },
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data?.status).toUpperCase() !== "SUCCESS") {
      return {
        ok: false,
        mode,
        message:
          data?.message ||
          "DigiLocker verification was not completed. Please try again.",
      };
    }

    const maskedUid = String(data?.uid || "");
    const digitsOnly = maskedUid.replace(/\D/g, "");
    const last4 = digitsOnly.slice(-4) || "XXXX";
    const identitySeed =
      data?.reference_id || `${maskedUid}|${data?.name || ""}|${data?.dob || ""}`;

    return {
      ok: true,
      mode,
      last4,
      identitySeed: String(identitySeed),
      verifiedName: typeof data?.name === "string" ? data.name : undefined,
    };
  }

  const last4 = (input.demoLast4 || "6172").replace(/\D/g, "").slice(-4) || "6172";
  const identitySeed = input.demoSeed || `demo-digilocker-${last4}`;
  return {
    ok: true,
    mode: "demo",
    last4,
    identitySeed,
  };
}
