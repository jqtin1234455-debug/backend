import { z } from 'zod';
import { env } from '../config/env.js';
import { Product } from '../models/product.model.js';
import { productPatchSchema, productSchema } from '../schemas/product.schema.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { validate } from '../utils/validation.js';

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(['smartphone', 'accessory']).optional(),
  minPrice: z.coerce.number().finite().nonnegative().optional(),
  maxPrice: z.coerce.number().finite().nonnegative().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
}).refine(
  (value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice,
  { message: 'minPrice must not exceed maxPrice.', path: ['minPrice'] },
);

const sortOptions = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  name_asc: { name: 1, _id: 1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listProducts = asyncHandler(async (req, res) => {
  const query = validate(querySchema, req.query);
  const filter = { isActive: true };
  if (query.category) filter.category = query.category;
  if (query.q) {
    const search = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: search }, { description: search }, { sku: search }];
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }

  const skip = (query.page - 1) * query.limit;
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOptions[query.sort]).skip(skip).limit(query.limit),
    Product.countDocuments(filter),
  ]);
  res.json({
    products,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true });
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const input = validate(productSchema, req.body);
  const product = await Product.create({
    ...input,
    currency: input.currency ?? env.currency,
    slug: slugify(input.name),
  });
  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const input = validate(productPatchSchema, req.body);
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  Object.assign(product, input);
  if (input.name) product.slug = slugify(input.name);
  await product.save();
  res.json({ product });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true, runValidators: true },
  );
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ product });
});

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
