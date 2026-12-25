
import {
  PaymentStatus,
  Prisma,
  UserRole,
} from '../../generated/prisma/client';

import { prisma } from '../../lib/prisma';

// Step 1: Define the authenticated user type
type DashboardUser = {
  id: string;
  role: UserRole;
};

// Step 2: Define seller order filter
function getSellerOrderWhere(sellerId: string): Prisma.OrderWhereInput {
  return {
    items: {
      some: {
        product: {
          sellerId,
        },
      },
    },
  };
}

// Step 3: Get seller dashboard statistics
async function getSellerDashboard(user: DashboardUser) {
  if (user.role !== UserRole.SELLER) {
    throw new Error('Only sellers can access this dashboard');
  }

  const productWhere: Prisma.ProductWhereInput = {
    sellerId: user.id,
  };

  const sellerOrderWhere = getSellerOrderWhere(user.id);

  // Step 4: Fetch product and order statistics
  const [
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    totalOrders,
    ordersByStatus,
    paidOrders,
    recentOrders,
  ] = await Promise.all([
    prisma.product.count({
      where: productWhere,
    }),

    prisma.product.count({
      where: {
        ...productWhere,
        status: 'ACTIVE',
      },
    }),

    prisma.product.count({
      where: {
        ...productWhere,
        status: 'INACTIVE',
      },
    }),

    prisma.product.count({
      where: {
        ...productWhere,
        stock: {
          lte: 5,
        },
      },
    }),

    prisma.order.count({
      where: sellerOrderWhere,
    }),

    prisma.order.groupBy({
      by: ['status'],
      where: sellerOrderWhere,
      _count: {
        _all: true,
      },
    }),

    prisma.order.findMany({
      where: {
        ...sellerOrderWhere,
        payment: {
          is: {
            status: PaymentStatus.COMPLETED,
          },
        },
      },
      select: {
        items: {
          where: {
            product: {
              sellerId: user.id,
            },
          },
          select: {
            quantity: true,
            unitPrice: true,
          },
        },
      },
    }),

    prisma.order.findMany({
      where: sellerOrderWhere,
      orderBy: {
        createdAt: 'desc',
      },
      take: 5,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        customer: {
          select: {
            name: true,
            email: true,
          },
        },
        items: {
          where: {
            product: {
              sellerId: user.id,
            },
          },
          select: {
            quantity: true,
            unitPrice: true,
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
        payment: {
          select: {
            status: true,
            paidAt: true,
          },
        },
      },
    }),
  ]);

  // Step 5: Calculate only this seller's completed sales
  const sales = paidOrders.reduce((total, order) => {
    const orderSales = order.items.reduce(
      (subtotal, item) =>
        subtotal.plus(item.unitPrice.mul(item.quantity)),
      new Prisma.Decimal(0),
    );

    return total.plus(orderSales);
  }, new Prisma.Decimal(0));

  // Step 6: Return seller dashboard data
  return {
    products: {
      total: totalProducts,
      active: activeProducts,
      inactive: inactiveProducts,
      lowStock: lowStockProducts,
    },

    orders: {
      total: totalOrders,
      byStatus: ordersByStatus.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
    },

    sales: sales.toFixed(2),

    recentOrders,
  };
}

// Step 7: Get customer dashboard statistics
async function getCustomerDashboard(user: DashboardUser) {
  if (user.role !== UserRole.CUSTOMER) {
    throw new Error('Only customers can access this dashboard');
  }

  const customerOrderWhere: Prisma.OrderWhereInput = {
    customerId: user.id,
  };

  // Step 8: Fetch customer order and payment statistics
  const [
    totalOrders,
    ordersByStatus,
    completedPayments,
    recentOrders,
  ] = await Promise.all([
    prisma.order.count({
      where: customerOrderWhere,
    }),

    prisma.order.groupBy({
      by: ['status'],
      where: customerOrderWhere,
      _count: {
        _all: true,
      },
    }),

    prisma.payment.aggregate({
      where: {
        status: PaymentStatus.COMPLETED,
        order: {
          is: {
            customerId: user.id,
          },
        },
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.order.findMany({
      where: customerOrderWhere,
      orderBy: {
        createdAt: 'desc',
      },
      take: 5,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        createdAt: true,
        items: {
          select: {
            quantity: true,
            unitPrice: true,
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
          },
        },
        payment: {
          select: {
            status: true,
            paidAt: true,
          },
        },
      },
    }),
  ]);

  // Step 9: Return customer dashboard data
  return {
    orders: {
      total: totalOrders,
      byStatus: ordersByStatus.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
    },

    spending: completedPayments._sum.amount?.toFixed(2) ?? '0.00',

    recentOrders,
  };
}

// Step 10: Export dashboard services
export const dashboardService = {
  getSellerDashboard,
  getCustomerDashboard,
};
