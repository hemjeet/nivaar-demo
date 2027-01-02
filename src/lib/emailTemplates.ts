/**
 * Shared transactional email design system for Nivaar Marketplace.
 * Built with table-based layout, inline styles, and MSO conditional wrappers
 * for reliable rendering across Gmail, Outlook (desktop & web), and Apple Mail.
 */

export const EMAIL_THEME = {
  primary: "#124B43",
  accent: "#B9EA66",
  background: "#F7F8F4",
  surface: "#FFFFFF",
  surfaceMuted: "#F2F5F2",
  otpBg: "#EEF3EF",
  otpBorder: "#CFD9D2",
  border: "#E3E7DF",
  textPrimary: "#172522",
  textSecondary: "#4B5C57",
  textMuted: "#667570",
  headingFont:
    "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  bodyFont:
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  monoFont:
    "'Manrope', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getEmailAssetBaseUrl(): string {
  const explicit = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (explicit.startsWith("https://") || explicit.startsWith("http://")) {
    return explicit;
  }
  const vercelProd = (process.env.VERCEL_PROJECT_PRODUCTION_URL || "").trim().replace(/\/+$/, "");
  if (vercelProd) {
    return `https://${vercelProd}`;
  }
  const vercelUrl = (process.env.VERCEL_URL || "").trim().replace(/\/+$/, "");
  if (vercelUrl) {
    return `https://${vercelUrl}`;
  }
  return "https://www.nivaarmarketplace.in";
}

export interface EmailLayoutOptions {
  preheader: string;
  title: string;
  /** Short icon glyph inside the soft sage header circle (email-safe text/emoji, no SVG). */
  badgeSymbol?: string;
  /** Main inner HTML content placed inside the centered white card. */
  bodyHtml: string;
  /** Optional subtle footnote rendered below the main card body. */
  disclaimerText?: string;
  year?: number;
}

/**
 * Reusable Nivaar Marketplace email shell for all current & future transactional emails.
 */
export function renderEmailLayout(opts: EmailLayoutOptions): string {
  const t = EMAIL_THEME;
  const year = opts.year ?? new Date().getFullYear();
  const logoUrl = `${getEmailAssetBaseUrl()}/brand/nivaar-logo.png`;
  const preheaderSafe = escapeHtml(opts.preheader);
  const titleSafe = escapeHtml(opts.title);
  const badgeSymbol = opts.badgeSymbol ?? "✉";

  const disclaimerBlock = opts.disclaimerText
    ? `<p style="margin:14px 0 0;font-family:${t.bodyFont};font-size:12px;line-height:1.5;color:${t.textMuted};text-align:center;">${escapeHtml(
        opts.disclaimerText
      )}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${titleSafe} — Nivaar Marketplace</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${t.background}; }
    @media only screen and (max-width: 600px) {
      .email-outer { padding: 20px 12px !important; }
      .email-card-pad { padding: 28px 20px !important; }
      .email-header-pad { padding: 24px 20px 18px !important; }
      .email-title { font-size: 21px !important; }
      .email-otp { font-size: 28px !important; letter-spacing: 6px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${t.background};color:${t.textPrimary};">
  <!-- Hidden inbox preheader text -->
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
    ${preheaderSafe}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:${t.background};width:100%;">
    <tr>
      <td align="center" class="email-outer" style="padding:36px 16px;">
        <!--[if mso]>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="560" align="center">
        <tr><td>
        <![endif]-->

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;width:100%;background-color:${t.surface};border:1px solid ${t.border};border-radius:16px;overflow:hidden;">
          <!-- Brand accent bar (2-cell table for full Outlook & Gmail support) -->
          <tr>
            <td style="padding:0;line-height:0;font-size:0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td width="78%" bgcolor="${t.primary}" style="width:78%;height:5px;line-height:5px;font-size:0;background-color:${t.primary};">&nbsp;</td>
                  <td width="22%" bgcolor="${t.accent}" style="width:22%;height:5px;line-height:5px;font-size:0;background-color:${t.accent};">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Logo header -->
          <tr>
            <td align="center" class="email-header-pad" style="padding:28px 32px 20px;border-bottom:1px solid #EFF2EB;">
              <img
                src="${escapeHtml(logoUrl)}"
                alt="Nivaar Marketplace"
                width="180"
                style="display:block;width:180px;max-width:100%;height:auto;margin:0 auto;font-family:${t.headingFont};font-size:20px;font-weight:800;color:${t.primary};"
              />
            </td>
          </tr>

          <!-- Main body -->
          <tr>
            <td class="email-card-pad" style="padding:32px 36px 34px;font-family:${t.bodyFont};color:${t.textPrimary};">
              <!-- Soft sage icon badge -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 16px;">
                <tr>
                  <td align="center" valign="middle" width="52" height="52" style="width:52px;height:52px;border-radius:26px;background-color:#E9F1EE;border:1px solid #D7E4DF;font-family:${t.bodyFont};font-size:22px;line-height:52px;color:${t.primary};text-align:center;">
                    ${badgeSymbol}
                  </td>
                </tr>
              </table>

              <h1 class="email-title" style="margin:0 0 22px;font-family:${t.headingFont};font-size:23px;font-weight:800;line-height:1.25;letter-spacing:-0.02em;color:${t.textPrimary};text-align:center;">
                ${titleSafe}
              </h1>

              ${opts.bodyHtml}
            </td>
          </tr>
        </table>

        <!-- Footer -->
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;width:100%;">
          <tr>
            <td align="center" style="padding:22px 16px 8px;font-family:${t.bodyFont};text-align:center;">
              <p style="margin:0 0 8px;font-family:${t.headingFont};font-size:15px;font-weight:800;color:${t.primary};letter-spacing:-0.01em;">
                Buy smart. Sell easy.
              </p>
              <p style="margin:0 0 4px;font-size:12px;line-height:1.5;color:${t.textMuted};">
                &copy; ${year} Nivaar Marketplace. All rights reserved.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:${t.textMuted};">
                This is an automated email. Please do not reply directly to this message.
              </p>
              ${disclaimerBlock}
            </td>
          </tr>
        </table>

        <!--[if mso]>
        </td></tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface RenderedEmail {
  subject: string;
  preheader: string;
  text: string;
  html: string;
}

export interface RenderOtpEmailOptions {
  purpose: "verify" | "reset";
  code: string;
  recipientName?: string;
  expiresMinutes: number;
  year?: number;
}

/**
 * Branded 6-digit OTP email for both email verification and password reset.
 * Always displays the actual configured expiry duration.
 */
export function renderOtpEmail(opts: RenderOtpEmailOptions): RenderedEmail {
  const t = EMAIL_THEME;
  const isReset = opts.purpose === "reset";
  const firstName = (opts.recipientName || "").trim().split(/\s+/)[0] || "";
  const greetingText = firstName ? `Hi ${firstName},` : "Hi,";
  const greetingHtml = escapeHtml(greetingText);
  const codeSafe = escapeHtml(opts.code.trim());
  const expiryLabel = `${opts.expiresMinutes} ${opts.expiresMinutes === 1 ? "minute" : "minutes"}`;

  const subject = isReset
    ? `${opts.code} is your Nivaar Marketplace password reset code`
    : `${opts.code} is your Nivaar Marketplace verification code`;

  const preheader = isReset
    ? `Use code ${opts.code} to reset your password. Expires in ${expiryLabel}.`
    : `Your verification code is ${opts.code}. Expires in ${expiryLabel}.`;

  const title = isReset ? "Reset your password" : "Verify your email address";
  const intro = isReset
    ? "We received a request to reset your Nivaar Marketplace password. Enter the code below to choose a new password."
    : "Welcome to Nivaar Marketplace! Use the verification code below to confirm your email address.";
  const codeHeading = isReset ? "YOUR PASSWORD RESET CODE" : "YOUR VERIFICATION CODE";
  const securityBody = isReset
    ? "Never share this reset code with anyone. If you didn't request a password reset, you can safely ignore this email — your password will remain unchanged."
    : "Never share your verification code with anyone. If you didn't request this code, you can safely ignore this email.";
  const disclaimerText = isReset
    ? undefined
    : "Email verification confirms inbox ownership only and does not represent government ID verification.";

  const bodyHtml = `
    <p style="margin:0 0 12px;font-family:${t.bodyFont};font-size:15px;line-height:1.6;color:${t.textPrimary};">
      ${greetingHtml}
    </p>
    <p style="margin:0 0 24px;font-family:${t.bodyFont};font-size:15px;line-height:1.6;color:${t.textSecondary};">
      ${escapeHtml(intro)}
    </p>

    <!-- Prominent 6-digit OTP container -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px;background-color:${t.otpBg};border:1px solid ${t.otpBorder};border-radius:14px;">
      <tr>
        <td align="center" style="padding:22px 16px 24px;">
          <div style="font-family:${t.bodyFont};font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${t.textSecondary};margin:0 0 10px;">
            ${escapeHtml(codeHeading)}
          </div>
          <div class="email-otp" style="font-family:${t.monoFont};font-size:34px;font-weight:800;line-height:1.2;letter-spacing:10px;color:${t.primary};padding-left:10px;font-variant-numeric:tabular-nums;">
            ${codeSafe}
          </div>
        </td>
      </tr>
    </table>

    <!-- Expiry notice -->
    <p style="margin:0 0 22px;font-family:${t.bodyFont};font-size:13px;line-height:1.5;color:${t.textSecondary};text-align:center;">
      <span style="display:inline-block;width:18px;height:18px;line-height:18px;border-radius:9px;border:1px solid ${t.otpBorder};background-color:${t.surface};color:${t.primary};font-size:11px;font-weight:700;vertical-align:middle;margin-right:6px;">&#9201;</span>
      This code expires in <strong style="color:${t.textPrimary};font-weight:600;">${escapeHtml(expiryLabel)}</strong>.
    </p>

    <!-- Security callout box -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px;background-color:${t.surfaceMuted};border:1px solid ${t.border};border-left:4px solid ${t.accent};border-radius:10px;">
      <tr>
        <td valign="top" width="32" style="padding:14px 0 14px 14px;width:32px;">
          <div style="width:20px;height:20px;line-height:20px;border-radius:10px;background-color:${t.primary};color:#FFFFFF;font-family:${t.bodyFont};font-size:11px;font-weight:700;text-align:center;">&#10003;</div>
        </td>
        <td valign="top" style="padding:14px 16px 14px 10px;font-family:${t.bodyFont};">
          <div style="font-size:13px;font-weight:700;line-height:1.4;color:${t.primary};margin:0 0 3px;">
            Keep your account secure
          </div>
          <div style="font-size:13px;line-height:1.5;color:${t.textSecondary};margin:0;">
            ${escapeHtml(securityBody)}
          </div>
        </td>
      </tr>
    </table>

    <!-- Sign-off -->
    <p style="margin:0 0 4px;font-family:${t.bodyFont};font-size:14px;line-height:1.6;color:${t.textSecondary};">
      Regards,
    </p>
    <p style="margin:0;font-family:${t.headingFont};font-size:15px;font-weight:800;line-height:1.4;color:${t.primary};">
      Team Nivaar Marketplace
    </p>
  `;

  const text = [
    greetingText,
    "",
    intro,
    "",
    `${codeHeading}: ${opts.code}`,
    "",
    `This code expires in ${expiryLabel}.`,
    "",
    `Keep your account secure: ${securityBody}`,
    "",
    "Regards,",
    "Team Nivaar Marketplace",
    "Buy smart. Sell easy.",
    ...(disclaimerText ? ["", disclaimerText] : []),
  ].join("\n");

  const html = renderEmailLayout({
    preheader,
    title,
    badgeSymbol: isReset ? "&#128274;" : "&#9993;",
    bodyHtml,
    disclaimerText,
    year: opts.year,
  });

  return { subject, preheader, text, html };
}
