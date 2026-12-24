
import type { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';

import { env } from '../../config/env';
import { stripe } from '../../lib/stripe';
import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';
import { sendSuccess } from '../../utils/response';

import {
  createCheckoutSession,
  getPaymentByOrderId,
  handleStripeWebhook,
} from './payment.service';

export const createCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);

    const result = await createCheckoutSession(
      user.id,
      user.role,
      req.body,
    );

    return sendSuccess(
      res,
      result,
      'Checkout session created successfully',
      201,
    );
  } catch (error) {
    next(error);
  }
};

export const getPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    const orderId = req.params.orderId;

    if (typeof orderId !== 'string') {
      throw new Error('Invalid order ID');
    }

    const payment = await getPaymentByOrderId(
      user.id,
      user.role,
      orderId,
    );

    return sendSuccess(
      res,
      { payment },
      'Payment retrieved successfully',
    );
  } catch (error) {
    next(error);
  }
};

export const stripeWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const signature = req.headers['stripe-signature'];

  if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) {
    return res.status(400).send('Invalid webhook request');
  }

  let event: Stripe.Event;

  // Verify that the event really came from Stripe.
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return res.status(400).send('Invalid Stripe webhook signature');
  }

  try {
    await handleStripeWebhook(event);

    return res.status(200).json({ received: true });
  } catch (error) {
    // A non-2xx response lets Stripe retry failed webhook delivery.
    next(error);
  }
};
