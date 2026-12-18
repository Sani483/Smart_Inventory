import { Router } from 'express';
import authenticateToken from '../middleware/authenticateToken.js';
import {
  changeStatus,
  create,
  deleteOrder,
  getById,
  list
} from '../controllers/orderController.js';

const router = Router();

router.use(authenticateToken);

router.post('/', create);
router.get('/', list);
router.get('/:id', getById);
router.patch('/:id/status', changeStatus);
router.delete('/:id', deleteOrder);

export default router;
