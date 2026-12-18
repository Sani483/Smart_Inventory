import { Router } from 'express';
import authenticateToken from '../middleware/authenticateToken.js';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listLowStockProducts,
  listProducts,
  updateProduct,
  updateProductStock
} from '../controllers/productController.js';

const router = Router();

router.use(authenticateToken);

router.post('/', createProduct);
router.get('/', listProducts);
router.get('/low-stock', listLowStockProducts);
router.get('/:id', getProduct);
router.put('/:id', updateProduct);
router.patch('/:id/stock', updateProductStock);
router.delete('/:id', deleteProduct);

export default router;
