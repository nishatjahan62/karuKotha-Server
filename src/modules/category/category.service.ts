import { Prisma } from '../../generated/prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../errors/HttpError';
import { isUniqueViolation, prisma } from '../../lib/prisma';
import type {
  CategoryQuery,
  CreateCategoryInput,
  UpdateCategoryInput,
} from './category.types';

// Generate a URL-friendly slug from the category name.
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Get categories with search and pagination.

// Get categories with search and pagination.
export async function getCategories(query: CategoryQuery) {
  const { page, limit, search } = query;

  const where: Prisma.CategoryWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { slug: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  // Fetch categories and total count independently.
  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}


// Find one category by its ID.
export async function getCategoryById(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
  });

  if (!category) {
    throw new NotFoundError('Category not found');
  }

  return category;
}

// Create a category with an automatically generated slug when omitted.
export async function createCategory(data: CreateCategoryInput) {
  const slug = data.slug ?? generateSlug(data.name);

  if (!slug) {
    throw new BadRequestError('Unable to generate category slug');
  }

  try {
    return await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError('Category slug already exists');
    }

    throw error;
  }
}

// Update only the fields provided by the admin.
export async function updateCategory(
  id: string,
  data: UpdateCategoryInput,
) {
  const existingCategory = await prisma.category.findUnique({
    where: { id },
  });

  if (!existingCategory) {
    throw new NotFoundError('Category not found');
  }

  try {
    return await prisma.category.update({
      where: { id },
      data,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError('Category slug already exists');
    }

    throw error;
  }
}

// Prevent deletion when products still belong to this category.
export async function deleteCategory(id: string) {
  const existingCategory = await prisma.category.findUnique({
    where: { id },
  });

  if (!existingCategory) {
    throw new NotFoundError('Category not found');
  }

  const productCount = await prisma.product.count({
    where: { categoryId: id },
  });

  if (productCount > 0) {
    throw new ConflictError(
      'Cannot delete a category that contains products',
    );
  }

  try {
    await prisma.category.delete({
      where: { id },
    });

    return { id };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new ConflictError(
        'Category is currently being used by products',
      );
    }

    throw error;
  }
}