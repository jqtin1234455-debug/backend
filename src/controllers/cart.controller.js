import { Cart } from '../models/cart.model.js';
import { Product } from '../models/product.model.js';
import { cartItemSchema, quantitySchema } from '../schemas/checkout.schema.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { validate } from '../utils/validation.js';

const populateCart = (userId) => Cart.findOne({ user: userId })
  .populate('items.product', 'name slug sku price currency images stock isActive');

const presentCart = (cart) => {
  const items = (cart?.items ?? []).map((item) => {
    const product = item.product;
    if (!product || !product.isActive) {
      return { product: null, quantity: item.quantity, lineTotal: 0 };
    }
    return {
      product,
      quantity: item.quantity,
      lineTotal: Math.round(product.price * item.quantity * 100) / 100,
    };
  });
  return {
    items,
    subtotal: Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  };
};

export const getCart = asyncHandler(async (req, res) => {
  res.json({ cart: presentCart(await populateCart(req.user.id)) });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const input = validate(cartItemSchema, req.body);
  const product = await Product.findOne({ _id: input.productId, isActive: true });
  if (!product) throw new HttpError(404, 'Product not found.');

  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) cart = await Cart.create({ user: req.user.id, items: [] });
  const existing = cart.items.find((item) => item.product.equals(product.id));
  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > product.stock) {
    throw new HttpError(409, `Only ${product.stock} unit(s) are currently in stock.`);
  }
  if (existing) existing.quantity = nextQuantity;
  else cart.items.push({ product: product.id, quantity: input.quantity });
  await cart.save();
  res.status(200).json({ cart: presentCart(await populateCart(req.user.id)) });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const input = validate(quantitySchema, req.body);
  const product = await Product.findOne({ _id: req.params.productId, isActive: true });
  if (!product) throw new HttpError(404, 'Product not found.');
  if (input.quantity > product.stock) {
    throw new HttpError(409, `Only ${product.stock} unit(s) are currently in stock.`);
  }
  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart?.items.find((entry) => entry.product.equals(product.id));
  if (!item) throw new HttpError(404, 'Cart item not found.');
  item.quantity = input.quantity;
  await cart.save();
  res.json({ cart: presentCart(await populateCart(req.user.id)) });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) throw new HttpError(404, 'Cart item not found.');
  const previousLength = cart.items.length;
  cart.items = cart.items.filter((item) => !item.product.equals(req.params.productId));
  if (cart.items.length === previousLength) throw new HttpError(404, 'Cart item not found.');
  await cart.save();
  res.json({ cart: presentCart(await populateCart(req.user.id)) });
});
