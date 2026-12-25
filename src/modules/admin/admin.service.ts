
import { Prisma } from '../../generated/prisma/client';

import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/HttpError';
import { prisma } from '../../lib/prisma';

import type {
  AdminOrderQuery,
  AdminProductQuery,
  AdminUserQuery,
  UpdateAdminUserRoleInput,
} from './admin.types';

// Get dashboard statistics.
export async function getDashboardStats() {
  const [
    totalUsers,
    usersByRole,
    totalProducts,
    productsByStatus,
    totalOrders,
    ordersByStatus,
    revenue,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.groupBy({
      by: ['role'],
      _count: { _all: true },
    }),
    prisma.product.count(),
    prisma.product.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    prisma.order.count(),
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      byRole: usersByRole.map((item) => ({
        role: item.role,
        count: item._count._all,
      })),
    },
    products: {
      total: totalProducts,
      byStatus: productsByStatus.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
    },
    orders: {
      total: totalOrders,
      byStatus: ordersByStatus.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
    },
    revenue: revenue._sum.amount?.toString() ?? '0.00',
  };
}

// Get users with search, role filter and pagination.
export async function getUsers(query: AdminUserQuery) {
  const { page, limit, search, role } = query;

  const where: Prisma.UserWhereInput = {
    ...(role && { role }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            products: true,
            orders: true,
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// Get one user's details.
export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          products: true,
          orders: true,
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

// Update a customer's or seller's role.
export async function updateUserRole(
  id: string,
  input: UpdateAdminUserRoleInput,
  currentAdminId: string,
) {
  if (id === currentAdminId) {
    throw new BadRequestError('You cannot change your own role');
  }

  const existingUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      role: true,
    },
  });

  if (!existingUser) {
    throw new NotFoundError('User not found');
  }

  if (existingUser.role === 'ADMIN') {
    throw new ForbiddenError('Admin roles cannot be changed here');
  }

  return prisma.user.update({
    where: { id },
    data: {
      role: input.role,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      updatedAt: true,
    },
  });
}

// Get products for admin moderation.
export async function getAdminProducts(query: AdminProductQuery) {
  const { page, limit, search, status, categoryId, sellerId } = query;

  const where: Prisma.ProductWhereInput = {
    ...(status && { status }),
    ...(categoryId && { categoryId }),
    ...(sellerId && { sellerId }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// Change a product's visibility status.
export async function updateProductStatus(
  id: string,
  status: 'ACTIVE' | 'INACTIVE',
) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return prisma.product.update({
    where: { id },
    data: { status },
  });
}

// Get all orders with customer and payment information.
export async function getAdminOrders(query: AdminOrderQuery) {
  const { page, limit, status, customerId } = query;

  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(customerId && { customerId }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        payment: true,
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// Get a single order with complete information.
export async function getAdminOrderById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      payment: true,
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
    },
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  return order;
}
