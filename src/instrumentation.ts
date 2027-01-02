import type { Instrumentation } from "next";

/**
 * Minimal Next.js server request error hook with strict PII/secret redaction.
 * Logs only route metadata and error class/digest — never headers, cookies,
 * query strings, request bodies, or full stack traces.
 */
export const onRequestError: Instrumentation.onRequestError = (
  err,
  request,
  context
) => {
  const errObj = err as { name?: string; digest?: string };
  const payload = {
    event: "next_request_error",
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    errorType: errObj?.name || "Error",
    digest: errObj?.digest || null,
  };
  console.error(JSON.stringify(payload));
};
