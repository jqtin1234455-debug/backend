import { z } from 'zod';

export const checkoutSchema = z.object({
  paymentMethod: z.literal('cash_on_delivery'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(5).max(30),
    addressLine1: z.string().trim().min(3).max(200),
    addressLine2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(100),
    region: z.string().trim().max(100).optional().default(''),
    postalCode: z.string().trim().max(20).optional().default(''),
    country: z.string().trim().min(2).max(100),
  }),
});

export const cartItemSchema = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product ID.'),
  quantity: z.number().int().min(1).max(20),
});

export const quantitySchema = z.object({
  quantity: z.number().int().min(1).max(20),
});
