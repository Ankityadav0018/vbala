interface ErrorContext {
  route?: string;
  userId?: string;
  extra?: Record<string, unknown>;
}

/**
 * Structured error logger for Vbala server routes and error boundaries.
 * Optionally forwards critical errors to ERROR_WEBHOOK_URL if configured.
 */
export async function reportError(
  error: unknown,
  context: ErrorContext = {}
): Promise<void> {
  const errObj =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { message: String(error) };

  const payload = {
    service: "vbala-web",
    timestamp: new Date().toISOString(),
    ...context,
    error: errObj,
  };

  console.error("[Vbala Error]", JSON.stringify(payload));

  const webhookUrl = process.env.ERROR_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // Never throw from error reporting
    }
  }
}
