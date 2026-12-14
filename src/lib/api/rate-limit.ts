import { RateLimiterMemory } from "rate-limiter-flexible";
import { reportError } from "@/lib/log";

export const GUEST_RATE_LIMIT_POINTS = 5;
export const GUEST_RATE_LIMIT_DURATION_SECONDS = 60;

const guestLimiter = new RateLimiterMemory({
  points: GUEST_RATE_LIMIT_POINTS,
  duration: GUEST_RATE_LIMIT_DURATION_SECONDS,
});

// nginx overwrites X-Real-IP with the peer address; X-Forwarded-For is
// appended to whatever the client sent, so it cannot key a limit.
export function getGuestRateLimitKey(request: Request): string {
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export type GuestRateLimitResult = {
  allowed: boolean;
  remainingPoints: number;
  msBeforeNext: number;
};

export async function consumeGuestRateLimit(
  key: string,
): Promise<GuestRateLimitResult> {
  try {
    const result = await guestLimiter.consume(key);
    return {
      allowed: true,
      remainingPoints: result.remainingPoints,
      msBeforeNext: result.msBeforeNext,
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "msBeforeNext" in error &&
      typeof (error as { msBeforeNext: unknown }).msBeforeNext === "number"
    ) {
      const blocked = error as { msBeforeNext: number };
      return {
        allowed: false,
        remainingPoints: 0,
        msBeforeNext: blocked.msBeforeNext,
      };
    }

    reportError(error, "consumeGuestRateLimit");
    return {
      allowed: false,
      remainingPoints: 0,
      msBeforeNext: GUEST_RATE_LIMIT_DURATION_SECONDS * 1000,
    };
  }
}
