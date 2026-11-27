import { Router } from 'express';
import {
  archiveProduct,
  createProduct,
  updateProduct,
} from '../controllers/product.controller.js';
import { listAllOrders, updateOrderStatus } from '../controllers/order.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.post('/products', createProduct);
router.patch('/products/:id', updateProduct);
router.delete('/products/:id', archiveProduct);
router.get('/orders', listAllOrders);
router.patch('/orders/:id/status', updateOrderStatus);

export default router;
