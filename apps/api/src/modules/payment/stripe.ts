import Stripe from "stripe";
import env from "../../config/env";
import { HTTP_STATUS } from "../../constants/httpStatus";
import { AppError } from "../../utils/AppError";

let stripeClient: Stripe | null = null;

/** Returns a Stripe client, or null when no secret key is configured. */
export const getStripe = (): Stripe | null => {
  if (!env.STRIPE_SECRET_KEY) {
    return null;
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
};

/** Returns a Stripe client or throws a clear 503 (never crashes the API). */
export const requireStripe = (): Stripe => {
  const stripe = getStripe();
  if (!stripe) {
    throw new AppError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "Online payment is not configured on the server. Please set STRIPE_SECRET_KEY."
    );
  }
  return stripe;
};
