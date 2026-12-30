export type OtpProviderMode = "msg91" | "2factor" | "demo";

export function getActiveOtpProvider(): OtpProviderMode {
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    return "msg91";
  }
  if (process.env.TWOFACTOR_API_KEY) {
    return "2factor";
  }
  return "demo";
}

function normalize10(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export async function sendMobileOtp(phone: string): Promise<{
  ok: boolean;
  mode: OtpProviderMode;
  sessionId?: string;
  message: string;
}> {
  const digits = normalize10(phone);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      ok: false,
      mode: getActiveOtpProvider(),
      message: "Enter a valid 10-digit Indian mobile number.",
    };
  }

  const mode = getActiveOtpProvider();

  if (mode === "msg91") {
    const authkey = process.env.MSG91_AUTH_KEY!;
    const templateId = process.env.MSG91_TEMPLATE_ID!;
    const res = await fetch(
      `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(
        templateId
      )}&mobile=91${digits}&otp_length=6`,
      {
        method: "POST",
        headers: {
          authkey,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.type === "error") {
      return {
        ok: false,
        mode,
        message: data?.message || "Failed to send SMS OTP via MSG91.",
      };
    }
    return {
      ok: true,
      mode,
      message: `OTP sent via SMS to +91 ${digits}.`,
    };
  }

  if (mode === "2factor") {
    const apiKey = process.env.TWOFACTOR_API_KEY!;
    const res = await fetch(
      `https://2factor.in/API/V1/${encodeURIComponent(apiKey)}/SMS/+91${digits}/AUTOGEN`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.Status !== "Success") {
      return {
        ok: false,
        mode,
        message: data?.Details || "Failed to send SMS OTP via 2Factor.",
      };
    }
    return {
      ok: true,
      mode,
      sessionId: data.Details,
      message: `OTP sent via SMS to +91 ${digits}.`,
    };
  }

  // Zero-cost local/beta fallback when provider keys aren't configured
  return {
    ok: true,
    mode: "demo",
    sessionId: `demo-${digits}`,
    message: `Demo mode active — enter OTP 123456 for +91 ${digits}.`,
  };
}

export async function verifyMobileOtp(input: {
  phone: string;
  otp: string;
  sessionId?: string;
}): Promise<{ ok: boolean; mode: OtpProviderMode; message?: string }> {
  const digits = normalize10(input.phone);
  const code = input.otp.trim();
  const mode = getActiveOtpProvider();

  if (mode === "msg91") {
    const authkey = process.env.MSG91_AUTH_KEY!;
    const res = await fetch(
      `https://control.msg91.com/api/v5/otp/verify?otp=${encodeURIComponent(
        code
      )}&mobile=91${digits}`,
      {
        headers: { authkey },
        cache: "no-store",
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.type !== "success") {
      return {
        ok: false,
        mode,
        message: data?.message || "Invalid or expired SMS OTP.",
      };
    }
    return { ok: true, mode };
  }

  if (mode === "2factor") {
    if (!input.sessionId) {
      return {
        ok: false,
        mode,
        message: "Please tap Send OTP first to start a verification session.",
      };
    }
    const apiKey = process.env.TWOFACTOR_API_KEY!;
    const res = await fetch(
      `https://2factor.in/API/V1/${encodeURIComponent(
        apiKey
      )}/SMS/VERIFY/${encodeURIComponent(input.sessionId)}/${encodeURIComponent(code)}`,
      { cache: "no-store" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.Status !== "Success") {
      return {
        ok: false,
        mode,
        message: data?.Details || "Invalid or expired SMS OTP.",
      };
    }
    return { ok: true, mode };
  }

  if (code !== "123456") {
    return {
      ok: false,
      mode: "demo",
      message: "Invalid OTP. Use demo code 123456 until SMS keys are configured.",
    };
  }
  return { ok: true, mode: "demo" };
}
