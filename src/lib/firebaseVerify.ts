import { createRemoteJWKSet, jwtVerify } from "jose";

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  )
);

export function isFirebaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID
  );
}

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  );
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  phoneNumber: string;
}> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error("Firebase Project ID is not configured on the server.");
  }

  const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });

  const uid = typeof payload.sub === "string" ? payload.sub : "";
  const phoneNumber =
    typeof payload.phone_number === "string" ? payload.phone_number : "";

  if (!uid || !phoneNumber) {
    throw new Error("Token does not contain a verified phone number.");
  }

  return { uid, phoneNumber };
}
