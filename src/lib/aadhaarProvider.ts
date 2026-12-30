export type AadhaarProviderMode = "cashfree" | "demo";

export function getActiveAadhaarProvider(): AadhaarProviderMode {
  if (process.env.CASHFREE_CLIENT_ID && process.env.CASHFREE_CLIENT_SECRET) {
    return "cashfree";
  }
  return "demo";
}

function getCashfreeBaseUrl(): string {
  return process.env.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com"
    : "https://sandbox.cashfree.com";
}

export async function sendAadhaarOkycOtp(aadhaar12: string): Promise<{
  ok: boolean;
  mode: AadhaarProviderMode;
  refId?: string;
  message: string;
}> {
  const mode = getActiveAadhaarProvider();

  if (mode === "cashfree") {
    const res = await fetch(`${getCashfreeBaseUrl()}/verification/offline-aadhaar/otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_CLIENT_ID!,
        "x-client-secret": process.env.CASHFREE_CLIENT_SECRET!,
      },
      body: JSON.stringify({ aadhaar_number: aadhaar12 }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ref_id) {
      return {
        ok: false,
        mode,
        message: data?.message || "Could not trigger Aadhaar OTP via Cashfree.",
      };
    }
    return {
      ok: true,
      mode,
      refId: String(data.ref_id),
      message: data.message || "UIDAI OTP sent to your Aadhaar-linked mobile number.",
    };
  }

  return {
    ok: true,
    mode: "demo",
    refId: `demo-aadhaar-${aadhaar12.slice(-4)}`,
    message: "Demo mode active — enter UIDAI demo OTP 123456.",
  };
}

export async function verifyAadhaarOkycOtp(input: {
  refId?: string;
  otp: string;
}): Promise<{
  ok: boolean;
  mode: AadhaarProviderMode;
  verifiedName?: string;
  message?: string;
}> {
  const code = input.otp.trim();
  const mode = getActiveAadhaarProvider();

  if (mode === "cashfree") {
    if (!input.refId) {
      return {
        ok: false,
        mode,
        message: "Please tap Send UIDAI OTP first.",
      };
    }
    const res = await fetch(`${getCashfreeBaseUrl()}/verification/offline-aadhaar/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_CLIENT_ID!,
        "x-client-secret": process.env.CASHFREE_CLIENT_SECRET!,
      },
      body: JSON.stringify({
        otp: code,
        ref_id: input.refId,
      }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data?.status).toUpperCase() !== "VALID") {
      return {
        ok: false,
        mode,
        message: data?.message || "Invalid or expired Aadhaar OTP.",
      };
    }
    return {
      ok: true,
      mode,
      verifiedName: typeof data.name === "string" ? data.name : undefined,
    };
  }

  if (code !== "123456") {
    return {
      ok: false,
      mode: "demo",
      message: "Invalid UIDAI OTP. Use demo code 123456 until Cashfree keys are configured.",
    };
  }
  return { ok: true, mode: "demo" };
}
