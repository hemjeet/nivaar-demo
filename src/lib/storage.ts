import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function isCloudStorageConfigured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (cachedClient) return cachedClient;
  const endpoint = process.env.S3_ENDPOINT || undefined;
  cachedClient = new S3Client({
    region: process.env.S3_REGION || "ap-south-1",
    endpoint,
    forcePathStyle: Boolean(endpoint),
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
  return cachedClient;
}

export function getBucketForPurpose(purpose: "photo" | "bill"): string {
  if (purpose === "bill" && process.env.S3_PRIVATE_BUCKET) {
    return process.env.S3_PRIVATE_BUCKET;
  }
  return process.env.S3_BUCKET || "";
}

export async function createPresignedUpload(input: {
  contentType: string;
  purpose: "photo" | "bill";
  sizeBytes?: number;
}): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  const ext = ALLOWED_IMAGE_TYPES[input.contentType];
  if (!ext) throw new Error("Unsupported image format");
  if (
    typeof input.sizeBytes === "number" &&
    (input.sizeBytes < 1 || input.sizeBytes > MAX_UPLOAD_BYTES)
  ) {
    throw new Error("File size exceeds allowed limit");
  }

  const folder = input.purpose === "bill" ? "invoices" : "listings";
  const key = `${folder}/${randomUUID()}.${ext}`;
  const bucket = getBucketForPurpose(input.purpose);

  const cmd = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: input.contentType,
    ...(typeof input.sizeBytes === "number" ? { ContentLength: input.sizeBytes } : {}),
  });

  const uploadUrl = await getSignedUrl(getS3Client(), cmd, { expiresIn: 300 });

  const baseUrl = (process.env.S3_PUBLIC_BASE_URL || "").replace(/\/+$/, "");
  const publicUrl =
    input.purpose === "bill"
      ? `private://${key}`
      : baseUrl
        ? `${baseUrl}/${key}`
        : `https://${bucket}.s3.${process.env.S3_REGION || "ap-south-1"}.amazonaws.com/${key}`;

  return { uploadUrl, publicUrl, key };
}

export async function getPrivateInvoiceSignedUrl(key: string): Promise<string> {
  const cleanKey = key.replace(/^private:\/\//, "");
  const bucket = getBucketForPurpose("bill");
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: cleanKey });
  return getSignedUrl(getS3Client(), cmd, { expiresIn: 600 });
}

export async function putBufferToCloud(input: {
  buffer: Buffer;
  contentType: string;
  purpose: "photo" | "bill";
}): Promise<string> {
  const ext = ALLOWED_IMAGE_TYPES[input.contentType];
  if (!ext) throw new Error("Unsupported image format");

  const folder = input.purpose === "bill" ? "invoices" : "listings";
  const key = `${folder}/${randomUUID()}.${ext}`;
  const bucket = getBucketForPurpose(input.purpose);

  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: input.buffer,
      ContentType: input.contentType,
    })
  );

  if (input.purpose === "bill") {
    return `private://${key}`;
  }
  const baseUrl = (process.env.S3_PUBLIC_BASE_URL || "").replace(/\/+$/, "");
  return baseUrl
    ? `${baseUrl}/${key}`
    : `https://${bucket}.s3.${process.env.S3_REGION || "ap-south-1"}.amazonaws.com/${key}`;
}

function isSafeStorageKey(key: string, requiredPrefix: string): boolean {
  if (!key.startsWith(requiredPrefix)) return false;
  if (key.includes("..") || key.includes("\\") || key.includes("//")) return false;
  if (key.length <= requiredPrefix.length) return false;
  return true;
}

/**
 * Extracts a safe `listings/...` object key only if the URL belongs to this
 * environment's configured public photos bucket / CDN host.
 * Rejects `/seed/`, local `/uploads/`, wrong buckets, traversal, and external URLs.
 */
export function extractOwnedPhotoKey(rawUrl: string): string | null {
  if (!rawUrl || !rawUrl.startsWith("https://")) return null;
  const bucket = (process.env.S3_BUCKET || "").trim();
  const region = (process.env.S3_REGION || "ap-south-1").trim();
  if (!bucket) return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  let candidatePath: string | null = null;
  const publicBase = (process.env.S3_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
  if (publicBase) {
    try {
      const base = new URL(publicBase);
      const basePath = base.pathname.replace(/\/+$/, "");
      if (
        parsed.origin === base.origin &&
        (basePath === "" || parsed.pathname.startsWith(`${basePath}/`))
      ) {
        candidatePath = parsed.pathname.slice(basePath.length).replace(/^\/+/, "");
      }
    } catch {
      // Ignore malformed S3_PUBLIC_BASE_URL and fall back to bucket host checks
    }
  }

  if (candidatePath === null) {
    const allowedHosts = new Set([
      `${bucket}.s3.${region}.amazonaws.com`,
      `${bucket}.s3.amazonaws.com`,
    ]);
    if (allowedHosts.has(parsed.host)) {
      candidatePath = parsed.pathname.replace(/^\/+/, "");
    } else if (process.env.S3_ENDPOINT) {
      try {
        const ep = new URL(process.env.S3_ENDPOINT);
        const prefix = `/${bucket}/`;
        if (parsed.origin === ep.origin && parsed.pathname.startsWith(prefix)) {
          candidatePath = parsed.pathname.slice(prefix.length);
        }
      } catch {
        return null;
      }
    }
  }

  if (!candidatePath) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(candidatePath);
  } catch {
    return null;
  }
  return isSafeStorageKey(decoded, "listings/") ? decoded : null;
}

/**
 * Extracts a safe `invoices/...` key from a `private://invoices/...` reference.
 */
export function extractPrivateInvoiceKey(billUrl?: string | null): string | null {
  if (!billUrl || !billUrl.startsWith("private://")) return null;
  const key = billUrl.slice("private://".length);
  return isSafeStorageKey(key, "invoices/") ? key : null;
}

/**
 * Best-effort cloud object deletion after a listing row is deleted from Postgres.
 * Runs synchronously via `Promise.allSettled` so Vercel finishes cleanup before
 * freezing the function, without failing the DELETE response on transient S3 errors.
 */
export async function deleteListingMediaFromCloud(input: {
  photos: string[];
  billUrl?: string | null;
}): Promise<{ deleted: number; failed: number }> {
  if (!isCloudStorageConfigured()) {
    return { deleted: 0, failed: 0 };
  }

  const tasks: Array<Promise<unknown>> = [];
  const client = getS3Client();

  const photoBucket = getBucketForPurpose("photo");
  const photoKeys = new Set<string>();
  for (const url of input.photos) {
    const key = extractOwnedPhotoKey(url);
    if (key) photoKeys.add(key);
  }
  for (const key of photoKeys) {
    tasks.push(client.send(new DeleteObjectCommand({ Bucket: photoBucket, Key: key })));
  }

  const invoiceKey = extractPrivateInvoiceKey(input.billUrl);
  if (invoiceKey) {
    tasks.push(
      client.send(
        new DeleteObjectCommand({
          Bucket: getBucketForPurpose("bill"),
          Key: invoiceKey,
        })
      )
    );
  }

  if (tasks.length === 0) {
    return { deleted: 0, failed: 0 };
  }

  const results = await Promise.allSettled(tasks);
  let deleted = 0;
  let failed = 0;
  for (const r of results) {
    if (r.status === "fulfilled") {
      deleted += 1;
    } else {
      failed += 1;
      console.error(
        "S3 cleanup delete failed:",
        r.reason instanceof Error ? r.reason.name : "unknown"
      );
    }
  }
  return { deleted, failed };
}
