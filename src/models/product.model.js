import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: ['smartphone', 'accessory'], default: 'smartphone' },
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, min: 0 },
  currency: { type: String, required: true, uppercase: true, minlength: 3, maxlength: 3 },
  images: [{
    url: { type: String, required: true },
    alt: { type: String, trim: true, maxlength: 200 },
  }],
  specs: {
    display: { type: String, trim: true },
    processor: { type: String, trim: true },
    ram: { type: String, trim: true },
    storage: { type: String, trim: true },
    camera: { type: String, trim: true },
    battery: { type: String, trim: true },
    os: { type: String, trim: true },
  },
  colors: [{ type: String, trim: true }],
  stock: { type: Number, required: true, min: 0, default: 0 },
  featured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ isActive: 1, category: 1, price: 1 });
productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);
