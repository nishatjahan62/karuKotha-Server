
import type {
  OrderStatus,
  ProductStatus,
  UserRole,
} from '../../generated/prisma/client';

export type AdminUserQuery = {
  page: number;
  limit: number;
  search?: string;
  role?: UserRole;
};

export type AdminProductQuery = {
  page: number;
  limit: number;
  search?: string;
  status?: ProductStatus;
  categoryId?: string;
  sellerId?: string;
};

export type AdminOrderQuery = {
  page: number;
  limit: number;
  status?: OrderStatus;
  customerId?: string;
};

export type UpdateAdminUserRoleInput = {
  role: 'CUSTOMER' | 'SELLER';
};
