import mongoose from 'mongoose';
import { z } from 'zod';
import { Cart } from '../models/cart.model.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { checkoutSchema } from '../schemas/checkout.schema.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { validate } from '../utils/validation.js';

const orderNumber = () => `IFX-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
const statusSchema = z.object({
  status: z.enum(['processing', 'shipped', 'delivered']),
});

export const checkout = asyncHandler(async (req, res) => {
  const input = validate(checkoutSchema, req.body);
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user.id }).session(session);
      if (!cart || cart.items.length === 0) throw new HttpError(400, 'Your cart is empty.');

      const productIds = cart.items.map((item) => item.product);
      const products = await Product.find({ _id: { $in: productIds } }).session(session);
      const productMap = new Map(products.map((product) => [product.id, product]));
      const currencies = new Set(products.map((product) => product.currency));
      if (currencies.size > 1) {
        throw new HttpError(409, 'Your cart contains products in different currencies.');
      }
      const items = [];
      let subtotal = 0;

      for (const cartItem of cart.items) {
        const product = productMap.get(cartItem.product.toString());
        if (!product || !product.isActive) {
          throw new HttpError(409, 'A product in your cart is no longer available.');
        }
        const reserved = await Product.updateOne(
          { _id: product.id, isActive: true, stock: { $gte: cartItem.quantity } },
          { $inc: { stock: -cartItem.quantity } },
          { session },
        );
        if (reserved.modifiedCount !== 1) {
          throw new HttpError(409, `${product.name} does not have enough stock.`);
        }

        subtotal += product.price * cartItem.quantity;
        items.push({
          product: product.id,
          name: product.name,
          sku: product.sku,
          image: product.images[0]?.url,
          unitPrice: product.price,
          quantity: cartItem.quantity,
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;
      [order] = await Order.create([{
        orderNumber: orderNumber(),
        user: req.user.id,
        items,
        shippingAddress: input.shippingAddress,
        subtotal,
        shippingFee: 0,
        total: subtotal,
        currency: products[0].currency,
        paymentMethod: input.paymentMethod,
      }], { session });
      await Cart.deleteOne({ user: req.user.id }, { session });
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json({ order });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const { page, limit } = validate(paginationSchema, req.query);
  const filter = { user: req.user.id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
  if (!order) throw new HttpError(404, 'Order not found.');
  res.json({ order });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      order = await Order.findOne({ _id: req.params.id, user: req.user.id }).session(session);
      if (!order) throw new HttpError(404, 'Order not found.');
      if (order.status !== 'pending') {
        throw new HttpError(409, 'Only pending orders can be cancelled.');
      }
      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } },
          { session },
        );
      }
      order.status = 'cancelled';
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  res.json({ order });
});

export const listAllOrders = asyncHandler(async (req, res) => {
  const { page, limit } = validate(paginationSchema, {
    ...req.query,
    limit: req.query.limit ?? 20,
  });
  const [orders, total] = await Promise.all([
    Order.find().populate('user', 'name email').sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit),
    Order.countDocuments(),
  ]);
  res.json({ orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = validate(statusSchema, req.body);
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found.');

  const nextStatus = { pending: 'processing', processing: 'shipped', shipped: 'delivered' };
  if (nextStatus[order.status] !== status) {
    throw new HttpError(409, `Order cannot move from ${order.status} to ${status}.`);
  }
  order.status = status;
  await order.save();
  res.json({ order });
});
