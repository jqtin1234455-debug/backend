import { Router } from 'express';
import {
  cancelMyOrder,
  checkout,
  getMyOrder,
  listMyOrders,
} from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.post('/', checkout);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);
router.post('/:id/cancel', cancelMyOrder);

export default router;
