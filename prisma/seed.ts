
import 'dotenv/config';
import path from 'node:path';
import { access } from 'node:fs/promises';

import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/lib/password';
import { cloudinary } from '../src/config/cloudinary';
import { Prisma } from '../src/generated/prisma/client';

// Demo account emails
const adminEmail = 'admin@karukotha.com';
const customerEmail = 'customer@karukotha.com';

const sellers = [
  {
    name: 'Ayesha Rahman',
    email: 'ayesha@karukotha.com',
    shopName: 'Nakshi Heritage',
    bio: 'A passionate artisan preserving traditional Nakshi Kantha embroidery.',
    location: 'Jamalpur, Mymensingh',
  },
  {
    name: 'Nusrat Jahan',
    email: 'nusrat@karukotha.com',
    shopName: 'Bamboo & Beyond',
    bio: 'Creating functional handmade crafts from natural bamboo and cane.',
    location: 'Sylhet, Bangladesh',
  },
  {
    name: 'Farhan Ahmed',
    email: 'farhan@karukotha.com',
    shopName: 'Mati Crafts',
    bio: 'Crafting timeless pottery inspired by traditional Bengali techniques.',
    location: 'Dhamrai, Dhaka',
  },
  {
    name: 'Sumaiya Akter',
    email: 'sumaiya@karukotha.com',
    shopName: 'Resin & Roots',
    bio: 'Designing decorative handmade pieces with gypsum and resin.',
    location: 'Dhaka, Bangladesh',
  },
  {
    name: 'Tanvir Hasan',
    email: 'tanvir@karukotha.com',
    shopName: "Artisan's Corner",
    bio: 'Bringing traditional handmade craftsmanship into modern homes.',
    location: 'Chattogram, Bangladesh',
  },
];

const categories = [
  {
    name: 'Nakshi Kantha',
    slug: 'nakshi-kantha',
    description: 'Traditional hand-embroidered Bengali textiles.',
  },
  {
    name: 'Bamboo & Cane',
    slug: 'bamboo-cane',
    description: 'Handwoven bamboo and cane crafts for everyday living.',
  },
  {
    name: 'Clay & Pottery',
    slug: 'clay-pottery',
    description: 'Handcrafted clay and terracotta homeware.',
  },
  {
    name: 'Gypsum & Resin',
    slug: 'gypsum-resin',
    description: 'Decorative handmade gypsum and resin creations.',
  },
];

const products = [
  // Nakshi Kantha
  {
    name: 'Hand-Embroidered Nakshi Kantha Throw',
    slug: 'hand-embroidered-nakshi-kantha-throw',
    category: 'nakshi-kantha',
    seller: 'ayesha@karukotha.com',
    description:
      'Woven from layered cotton saris and finished with dense hand embroidery, this Nakshi Kantha throw brings colour and comfort to a sofa or bed. Each motif is stitched by hand, so no two pieces are exactly alike.',
    price: 4850,
    stock: 7,
    image: 'nakshi-kantha-throw/image-1.jpg',
    specifications: {
      material: 'Layered cotton with cotton embroidery thread',
      dimensions: '220 × 180 cm',
      color: 'Ivory, terracotta & indigo',
    },
  },
  {
    name: 'Traditional Kantha Bed Runner',
    slug: 'traditional-kantha-bed-runner',
    category: 'nakshi-kantha',
    seller: 'tanvir@karukotha.com',
    description:
      'A handcrafted cotton bed runner featuring traditional Kantha stitching and carefully arranged patterns.',
    price: 3200,
    stock: 9,
    image: 'kantha-bed-runner/image-1.jpg',
    specifications: {
      material: 'Layered cotton',
      dimensions: '200 × 60 cm',
      color: 'Natural ivory and earthy tones',
    },
  },
  {
    name: 'Hand-Stitched Kantha Cotton Saree',
    slug: 'hand-stitched-kantha-cotton-saree',
    category: 'nakshi-kantha',
    seller: 'ayesha@karukotha.com',
    description:
      'A traditional cotton saree enhanced with detailed hand-stitched Kantha patterns.',
    price: 3950,
    stock: 6,
    image: 'kantha-cotton-saree/image-1.jpg',
    specifications: {
      material: 'Cotton',
      dimensions: '6 yards',
      color: 'Indigo and natural cotton',
    },
  },
  {
    name: 'Embroidered Kantha Cushion Cover',
    slug: 'embroidered-kantha-cushion-cover',
    category: 'nakshi-kantha',
    seller: 'nusrat@karukotha.com',
    description:
      'A decorative cushion cover made with traditional Kantha embroidery, adding handmade character to any room.',
    price: 950,
    stock: 15,
    image: 'kantha-cushion-cover/image-1.jpg',
    specifications: {
      material: 'Cotton fabric',
      dimensions: '16 × 16 inches',
      color: 'Multicolour embroidery',
    },
  },
  {
    name: 'Artisan Kantha Table Runner',
    slug: 'artisan-kantha-table-runner',
    category: 'nakshi-kantha',
    seller: 'ayesha@karukotha.com',
    description:
      'A decorative table runner featuring intricate traditional stitching and a soft cotton finish.',
    price: 1450,
    stock: 8,
    image: 'kantha-bed-runner/image-2.jpg',
    specifications: {
      material: 'Hand-stitched cotton',
      dimensions: '180 × 35 cm',
      color: 'Rust, ivory and indigo',
    },
  },

  // Bamboo & Cane
  {
    name: 'Handwoven Cane Serving Tray',
    slug: 'handwoven-cane-serving-tray',
    category: 'bamboo-cane',
    seller: 'nusrat@karukotha.com',
    description:
      'A lightweight serving tray carefully woven from natural cane for everyday serving and home styling.',
    price: 1250,
    stock: 12,
    image: 'cane-serving-tray/image-1.jpg',
    specifications: {
      material: 'Natural cane',
      dimensions: '35 × 25 cm',
      color: 'Natural brown',
    },
  },
  {
    name: 'Natural Cane Pendant Lamp',
    slug: 'natural-cane-pendant-lamp',
    category: 'bamboo-cane',
    seller: 'tanvir@karukotha.com',
    description:
      'A handcrafted pendant lampshade made with woven cane, creating a warm decorative accent.',
    price: 2850,
    stock: 5,
    image: 'cane-pendant-lamp/image-1.jpg',
    specifications: {
      material: 'Natural cane',
      dimensions: '35 cm diameter',
      color: 'Natural beige',
    },
  },
  {
    name: 'Bamboo Storage Basket',
    slug: 'bamboo-storage-basket',
    category: 'bamboo-cane',
    seller: 'nusrat@karukotha.com',
    description:
      'A versatile handwoven bamboo basket for organizing household essentials.',
    price: 1150,
    stock: 10,
    image: 'handwoven-bamboo-storage-basket/image-1.jpg',
    specifications: {
      material: 'Natural bamboo',
      dimensions: '30 × 25 cm',
      color: 'Natural bamboo',
    },
  },
  {
    name: 'Woven Bamboo Fruit Basket',
    slug: 'woven-bamboo-fruit-basket',
    category: 'bamboo-cane',
    seller: 'tanvir@karukotha.com',
    description:
      'A traditional woven bamboo basket designed for displaying and storing fresh fruit.',
    price: 850,
    stock: 14,
    image: 'woven-bamboo-fruit-basket/image-1.jpg',
    specifications: {
      material: 'Handwoven bamboo',
      dimensions: '28 cm diameter',
      color: 'Natural brown',
    },
  },
  {
    name: 'Artisan Cane Breakfast Tray',
    slug: 'artisan-cane-breakfast-tray',
    category: 'bamboo-cane',
    seller: 'farhan@karukotha.com',
    description:
      'A practical handmade cane tray with a natural finish for serving breakfast and refreshments.',
    price: 1450,
    stock: 7,
    image: 'cane-serving-tray/image-2.jpg',
    specifications: {
      material: 'Natural cane',
      dimensions: '38 × 28 cm',
      color: 'Honey brown',
    },
  },

  // Clay & Pottery
  {
    name: 'Handcrafted Black Clay Vase',
    slug: 'handcrafted-black-clay-vase',
    category: 'clay-pottery',
    seller: 'farhan@karukotha.com',
    description:
      'A handcrafted black clay vase with a minimal finish, made to complement modern and traditional interiors.',
    price: 1850,
    stock: 8,
    image: 'black-clay-vase/image-1.jpg',
    specifications: {
      material: 'Handcrafted clay',
      dimensions: '25 cm height',
      color: 'Matte black',
    },
  },
  {
    name: 'Traditional Clay Rice Bowl Set',
    slug: 'traditional-clay-rice-bowl-set',
    category: 'clay-pottery',
    seller: 'farhan@karukotha.com',
    description:
      'A handmade clay bowl set inspired by traditional Bengali pottery and everyday dining.',
    price: 1350,
    stock: 11,
    image: 'clay-rice-bowl-set/image-1.jpg',
    specifications: {
      material: 'Natural clay',
      dimensions: 'Set of 4 bowls',
      color: 'Terracotta',
    },
  },
  {
    name: 'Terracotta Decorative Vase Trio',
    slug: 'terracotta-decorative-vase-trio',
    category: 'clay-pottery',
    seller: 'tanvir@karukotha.com',
    description:
      'A set of three decorative terracotta vases, each shaped and finished by hand.',
    price: 2450,
    stock: 6,
    image: 'terracotta-vase-trio/image-1.jpg',
    specifications: {
      material: 'Terracotta clay',
      dimensions: 'Set of 3 assorted sizes',
      color: 'Natural terracotta',
    },
  },
  {
    name: 'Handmade Terracotta Water Pitcher',
    slug: 'handmade-terracotta-water-pitcher',
    category: 'clay-pottery',
    seller: 'farhan@karukotha.com',
    description:
      'A traditional terracotta pitcher with a handcrafted shape and natural earthy finish.',
    price: 1100,
    stock: 9,
    image: 'terracotta-water-pitcher/image-1.jpg',
    specifications: {
      material: 'Terracotta',
      dimensions: '1.5 litre capacity',
      color: 'Earthy terracotta',
    },
  },
  {
    name: 'Artisan Black Clay Flower Vase',
    slug: 'artisan-black-clay-flower-vase',
    category: 'clay-pottery',
    seller: 'sumaiya@karukotha.com',
    description:
      'A second handcrafted black clay design suitable for dried flowers and decorative arrangements.',
    price: 1550,
    stock: 5,
    image: 'black-clay-vase/image-2.jpg',
    specifications: {
      material: 'Hand-shaped clay',
      dimensions: '22 cm height',
      color: 'Charcoal black',
    },
  },

  // Gypsum & Resin
  {
    name: 'Botanical Gypsum Wall Plaque',
    slug: 'botanical-gypsum-wall-plaque',
    category: 'gypsum-resin',
    seller: 'sumaiya@karukotha.com',
    description:
      'A decorative gypsum wall plaque featuring botanical-inspired textures and a handcrafted finish.',
    price: 1650,
    stock: 8,
    image: 'botanical-gypsum-wall-plaque/image-1.jpg',
    specifications: {
      material: 'Decorative gypsum',
      dimensions: '25 × 25 cm',
      color: 'Warm white',
    },
  },
  {
    name: 'Gold Leaf Resin Tray',
    slug: 'gold-leaf-resin-tray',
    category: 'gypsum-resin',
    seller: 'sumaiya@karukotha.com',
    description:
      'A decorative resin tray with gold-leaf detailing, suitable for displaying accessories and small items.',
    price: 1950,
    stock: 6,
    image: 'gold-leaf-resin-tray/image-1.jpg',
    specifications: {
      material: 'Resin with gold-leaf detailing',
      dimensions: '30 × 20 cm',
      color: 'Gold and ivory',
    },
  },
  {
    name: 'Marble Effect Resin Coasters',
    slug: 'marble-effect-resin-coasters',
    category: 'gypsum-resin',
    seller: 'sumaiya@karukotha.com',
    description:
      'A set of handcrafted resin coasters with a marble-inspired pattern for everyday table styling.',
    price: 750,
    stock: 18,
    image: 'marble-effect-resin-coasters/image-1.jpg',
    specifications: {
      material: 'Resin',
      dimensions: 'Set of 4, 10 cm each',
      color: 'White and grey marble effect',
    },
  },
  {
    name: 'Pressed Flower Resin Wall Art',
    slug: 'pressed-flower-resin-wall-art',
    category: 'gypsum-resin',
    seller: 'sumaiya@karukotha.com',
    description:
      'A decorative resin artwork preserving the look of delicate botanical elements in a handmade design.',
    price: 2250,
    stock: 5,
    image: 'pressed-flower-resin-wall-art/image-1.jpg',
    specifications: {
      material: 'Clear resin and botanical elements',
      dimensions: '30 × 40 cm',
      color: 'Transparent with natural floral tones',
    },
  },
  {
    name: 'Botanical Gypsum Art Panel',
    slug: 'botanical-gypsum-art-panel',
    category: 'gypsum-resin',
    seller: 'tanvir@karukotha.com',
    description:
      'A second botanical-inspired gypsum artwork designed as a distinctive handmade wall accent.',
    price: 1850,
    stock: 7,
    image: 'botanical-gypsum-wall-plaque/image-2.jpg',
    specifications: {
      material: 'Decorative gypsum',
      dimensions: '30 × 30 cm',
      color: 'Natural ivory',
    },
  },
];

// Upload product image to Cloudinary
async function uploadProductImage(
  imagePath: string,
  slug: string,
): Promise<{ imageUrl: string; imagePublicId: string }> {
  const result = await cloudinary.uploader.upload(imagePath, {
    folder: 'karukotha/products',
    public_id: slug,
    resource_type: 'image',
  });

  return {
    imageUrl: result.secure_url,
    imagePublicId: result.public_id,
  };
}

// Create demo orders
async function seedDemoOrders(customerId: string) {
  const demoOrders = [
    {
      id: 'karukotha-demo-order-1',
      status: 'DELIVERED',
      paymentStatus: 'COMPLETED',
      daysAgo: 12,
      items: [
        {
          slug: 'hand-embroidered-nakshi-kantha-throw',
          quantity: 1,
        },
        {
          slug: 'hand-stitched-kantha-cotton-saree',
          quantity: 1,
        },
      ],
    },
    {
      id: 'karukotha-demo-order-2',
      status: 'SHIPPED',
      paymentStatus: 'COMPLETED',
      daysAgo: 5,
      items: [
        {
          slug: 'artisan-kantha-table-runner',
          quantity: 2,
        },
      ],
    },
    {
      id: 'karukotha-demo-order-3',
      status: 'PAID',
      paymentStatus: 'COMPLETED',
      daysAgo: 3,
      items: [
        {
          slug: 'handwoven-cane-serving-tray',
          quantity: 1,
        },
        {
          slug: 'bamboo-storage-basket',
          quantity: 1,
        },
      ],
    },
    {
      id: 'karukotha-demo-order-4',
      status: 'PENDING',
      paymentStatus: 'PENDING',
      daysAgo: 1,
      items: [
        {
          slug: 'handcrafted-black-clay-vase',
          quantity: 1,
        },
        {
          slug: 'traditional-clay-rice-bowl-set',
          quantity: 1,
        },
      ],
    },
    {
      id: 'karukotha-demo-order-5',
      status: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      daysAgo: 8,
      items: [
        {
          slug: 'gold-leaf-resin-tray',
          quantity: 1,
        },
        {
          slug: 'marble-effect-resin-coasters',
          quantity: 2,
        },
      ],
    },
  ] as const;

  for (const demoOrder of demoOrders) {
    const orderItems = [];

    for (const item of demoOrder.items) {
      const product = await prisma.product.findUnique({
        where: { slug: item.slug },
      });

      if (!product) {
        throw new Error(
          `Product not found for demo order: ${item.slug}`,
        );
      }

      orderItems.push({
        productId: product.id,
        quantity: item.quantity,
        unitPrice: product.price,
      });
    }

    const totalAmount = orderItems.reduce(
      (total, item) =>
        total.add(item.unitPrice.mul(item.quantity)),
      new Prisma.Decimal(0),
    );

    const createdAt = new Date(
      Date.now() - demoOrder.daysAgo * 24 * 60 * 60 * 1000,
    );

    const paidAt =
      demoOrder.paymentStatus === 'PENDING' ? null : createdAt;

    await prisma.order.upsert({
      where: {
        id: demoOrder.id,
      },
      update: {
        status: demoOrder.status,
        totalAmount,
        createdAt,
        customerId,
        items: {
          deleteMany: {},
          create: orderItems,
        },
        payment: {
          upsert: {
            create: {
              amount: totalAmount,
              status: demoOrder.paymentStatus,
              paidAt,
            },
            update: {
              amount: totalAmount,
              status: demoOrder.paymentStatus,
              paidAt,
            },
          },
        },
      },
      create: {
        id: demoOrder.id,
        status: demoOrder.status,
        totalAmount,
        createdAt,
        customerId,
        items: {
          create: orderItems,
        },
        payment: {
          create: {
            amount: totalAmount,
            status: demoOrder.paymentStatus,
            paidAt,
          },
        },
      },
    });

    console.log(
      `Seeded demo order: ${demoOrder.id} (${demoOrder.status})`,
    );
  }
}

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const sellerPassword = process.env.SEED_SELLER_PASSWORD;
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD;

  if (!adminPassword || !sellerPassword || !customerPassword) {
    throw new Error(
      'SEED_ADMIN_PASSWORD, SEED_SELLER_PASSWORD and SEED_CUSTOMER_PASSWORD must be set in .env',
    );
  }

  const imageRoot = path.resolve(
    process.cwd(),
    '../KaruKotha-client/public/images/products',
  );

  const adminHashedPassword = await hashPassword(adminPassword);
  const sellerHashedPassword = await hashPassword(sellerPassword);
  const customerHashedPassword = await hashPassword(customerPassword);

  // Create admin account
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'KaruKotha Admin',
      password: adminHashedPassword,
      role: 'ADMIN',
    },
    create: {
      name: 'KaruKotha Admin',
      email: adminEmail,
      password: adminHashedPassword,
      role: 'ADMIN',
    },
  });

  // Create customer demo account
  const customer = await prisma.user.upsert({
    where: { email: customerEmail },
    update: {
      name: 'KaruKotha Customer',
      password: customerHashedPassword,
      role: 'CUSTOMER',
    },
    create: {
      name: 'KaruKotha Customer',
      email: customerEmail,
      password: customerHashedPassword,
      role: 'CUSTOMER',
    },
  });

  // Create seller accounts
  const sellerIds = new Map<string, string>();

  for (const seller of sellers) {
    const user = await prisma.user.upsert({
      where: { email: seller.email },
      update: {
        name: seller.name,
        password: sellerHashedPassword,
        role: 'SELLER',
        shopName: seller.shopName,
        bio: seller.bio,
        location: seller.location,
      },
      create: {
        name: seller.name,
        email: seller.email,
        password: sellerHashedPassword,
        role: 'SELLER',
        shopName: seller.shopName,
        bio: seller.bio,
        location: seller.location,
      },
    });

    sellerIds.set(seller.email, user.id);
  }

  // Create categories
  const categoryIds = new Map<string, string>();

  for (const category of categories) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: category,
    });

    categoryIds.set(category.slug, savedCategory.id);
  }

  // Create products and upload missing images
  for (const item of products) {
    const categoryId = categoryIds.get(item.category);
    const sellerId = sellerIds.get(item.seller);

    if (!categoryId || !sellerId) {
      throw new Error(`Missing category or seller for ${item.slug}`);
    }

    const existingProduct = await prisma.product.findUnique({
      where: { slug: item.slug },
    });

    let imageUrl = existingProduct?.imageUrl ?? null;
    let imagePublicId = existingProduct?.imagePublicId ?? null;

    if (!imageUrl || !imagePublicId) {
      const imagePath = path.join(imageRoot, item.image);
      await access(imagePath);

      const uploadedImage = await uploadProductImage(
        imagePath,
        item.slug,
      );

      imageUrl = uploadedImage.imageUrl;
      imagePublicId = uploadedImage.imagePublicId;
    }

    await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        price: item.price,
        stock: item.stock,
        status: 'ACTIVE',
        categoryId,
        sellerId,
        imageUrl,
        imagePublicId,
        specifications: item.specifications as Prisma.InputJsonObject,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        price: item.price,
        stock: item.stock,
        status: 'ACTIVE',
        categoryId,
        sellerId,
        imageUrl,
        imagePublicId,
        specifications: item.specifications as Prisma.InputJsonObject,
      },
    });

    console.log(`Seeded product: ${item.name}`);
  }

  // Seed dashboard demo orders
  await seedDemoOrders(customer.id);

  console.log('KaruKotha seed completed successfully.');
  console.log(`Admin: ${adminEmail}`);
  console.log(`Customer: ${customerEmail}`);
  console.log('Sellers:', sellers.map((seller) => seller.email).join(', '));
  console.log('Demo orders: 5');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });