
import type { UserRole } from '../../generated/prisma/client';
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

// Upload the image using its memory buffer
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

// Delete an image from Cloudinary
async function deleteCloudinaryImage(publicId: string) {
  const result = await cloudinary.uploader.destroy(publicId);

  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error('Cloudinary image deletion failed');
  }
}

// Find a product or return 404
async function getProductOrThrow(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return product;
}

// Only owners and admins can manage a product
function checkOwnership(
  sellerId: string,
  userId: string,
  role: UserRole,
) {
  if (role !== 'ADMIN' && sellerId !== userId) {
    throw new ForbiddenError('You cannot manage this product');
  }
}

// Ensure the selected category exists
async function checkCategory(categoryId: string) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }
}

// Get active products with search and filters
export async function getProducts(query: ProductQuery) {
  const {
    page,
    limit,
    search,
    categoryId,
    minPrice,
    maxPrice,
  } = query;

  const where = {
    status: 'ACTIVE' as const,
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
            mode: 'insensitive' as const,
          },
        },
        {
          description: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
      ],
    }),
  };

  // Fetch products and total count together
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        seller: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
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

// Get one active product with its related data
export async function getProductById(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      id,
      status: 'ACTIVE',
    },
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
      seller: {
        select: { id: true, name: true },
      },
    },
  });

  if (!product) {
    throw new NotFoundError('Product not found');
  }

  return product;
}

// Create a product for the authenticated seller
export async function createProduct(
  userId: string,
  data: CreateProductInput,
  file?: Express.Multer.File,
) {
  await checkCategory(data.categoryId);

  let uploadedImage: UploadedImage | undefined;

  try {
    // Upload the image before saving its URL
    if (file) {
      uploadedImage = await uploadProductImage(file);
    }

    // The seller ID always comes from the authenticated user
    return await prisma.product.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        stock: data.stock,
        status: data.status ?? 'ACTIVE',
        categoryId: data.categoryId,
        sellerId: userId,
        ...(uploadedImage && {
          imageUrl: uploadedImage.imageUrl,
          imagePublicId: uploadedImage.imagePublicId,
        }),
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
      },
    });
  } catch (error) {
    // Remove the uploaded image if database creation fails
    if (uploadedImage) {
      await deleteCloudinaryImage(uploadedImage.imagePublicId).catch(
        () => undefined,
      );
    }

    throw error;
  }
}

// Update product details and optionally replace its image
export async function updateProduct(
  id: string,
  userId: string,
  role: UserRole,
  data: UpdateProductInput,
  file?: Express.Multer.File,
) {
  const existingProduct = await getProductOrThrow(id);

  // Verify that the user can manage this product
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
    // Upload the replacement image first
    if (file) {
      uploadedImage = await uploadProductImage(file);
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...data,
        ...(uploadedImage && {
          imageUrl: uploadedImage.imageUrl,
          imagePublicId: uploadedImage.imagePublicId,
        }),
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    databaseUpdated = true;

    // Remove the old image only after the database update succeeds
    if (uploadedImage && existingProduct.imagePublicId) {
      await deleteCloudinaryImage(existingProduct.imagePublicId).catch(
        () => undefined,
      );
    }

    return updatedProduct;
  } catch (error) {
    // Clean up the new image only if the database update failed
    if (uploadedImage && !databaseUpdated) {
      await deleteCloudinaryImage(uploadedImage.imagePublicId).catch(
        () => undefined,
      );
    }

    throw error;
  }
}

// Delete a product only when it has no order history
export async function deleteProduct(
  id: string,
  userId: string,
  role: UserRole,
) {
  const product = await getProductOrThrow(id);

  // Check product ownership before deletion
  checkOwnership(product.sellerId, userId, role);

  // Keep products that are referenced by existing orders
  const orderItemCount = await prisma.orderItem.count({
    where: { productId: id },
  });

  if (orderItemCount > 0) {
    throw new ConflictError(
      'This product cannot be deleted because it has order history',
    );
  }

  // Delete the database record before its Cloudinary image
  await prisma.product.delete({
    where: { id },
  });

  if (product.imagePublicId) {
    await deleteCloudinaryImage(product.imagePublicId).catch(
      () => undefined,
    );
  }

  return { id };
}
