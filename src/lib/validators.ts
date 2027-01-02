import { z } from "zod";
import { CONDITION_GRADES } from "./constants";

const cityField = z
  .string()
  .trim()
  .min(2, "Please enter or select your city")
  .max(60, "City name is too long");

const safeMediaUrl = z
  .string()
  .trim()
  .refine((v) => {
    if (v.startsWith("/seed/")) return true;
    if (process.env.NODE_ENV !== "production" && v.startsWith("/uploads/")) return true;
    if (process.env.NODE_ENV !== "production" && v.startsWith("http://localhost")) return true;
    if (!v.startsWith("https://")) return false;
    const base = (process.env.S3_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
    if (base && v.startsWith(`${base}/`)) return true;
    const bucket = (process.env.S3_BUCKET || "").trim();
    if (bucket && !base) {
      try {
        const u = new URL(v);
        return (
          u.hostname === `${bucket}.s3.${process.env.S3_REGION || "ap-south-1"}.amazonaws.com` ||
          u.hostname.endsWith(".amazonaws.com") ||
          u.hostname.endsWith(".r2.cloudflarestorage.com")
        );
      } catch {
        return false;
      }
    }
    // Fallback when S3_BUCKET isn't configured in dev/preview builds
    return process.env.NODE_ENV !== "production" || (!base && !bucket);
  }, "Invalid image URL");

const safeBillUrl = z
  .string()
  .trim()
  .refine(
    (v) =>
      v.startsWith("private://") ||
      (process.env.NODE_ENV !== "production" && v.startsWith("/uploads/")),
    "Invoice must be uploaded through the private vault"
  );

export const createListingSchema = z.object({
  verticalId: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, "Invalid vertical ID")
    .optional()
    .default("electronics"),
  category: z
    .string()
    .trim()
    .min(2, "Category is required")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Invalid category ID"),
  transactionType: z
    .enum(["SALE", "RENT", "LEASE", "PG"])
    .optional()
    .default("SALE"),
  ownerDeclaration: z
    .enum(["INDIVIDUAL_OWNER", "AUTHORIZED_OWNER"])
    .optional()
    .default("INDIVIDUAL_OWNER"),
  deviceType: z.string().trim().max(80).optional().default(""),
  brand: z.string().trim().max(80).optional().default(""),
  model: z.string().trim().max(120).optional().default(""),
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(120),
  description: z.string().trim().min(15, "Add an honest description (min 15 chars)").max(2000),
  storage: z.string().trim().max(80).optional().default(""),
  ram: z.string().trim().max(60).optional().default(""),
  color: z.string().trim().max(50).optional().default(""),
  catalogDeviceTypeId: z.string().trim().max(80).nullable().optional(),
  catalogBrandId: z.string().trim().max(80).nullable().optional(),
  catalogModelId: z.string().trim().max(80).nullable().optional(),
  catalogVariantId: z.string().trim().max(80).nullable().optional(),
  customEntry: z.boolean().optional().default(false),
  purchaseYear: z.coerce.number().int().min(1950).max(2027),
  categorySpecs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
  priceInr: z.coerce.number().int().min(100, "Price must be at least ₹100").max(1000000000),
  negotiable: z.boolean().default(true),
  conditionGrade: z.enum(CONDITION_GRADES).optional().default("Good"),
  batteryHealth: z.coerce.number().int().min(50).max(100).nullable().optional(),
  billAvailable: z.boolean().default(false),
  billUrl: safeBillUrl.nullable().optional(),
  boxAvailable: z.boolean().default(false),
  warrantyActive: z.boolean().default(false),
  warrantyNote: z.string().trim().max(120).optional().default("Expired"),
  imeiMasked: z.string().trim().max(40).optional().default(""),
  imeiChecked: z.boolean().default(false),
  screenCondition: z.string().trim().max(100).optional().default("N/A"),
  bodyCondition: z.string().trim().max(100).optional().default("N/A"),
  portsOk: z.boolean().default(true),
  previousRepairs: z.boolean().default(false),
  defectsNote: z.string().trim().max(300).optional().default("None disclosed"),
  endUserDeclared: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm the individual owner / non-dealer declaration.",
    }),
  }),
  city: cityField,
  locality: z.string().trim().min(2, "Locality/sector is required").max(80),
  meetupZone: z.string().trim().max(120).optional().default(""),
  photos: z
    .array(safeMediaUrl)
    .min(2, "Please upload at least 2 photos")
    .max(12, "Too many photos uploaded")
    .refine(
      (arr) => new Set(arr).size >= 2,
      "Please upload at least 2 distinct photos"
    ),
});

export const updateListingSchema = z.object({
  status: z.enum(["ACTIVE", "RESERVED", "SOLD"]).optional(),
  bump: z.boolean().optional(),
  // Vertical-specific maxPriceInr is enforced authoritatively server-side in PATCH /api/listings/[id]
  priceInr: z.coerce.number().int().min(100).max(1000000000).optional(),
});

export const otpLoginSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,13}$/, "Enter a valid 10-digit Indian mobile number"),
  otp: z.string().trim().length(6, "Enter the 6-digit OTP"),
  sessionId: z.string().trim().optional(),
  name: z.string().trim().min(2).max(60).optional(),
  city: cityField.optional(),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(60, "Full name is too long"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,24}$/, "Username: 3–24 chars (letters, numbers, . or _)")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,13}$/, "Enter a valid 10-digit Indian mobile number")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required for verification")
    .email("Enter a valid email address")
    .max(120, "Email address is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long")
    .regex(
      /^(?=.*[A-Za-z])(?=.*\d).+$/,
      "Password must include at least one letter and one number"
    ),
  city: cityField,
  endUserOnly: z.literal(true, {
    errorMap: () => ({
      message: "Confirm you are registering as an individual end-user, not a dealer.",
    }),
  }),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "You must be 18 or older to create a Nivaar Marketplace account.",
    }),
  }),
  termsAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the Terms of Service to create your account.",
    }),
  }),
  privacyAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please accept the Privacy Policy to create your account.",
    }),
  }),
});

export const passwordLoginSchema = z.object({
  identifier: z.string().trim().min(2, "Enter your email, username, or phone"),
  password: z.string().min(1, "Enter your password"),
});

export const sendEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address")
    .max(120),
});

export const verifyEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address")
    .max(120),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit numeric verification code"),
});

export const passwordResetSendSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address")
    .max(120),
});

export const passwordResetConfirmSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address")
    .max(120),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit reset code"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, "Password must include at least one letter and one number"),
});

export const aadhaarVerifySchema = z.object({
  aadhaarNumber: z
    .string()
    .trim()
    .transform((s) => s.replace(/\s|-/g, ""))
    .refine((s) => /^\d{12}$/.test(s), "Enter a valid 12-digit Aadhaar number (demo only — only last 4 digits are stored)"),
  otp: z.string().trim().length(6, "Enter the 6-digit UIDAI OTP"),
  refId: z.string().trim().optional(),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Consent is required for masked Aadhaar verification" }),
  }),
});

export const reportListingSchema = z.object({
  reason: z.enum(["DEALER", "SPAM", "SCAM", "WRONG_PRICE", "MISSING_SPECS"]),
  details: z.string().trim().max(400).optional().default(""),
});

export const moderateListingSchema = z.object({
  approvalStatus: z.enum(["APPROVED", "REJECTED", "PENDING_REVIEW"]),
  moderationNote: z.string().trim().max(300).optional().default(""),
});

export const demoLoginSchema = z.object({
  username: z.string().trim().min(1),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(1000),
  kind: z.enum(["TEXT", "OFFER"]).default("TEXT"),
  // Vertical-specific maxPriceInr is enforced authoritatively server-side in POST /api/chats/[threadId]/messages
  offerAmountInr: z.coerce.number().int().min(100).max(1000000000).optional(),
});

export const updateOfferSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED"]),
});
