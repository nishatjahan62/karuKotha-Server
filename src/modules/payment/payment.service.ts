
import {
  OrderStatus,
  PaymentStatus,
  UserRole,
} from '../../generated/prisma/client';

import { prisma } from '../../lib/prisma';
import { stripe } from '../../lib/stripe';
import { env } from '../../config/env';

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/HttpError';

import type { CheckoutInput } from './payment.types';
import type Stripe from 'stripe';

const paymentInclude = {
  order: {
    select: {
      id: true,
      status: true,
      totalAmount: true,
      customerId: true,
    },
  },
};

// Convert amount into the smallest currency unit.
const toMinorUnit = (amount: string | number) => {
  return Math.round(Number(amount) * 100);
};

export const createCheckoutSession = async (
  customerId: string,
  customerRole: UserRole,
  input: CheckoutInput,
) => {
  if (customerRole !== UserRole.CUSTOMER) {
    throw new ForbiddenError('Only customers can checkout');
  }

  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      payment: true,
    },
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  if (order.customerId !== customerId) {
    throw new ForbiddenError('You cannot pay for this order');
  }

  if (order.status !== OrderStatus.PENDING) {
    throw new ConflictError('This order is not available for payment');
  }

  if (order.payment?.status === PaymentStatus.COMPLETED) {
    throw new ConflictError('Payment is already completed');
  }

  // Reuse an active Checkout Session.
  if (order.payment?.stripeSessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(
      order.payment.stripeSessionId,
    );

    if (existingSession.status === 'open' && existingSession.url) {
      return {
        checkoutUrl: existingSession.url,
        sessionId: existingSession.id,
      };
    }

    if (existingSession.status === 'complete') {
      throw new ConflictError(
        'Payment is being processed. Please check payment status',
      );
    }
  }

  if (order.items.length === 0) {
    throw new ConflictError('Order has no items');
  }

  const lineItems = order.items.map((item) => ({
    price_data: {
      currency: env.STRIPE_CURRENCY,
      product_data: {
        name: item.product.name,
      },
      unit_amount: toMinorUnit(item.unitPrice.toString()),
    },
    quantity: item.quantity,
  }));

  const calculatedTotal = order.items.reduce(
    (total, item) =>
      total + toMinorUnit(item.unitPrice.toString()) * item.quantity,
    0,
  );

  if (
    calculatedTotal !==
    toMinorUnit(order.totalAmount.toString())
  ) {
    throw new ConflictError('Order amount does not match its items');
  }

  // Build redirect URLs from the frontend base URL.
  const frontendUrl = env.FRONTEND_URL.replace(/\/$/, '');

 const successUrl =
  `${frontendUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&orderId=${encodeURIComponent(order.id)}`;

  const cancelUrl =
    `${frontendUrl}/payment/cancel?orderId=${encodeURIComponent(order.id)}`;

  // Create Stripe Checkout Session.
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      orderId: order.id,
      customerId,
    },
  });

  if (!session.url) {
    throw new ConflictError('Could not create Checkout URL');
  }

  // Save the session ID for webhook verification.
  await prisma.payment.upsert({
    where: { orderId: order.id },
    create: {
      orderId: order.id,
      amount: order.totalAmount,
      status: PaymentStatus.PENDING,
      stripeSessionId: session.id,
    },
    update: {
      amount: order.totalAmount,
      status: PaymentStatus.PENDING,
      paidAt: null,
      stripeSessionId: session.id,
      stripePaymentIntentId: null,
    },
  });

  return {
    checkoutUrl: session.url,
    sessionId: session.id,
  };
};

export const completeStripePayment = async (
  session: Stripe.Checkout.Session,
) => {
  const orderId = session.metadata?.orderId;
  const customerId = session.metadata?.customerId;

  if (!orderId || !customerId) {
    throw new ConflictError('Payment metadata is missing');
  }

  if (session.payment_status !== 'paid') {
    throw new ConflictError('Stripe payment is not completed');
  }

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { orderId },
    });

    if (!payment || payment.stripeSessionId !== session.id) {
      throw new NotFoundError('Matching payment session not found');
    }

    // Prevent duplicate webhook processing.
    if (payment.status === PaymentStatus.COMPLETED) {
      return { alreadyProcessed: true };
    }

    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order || order.customerId !== customerId) {
      throw new NotFoundError('Matching order not found');
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new ConflictError('Order is not pending');
    }

    const expectedAmount = toMinorUnit(
      order.totalAmount.toString(),
    );

    if (
      session.amount_total !== expectedAmount ||
      session.currency !== env.STRIPE_CURRENCY
    ) {
      throw new ConflictError('Payment amount or currency mismatch');
    }

    // Claim the pending order before stock deduction.
    const orderUpdate = await tx.order.updateMany({
      where: {
        id: orderId,
        customerId,
        status: OrderStatus.PENDING,
      },
      data: {
        status: OrderStatus.PAID,
      },
    });

    if (orderUpdate.count !== 1) {
      throw new ConflictError('Order has already been processed');
    }

    // Deduct stock atomically inside the transaction.
    for (const item of order.items) {
      const stockUpdate = await tx.product.updateMany({
        where: {
          id: item.productId,
          stock: {
            gte: item.quantity,
          },
        },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      if (stockUpdate.count !== 1) {
        throw new ConflictError(
          'Insufficient stock. Order confirmation failed',
        );
      }
    }

    await tx.payment.update({
      where: { orderId },
      data: {
        status: PaymentStatus.COMPLETED,
        paidAt: new Date(),
        stripePaymentIntentId:
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id,
      },
    });

    return { alreadyProcessed: false };
  });
};

export const expireStripePayment = async (
  session: Stripe.Checkout.Session,
) => {
  const orderId = session.metadata?.orderId;

  if (!orderId) {
    return;
  }

  // Expire only the matching pending session.
  await prisma.payment.updateMany({
    where: {
      orderId,
      stripeSessionId: session.id,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.FAILED,
    },
  });
};

export const handleStripeWebhook = async (
  event: Stripe.Event,
) => {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object as Stripe.Checkout.Session;

      // Wait for asynchronous payments to become paid.
      if (session.payment_status === 'paid') {
        await completeStripePayment(session);
      }

      break;
    }

    case 'checkout.session.expired': {
      const session = event.data.object as Stripe.Checkout.Session;

      await expireStripePayment(session);
      break;
    }

    default:
      break;
  }
};

export const getPaymentByOrderId = async (
  customerId: string,
  customerRole: UserRole,
  orderId: string,
) => {
  if (customerRole !== UserRole.CUSTOMER) {
    throw new ForbiddenError('Only customers can view payments');
  }

  const payment = await prisma.payment.findUnique({
    where: { orderId },
    include: paymentInclude,
  });

  if (!payment) {
    throw new NotFoundError('Payment not found');
  }

  if (payment.order.customerId !== customerId) {
    throw new ForbiddenError('You cannot view this payment');
  }

  return payment;
};
