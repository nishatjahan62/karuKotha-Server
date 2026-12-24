import { OrderStatus, Prisma, UserRole } from '../../generated/prisma/client';
import { prisma } from '../../lib/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/HttpError';
import type {
  CreateOrderInput,
  OrderQuery,
  UpdateOrderStatusInput,
} from './order.types';

type AuthenticatedUser = {
  id: string;
  role: UserRole;
};

const orderInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          sellerId: true,
        },
      },
    },
  },
  payment: true,
} satisfies Prisma.OrderInclude;

// Create a pending order using current product prices.
export async function createOrder(
  user: AuthenticatedUser,
  input: CreateOrderInput,
) {
  if (user.role !== UserRole.CUSTOMER) {
    throw new ForbiddenError('Only customers can place orders');
  }

  const productIds = input.items.map((item) => item.productId);

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      status: 'ACTIVE',
    },
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      sellerId: true,
    },
  });

  if (products.length !== input.items.length) {
    throw new NotFoundError('One or more products are unavailable');
  }

  // Keep one seller per order for a simple delivery workflow.
  const sellerIds = new Set(products.map((product) => product.sellerId));

  if (sellerIds.size !== 1) {
    throw new BadRequestError(
      'Please place separate orders for products from different sellers',
    );
  }

  const productMap = new Map(products.map((product) => [product.id, product]));

  let totalAmount = new Prisma.Decimal(0);

  const orderItems = input.items.map((item) => {
    const product = productMap.get(item.productId);

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    if (product.stock < item.quantity) {
      throw new ConflictError(
        `Insufficient stock for product: ${product.name}`,
      );
    }

    totalAmount = totalAmount.plus(
      product.price.mul(item.quantity),
    );

    return {
      productId: product.id,
      quantity: item.quantity,
      unitPrice: product.price,
    };
  });

  // Stock is checked here but reserved only after successful payment.
  return prisma.order.create({
    data: {
      customerId: user.id,
      status: OrderStatus.PENDING,
      totalAmount,
      items: {
        create: orderItems,
      },
    },
    include: orderInclude,
  });
}

// Get orders placed by the logged-in customer.
export async function getMyOrders(
  user: AuthenticatedUser,
  query: OrderQuery,
) {
  if (user.role !== UserRole.CUSTOMER) {
    throw new ForbiddenError('Only customers can view customer orders');
  }

  const skip = (query.page - 1) * query.limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { customerId: user.id },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.order.count({
      where: { customerId: user.id },
    }),
  ]);

  return {
    orders,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// Get orders containing products owned by the logged-in seller.
export async function getSellerOrders(
  user: AuthenticatedUser,
  query: OrderQuery,
) {
  if (user.role !== UserRole.SELLER) {
    throw new ForbiddenError('Only sellers can view seller orders');
  }

  const where: Prisma.OrderWhereInput = {
    items: {
      some: {
        product: {
          sellerId: user.id,
        },
      },
    },
  };

  const skip = (query.page - 1) * query.limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// Allow only the customer or the seller of this order to view it.
export async function getOrderById(
  user: AuthenticatedUser,
  orderId: string,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  const isCustomer = order.customerId === user.id;

  const isSeller =
    order.items.length > 0 &&
    order.items.every((item) => item.product.sellerId === user.id);

  if (!isCustomer && !isSeller) {
    throw new ForbiddenError('You cannot access this order');
  }

  return order;
}

// Customers can cancel only pending orders.
export async function cancelOrder(
  user: AuthenticatedUser,
  orderId: string,
) {
  if (user.role !== UserRole.CUSTOMER) {
    throw new ForbiddenError('Only customers can cancel orders');
  }

  const result = await prisma.order.updateMany({
    where: {
      id: orderId,
      customerId: user.id,
      status: OrderStatus.PENDING,
    },
    data: {
      status: OrderStatus.CANCELLED,
    },
  });

  if (result.count === 0) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, customerId: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.customerId !== user.id) {
      throw new ForbiddenError('You cannot cancel this order');
    }

    throw new ConflictError('Only pending orders can be cancelled');
  }

  return prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
}

// Sellers can move paid orders through the delivery stages.
export async function updateOrderStatus(
  user: AuthenticatedUser,
  orderId: string,
  input: UpdateOrderStatusInput,
) {
  if (user.role !== UserRole.SELLER) {
    throw new ForbiddenError('Only sellers can update order status');
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            select: { sellerId: true },
          },
        },
      },
    },
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  const belongsToSeller =
    order.items.length > 0 &&
    order.items.every((item) => item.product.sellerId === user.id);

  if (!belongsToSeller) {
    throw new ForbiddenError('You cannot update this order');
  }

  const allowedTransition =
    (order.status === OrderStatus.PAID &&
      input.status === OrderStatus.SHIPPED) ||
    (order.status === OrderStatus.SHIPPED &&
      input.status === OrderStatus.DELIVERED);

  if (!allowedTransition) {
    throw new ConflictError(
      'Invalid order status transition',
    );
  }

  // Conditional update prevents overwriting a status changed concurrently.
  const result = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: order.status,
    },
    data: {
      status: input.status,
    },
  });

  if (result.count === 0) {
    throw new ConflictError(
      'Order status has changed. Please refresh and try again',
    );
  }

  return prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
}