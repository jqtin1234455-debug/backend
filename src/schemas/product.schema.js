import { z } from 'zod';

const imageSchema = z.object({
  url: z.url(),
  alt: z.string().trim().max(200).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  sku: z.string().trim().min(2).max(60),
  description: z.string().trim().min(1).max(5000),
  category: z.enum(['smartphone', 'accessory']).default('smartphone'),
  price: z.number().finite().nonnegative(),
  compareAtPrice: z.number().finite().nonnegative().optional(),
  currency: z.string().length(3).transform((value) => value.toUpperCase()).optional(),
  images: z.array(imageSchema).max(12).default([]),
  specs: z.object({
    display: z.string().trim().optional(),
    processor: z.string().trim().optional(),
    ram: z.string().trim().optional(),
    storage: z.string().trim().optional(),
    camera: z.string().trim().optional(),
    battery: z.string().trim().optional(),
    os: z.string().trim().optional(),
  }).default({}),
  colors: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  stock: z.number().int().nonnegative(),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const productPatchSchema = productSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one product field to update.',
);
