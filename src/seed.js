import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase } from './db/connect.js';
import { Product } from './models/product.model.js';
import { User } from './models/user.model.js';

const products = [
  {
    name: 'Infinix Note Series Smartphone',
    slug: 'infinix-note-series-smartphone',
    sku: 'IFX-NOTE-001',
    description: 'Example Note-series listing. Confirm the exact model and specifications before publishing.',
    category: 'smartphone',
    price: 299,
    compareAtPrice: 329,
    currency: env.currency,
    images: [],
    specs: { ram: '8 GB', storage: '256 GB' },
    colors: ['Black'],
    stock: 10,
    featured: true,
  },
  {
    name: 'Infinix Hot Series Smartphone',
    slug: 'infinix-hot-series-smartphone',
    sku: 'IFX-HOT-001',
    description: 'Example Hot-series listing. Confirm the exact model and specifications before publishing.',
    category: 'smartphone',
    price: 179,
    currency: env.currency,
    images: [],
    specs: { ram: '8 GB', storage: '128 GB' },
    colors: ['Blue'],
    stock: 15,
  },
  {
    name: 'Infinix Zero Series Smartphone',
    slug: 'infinix-zero-series-smartphone',
    sku: 'IFX-ZERO-001',
    description: 'Example Zero-series listing. Confirm the exact model and specifications before publishing.',
    category: 'smartphone',
    price: 349,
    currency: env.currency,
    images: [],
    specs: { ram: '12 GB', storage: '256 GB' },
    colors: ['Silver'],
    stock: 8,
  },
];

try {
  await connectDatabase();
  for (const product of products) {
    await Product.updateOne({ sku: product.sku }, { $set: product }, { upsert: true });
  }

  if (env.adminEmail && env.adminPassword) {
    if (env.adminPassword.length < 12) {
      throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
    }
    let admin = await User.findOne({ email: env.adminEmail }).select('+password');
    if (!admin) admin = new User({ email: env.adminEmail });
    admin.name = env.adminName || 'Store Admin';
    admin.password = env.adminPassword;
    admin.role = 'admin';
    await admin.save();
    console.log(`Administrator ready: ${env.adminEmail}`);
  } else {
    console.log('No administrator configured; set ADMIN_EMAIL and ADMIN_PASSWORD to create one.');
  }
  console.log(`Seeded ${products.length} example products.`);
} finally {
  await mongoose.disconnect();
}
