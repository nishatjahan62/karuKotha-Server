
import { z } from 'zod';

export const adminIdSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  role: z.enum(['CUSTOMER', 'SELLER', 'ADMIN']).optional(),
});

// Only CUSTOMER and SELLER roles can be assigned from user management.
export const updateAdminUserRoleSchema = z.object({
  role: z.enum(['CUSTOMER', 'SELLER']),
});

export const adminProductQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  categoryId: z.string().optional(),
  sellerId: z.string().optional(),
});

export const updateProductStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export const adminOrderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
    .optional(),
  customerId: z.string().optional(),
});
