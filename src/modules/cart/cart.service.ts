import { prisma } from '../../lib/prisma';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../errors/HttpError';
import type {
  AddCartItemInput,
  UpdateCartItemInput,
} from './cart.types';

// Fetch a cart with its product details.
async function getCartWithItems(userId: string) {
  return prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              stock: true,
              imageUrl: true,
              status: true,
              sellerId: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

// Create a cart if the customer does not have one.
async function getOrCreateCart(userId: string) {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

// Get the authenticated customer's cart.
export async function getCart(userId: string) {
  await getOrCreateCart(userId);

  const cart = await getCartWithItems(userId);

  if (!cart) {
    throw new NotFoundError('Cart not found');
  }

  return cart;
}

// Add a product to the customer's cart.
export async function addCartItem(
  userId: string,
  data: AddCartItemInput,
) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: {
        id: data.productId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        stock: true,
      },
    });

    if (!product) {
      throw new NotFoundError('Product not found or unavailable');
    }

    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    const existingItem = await tx.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: product.id,
        },
      },
    });

    const newQuantity =
      (existingItem?.quantity ?? 0) + data.quantity;

    if (newQuantity > product.stock) {
      throw new ConflictError(
        `Only ${product.stock} items are currently available`,
      );
    }

    if (existingItem) {
      await tx.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
        },
      });
    } else {
      await tx.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          quantity: data.quantity,
        },
      });
    }

    return tx.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                stock: true,
                imageUrl: true,
                status: true,
                sellerId: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  });
}

// Update the quantity of an existing cart item.
export async function updateCartItem(
  userId: string,
  itemId: string,
  data: UpdateCartItemInput,
) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.cartItem.findFirst({
      where: {
        id: itemId,
        cart: { userId },
      },
      include: {
        product: {
          select: {
            stock: true,
            status: true,
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundError('Cart item not found');
    }

    if (item.product.status !== 'ACTIVE') {
      throw new BadRequestError('This product is unavailable');
    }

    if (data.quantity > item.product.stock) {
      throw new ConflictError(
        `Only ${item.product.stock} items are currently available`,
      );
    }

    await tx.cartItem.update({
      where: { id: item.id },
      data: { quantity: data.quantity },
    });

    return tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                stock: true,
                imageUrl: true,
                status: true,
                sellerId: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  });
}

// Remove an item from the customer's cart.
export async function removeCartItem(
  userId: string,
  itemId: string,
) {
  const item = await prisma.cartItem.findFirst({
    where: {
      id: itemId,
      cart: { userId },
    },
    select: { id: true },
  });

  if (!item) {
    throw new NotFoundError('Cart item not found');
  }

  await prisma.cartItem.delete({
    where: { id: item.id },
  });

  return { id: item.id };
}

// Remove all items from the customer's cart.
export async function clearCart(userId: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!cart) {
    return { cleared: true };
  }

  await prisma.cartItem.deleteMany({
    where: { cartId: cart.id },
  });

  return { cleared: true };
}