"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  ConfirmationResult,
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber,
} from "firebase/auth";

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
}

function getFirebaseAuth() {
  const app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
  return getAuth(app);
}

let activeVerifier: RecaptchaVerifier | null = null;

export function clearFirebaseRecaptcha() {
  if (activeVerifier) {
    try {
      activeVerifier.clear();
    } catch {
      // ignore cleanup error
    }
    activeVerifier = null;
  }
}

export async function sendFirebasePhoneOtp(
  phone10: string,
  containerId: string
): Promise<ConfirmationResult> {
  const auth = getFirebaseAuth();
  const digits = phone10.replace(/\D/g, "").slice(-10);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  clearFirebaseRecaptcha();

  const host = document.getElementById(containerId);
  if (!host) {
    throw new Error("reCAPTCHA mount element not found.");
  }
  host.innerHTML = "";
  const mount = document.createElement("div");
  mount.id = `fb-rc-${Date.now()}`;
  host.appendChild(mount);

  activeVerifier = new RecaptchaVerifier(auth, mount, {
    size: "normal",
  });

  try {
    await activeVerifier.render();
    return await signInWithPhoneNumber(auth, `+91${digits}`, activeVerifier);
  } catch (err) {
    console.error("Firebase Phone OTP error:", err);
    clearFirebaseRecaptcha();
    host.innerHTML = "";
    throw err;
  }
}

export async function confirmFirebasePhoneOtp(
  confirmation: ConfirmationResult,
  otp: string
): Promise<string> {
  const cred = await confirmation.confirm(otp.trim());
  return cred.user.getIdToken(true);
}
