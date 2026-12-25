
import { randomUUID } from 'node:crypto';
import { Prisma, type UserRole } from '../../generated/prisma/client';
import { cloudinary } from '../../config/cloudinary';
import { prisma } from '../../lib/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/HttpError';
import type {
  CreateProductInput,
  ProductQuery,
  UpdateProductInput,
} from './product.types';

type UploadedImage = {
  imageUrl: string;
  imagePublicId: string;
};

// Upload product image to Cloudinary.
async function uploadProductImage(
  file: Express.Multer.File,
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: 'karukotha/products',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            return reject(new Error('Product image upload failed'));
          }

          resolve({
            imageUrl: result.secure_url,
            imagePublicId: result.public_id,
          });
        },
      )
      .end(file.buffer);
  });
}

// Delete product image from Cloudinary.
async function deleteCloudinaryImage(publicId: string) {
  const result = await cloudinary.uploader.destroy(publicId);

  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error('Cloudinary image deletion failed');
  }
}

// Generate a unique product slug.
async function generateProductSlug(name: string): Promise<string> {
  const baseSlug = name
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  const existingProduct = await prisma.product.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });

  if (!existingProduct) {
    return baseSlug;
  }

  return `${baseSlug}-${randomUUID().slice(0, 8)}`;
}

// Find a product or return 404.
async function getProductOrThrow(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return product;
}

// Check product ownership.
function checkOwnership(
  sellerId: string,
  userId: string,
  role: UserRole,
) {
  if (role !== 'ADMIN' && sellerId !== userId) {
    throw new ForbiddenError('You cannot manage this product');
  }
}

// Verify category existence.
async function checkCategory(categoryId: string) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }
}

// Build product filters shared by public and seller product listings.
function buildProductWhere(
  query: ProductQuery,
  sellerId?: string,
): Prisma.ProductWhereInput {
  const {
    search,
    categoryId,
    minPrice,
    maxPrice,
  } = query;

  return {
    // Seller listing includes both active and inactive products.
    ...(sellerId ? { sellerId } : { status: 'ACTIVE' }),

    ...(categoryId && { categoryId }),

    ...((minPrice !== undefined || maxPrice !== undefined) && {
      price: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ],
    }),
  };
}

// Fetch products with filters and pagination.
async function fetchProducts(
  query: ProductQuery,
  sellerId?: string,
) {
  const { page, limit, sort } = query;

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === 'price_asc'
      ? { price: 'asc' }
      : sort === 'price_desc'
        ? { price: 'desc' }
        : { createdAt: 'desc' };

  const where = buildProductWhere(query, sellerId);

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        seller: {
          select: {
            id: true,
            name: true,
            shopName: true,
            bio: true,
            location: true,
          },
        },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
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

// Fetch active products for the public marketplace.
export async function getProducts(query: ProductQuery) {
  return fetchProducts(query);
}

// Fetch products belonging only to the authenticated seller.
// No sellerId from the frontend is accepted.
export async function getSellerProducts(
  sellerId: string,
  query: ProductQuery,
) {
  return fetchProducts(query, sellerId);
}

// Fetch one active product with maker details.
export async function getProductById(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      id,
      status: 'ACTIVE',
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      seller: {
        select: {
          id: true,
          name: true,
          shopName: true,
          bio: true,
          location: true,
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return product;
}

// Create a product for the authenticated seller.
export async function createProduct(
  userId: string,
  data: CreateProductInput,
  file?: Express.Multer.File,
) {
  await checkCategory(data.categoryId);

  let uploadedImage: UploadedImage | undefined;

  try {
    const slug = await generateProductSlug(data.name);

    if (file) {
      uploadedImage = await uploadProductImage(file);
    }

    return await prisma.product.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        price: data.price,
        stock: data.stock,
        status: data.status ?? 'ACTIVE',
        categoryId: data.categoryId,
        sellerId: userId,

        ...(data.specifications && {
          specifications:
            data.specifications as Prisma.InputJsonObject,
        }),

        ...(uploadedImage && {
          imageUrl: uploadedImage.imageUrl,
          imagePublicId: uploadedImage.imagePublicId,
        }),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });
  } catch (error) {
    // Clean up image if product creation fails.
    if (uploadedImage) {
      await deleteCloudinaryImage(
        uploadedImage.imagePublicId,
      ).catch(() => undefined);
    }

    throw error;
  }
}

// Update product details and optional image.
export async function updateProduct(
  id: string,
  userId: string,
  role: UserRole,
  data: UpdateProductInput,
  file?: Express.Multer.File,
) {
  const existingProduct = await getProductOrThrow(id);

  checkOwnership(existingProduct.sellerId, userId, role);

  if (Object.keys(data).length === 0 && !file) {
    throw new BadRequestError('Provide product details or an image');
  }

  if (data.categoryId) {
    await checkCategory(data.categoryId);
  }

  let uploadedImage: UploadedImage | undefined;
  let databaseUpdated = false;

  try {
    if (file) {
      uploadedImage = await uploadProductImage(file);
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined && {
          name: data.name,
        }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.price !== undefined && {
          price: data.price,
        }),
        ...(data.stock !== undefined && {
          stock: data.stock,
        }),
        ...(data.status !== undefined && {
          status: data.status,
        }),
        ...(data.categoryId !== undefined && {
          category: {
            connect: { id: data.categoryId },
          },
        }),
        ...(data.specifications !== undefined && {
          specifications:
            data.specifications as Prisma.InputJsonObject,
        }),
        ...(uploadedImage && {
          imageUrl: uploadedImage.imageUrl,
          imagePublicId: uploadedImage.imagePublicId,
        }),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    databaseUpdated = true;

    if (uploadedImage && existingProduct.imagePublicId) {
      await deleteCloudinaryImage(
        existingProduct.imagePublicId,
      ).catch(() => undefined);
    }

    return updatedProduct;
  } catch (error) {
    if (uploadedImage && !databaseUpdated) {
      await deleteCloudinaryImage(
        uploadedImage.imagePublicId,
      ).catch(() => undefined);
    }

    throw error;
  }
}

// Delete product only when it has no order history.
export async function deleteProduct(
  id: string,
  userId: string,
  role: UserRole,
) {
  const product = await getProductOrThrow(id);

  checkOwnership(product.sellerId, userId, role);

  const orderItemCount = await prisma.orderItem.count({
    where: { productId: id },
  });

  if (orderItemCount > 0) {
    throw new ConflictError(
      'This product cannot be deleted because it has order history',
    );
  }

  await prisma.product.delete({
    where: { id },
  });

  if (product.imagePublicId) {
    await deleteCloudinaryImage(
      product.imagePublicId,
    ).catch(() => undefined);
  }

  return { id };
}
