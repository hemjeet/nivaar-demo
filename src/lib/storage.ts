import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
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
