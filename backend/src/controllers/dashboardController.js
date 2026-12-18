import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const getDashboardStats = async (request, response) => {
  const userId = new mongoose.Types.ObjectId(request.user.id);

  const [productSummaries, orderSummaries, recentOrders, lowStockProducts] = await Promise.all([
    Product.aggregate([
      { $match: { createdBy: userId } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalInventoryQuantity: { $sum: '$quantity' },
          totalInventoryValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          lowStockProducts: {
            $sum: {
              $cond: [{ $lte: ['$quantity', '$lowStockThreshold'] }, 1, 0]
            }
          }
        }
      }
    ]),
    Order.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          processingOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'processing'] }, 1, 0] }
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          },
          totalSales: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0]
            }
          }
        }
      }
    ]),
    Order.find({ user: userId })
      .select({ _id: 0, orderNumber: 1, totalAmount: 1, status: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Product.find({
      createdBy: userId,
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] }
    })
      .select('productName sku category quantity lowStockThreshold')
      .sort({ quantity: 1, productName: 1 })
      .limit(5)
      .lean()
  ]);

  const productSummary = productSummaries[0] ?? {};
  const orderSummary = orderSummaries[0] ?? {};

  return response.status(200).json({
    stats: {
      totalProducts: productSummary.totalProducts ?? 0,
      totalInventoryQuantity: productSummary.totalInventoryQuantity ?? 0,
      totalInventoryValue: productSummary.totalInventoryValue ?? 0,
      lowStockProducts: productSummary.lowStockProducts ?? 0,
      totalOrders: orderSummary.totalOrders ?? 0,
      pendingOrders: orderSummary.pendingOrders ?? 0,
      processingOrders: orderSummary.processingOrders ?? 0,
      completedOrders: orderSummary.completedOrders ?? 0,
      cancelledOrders: orderSummary.cancelledOrders ?? 0,
      totalSales: orderSummary.totalSales ?? 0
    },
    recentOrders,
    lowStockProducts
  });
};
