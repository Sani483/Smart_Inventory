import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

const allowedTransitions = {
  pending: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

let transactionSupportPromise;

const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const transactionSupport = () => {
  if (!transactionSupportPromise) {
    transactionSupportPromise = mongoose.connection.db.admin().command({ hello: 1 }).then((hello) => (
      Boolean(hello.logicalSessionTimeoutMinutes && (hello.setName || hello.msg === 'isdbgrid'))
    ));
  }

  return transactionSupportPromise;
};

const getProductsForOrder = async (items, userId, session) => {
  let query = Product.find({
    _id: { $in: items.map((item) => item.productId) },
    createdBy: userId
  });

  if (session) {
    query = query.session(session);
  }

  const products = await query;
  if (products.length !== items.length) {
    throw makeError('One or more products were not found or are unavailable to your account.', 404);
  }

  return new Map(products.map((product) => [product._id.toString(), product]));
};

const buildOrderItems = (items, productsById) => {
  let totalCents = 0;
  const orderItems = items.map(({ productId, quantity }) => {
    const product = productsById.get(productId);
    const unitPriceCents = Math.round((product.price + Number.EPSILON) * 100);
    const subtotalCents = unitPriceCents * quantity;

    if (!Number.isSafeInteger(unitPriceCents) || !Number.isSafeInteger(subtotalCents)) {
      throw makeError('Product price or order total exceeds the supported amount.', 400);
    }

    totalCents += subtotalCents;
    if (!Number.isSafeInteger(totalCents)) {
      throw makeError('Order total exceeds the supported amount.', 400);
    }

    return {
      product: product._id,
      productName: product.productName,
      sku: product.sku,
      quantity,
      unitPrice: unitPriceCents / 100,
      subtotal: subtotalCents / 100
    };
  });

  return { orderItems, totalAmount: totalCents / 100 };
};

const makeOrderDocument = (items, userId, productsById) => {
  const { orderItems, totalAmount } = buildOrderItems(items, productsById);

  return {
    orderNumber: `ORD-${Date.now()}-${randomBytes(6).toString('hex').toUpperCase()}`,
    user: userId,
    items: orderItems,
    totalAmount,
    status: 'pending',
    stockRestored: false
  };
};

const decrementStock = async (items, userId, session) => {
  const decrementedItems = [];

  for (const item of items) {
    const options = session ? { session } : {};
    const result = await Product.updateOne(
      {
        _id: item.productId,
        createdBy: userId,
        quantity: { $gte: item.quantity }
      },
      { $inc: { quantity: -item.quantity } },
      options
    );

    if (result.modifiedCount !== 1) {
      throw makeError('Insufficient stock for one or more products.', 409);
    }

    decrementedItems.push(item);
  }

  return decrementedItems;
};

const restoreStock = async (orderItems, userId, session, onProductRestored) => {
  const quantitiesByProduct = new Map();
  for (const item of orderItems) {
    const productId = item.product.toString();
    const quantity = (quantitiesByProduct.get(productId) ?? 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) {
      throw makeError('Order quantity exceeds the supported inventory amount.', 409);
    }
    quantitiesByProduct.set(productId, quantity);
  }

  for (const [productId, quantity] of quantitiesByProduct) {
    const options = session ? { session } : {};
    const result = await Product.updateOne(
      { _id: productId, createdBy: userId },
      { $inc: { quantity } },
      options
    );

    if (result.modifiedCount !== 1) {
      throw makeError('A product could not be found while restoring order stock.', 409);
    }

    onProductRestored?.({ productId, quantity });
  }

  return [...quantitiesByProduct].map(([productId, quantity]) => ({ productId, quantity }));
};

const compensateStock = async (items, userId, direction) => {
  const failures = [];

  for (const item of [...items].reverse()) {
    try {
      const filter = { _id: item.productId, createdBy: userId };
      if (direction < 0) {
        filter.quantity = { $gte: item.quantity };
      }

      const result = await Product.updateOne(
        filter,
        { $inc: { quantity: direction * item.quantity } }
      );

      if (result.modifiedCount !== 1) {
        throw new Error('Compensating stock update matched no product.');
      }
    } catch (error) {
      failures.push({ productId: item.productId, message: error.message });
    }
  }

  return failures;
};

const createOrderWithTransaction = async (items, userId) => {
  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const productsById = await getProductsForOrder(items, userId, session);
      const orderDocument = makeOrderDocument(items, userId, productsById);

      await decrementStock(items, userId, session);
      [createdOrder] = await Order.create([orderDocument], { session });
    });

    return createdOrder;
  } finally {
    await session.endSession();
  }
};

const createOrderWithCompensation = async (items, userId) => {
  const productsById = await getProductsForOrder(items, userId);
  const orderDocument = makeOrderDocument(items, userId, productsById);
  const decrementedItems = [];

  try {
    for (const item of items) {
      const result = await Product.updateOne(
        {
          _id: item.productId,
          createdBy: userId,
          quantity: { $gte: item.quantity }
        },
        { $inc: { quantity: -item.quantity } }
      );

      if (result.modifiedCount !== 1) {
        throw makeError('Insufficient stock for one or more products.', 409);
      }

      decrementedItems.push(item);
    }

    return await Order.create(orderDocument);
  } catch (error) {
    const rollbackFailures = await compensateStock(decrementedItems, userId, 1);
    if (rollbackFailures.length > 0) {
      console.error('Critical: order creation stock rollback was incomplete.', rollbackFailures);
      throw makeError('Order creation failed and inventory rollback needs attention.', 500);
    }

    throw error;
  }
};

export const createOrder = async (items, userId) => {
  if (await transactionSupport()) {
    return createOrderWithTransaction(items, userId);
  }

  return createOrderWithCompensation(items, userId);
};

const getOrder = async (orderId, userId, session) => {
  let query = Order.findOne({ _id: orderId, user: userId }).select('+stockRestored');
  if (session) {
    query = query.session(session);
  }

  const order = await query;
  if (!order) {
    throw makeError('Order not found.', 404);
  }

  return order;
};

const validateStatusTransition = (order, newStatus) => {
  if (newStatus === order.status) {
    if (newStatus === 'cancelled' && !order.stockRestored) {
      throw makeError('Order cancellation stock restoration is incomplete.', 409);
    }
    return;
  }

  if (!allowedTransitions[order.status]?.includes(newStatus)) {
    throw makeError(`Cannot change order status from ${order.status} to ${newStatus}.`, 409);
  }
};

const updateStatusWithTransaction = async (orderId, userId, newStatus) => {
  const session = await mongoose.startSession();
  let updatedOrder;

  try {
    await session.withTransaction(async () => {
      const order = await getOrder(orderId, userId, session);
      validateStatusTransition(order, newStatus);

      if (order.status === newStatus) {
        updatedOrder = order;
        return;
      }

      if (newStatus === 'cancelled') {
        await restoreStock(order.items, userId, session);
        order.stockRestored = true;
      }

      order.status = newStatus;
      await order.save({ session });
      updatedOrder = order;
    });

    return updatedOrder;
  } finally {
    await session.endSession();
  }
};

const updateStatusWithCompensation = async (orderId, userId, newStatus) => {
  const order = await getOrder(orderId, userId);
  validateStatusTransition(order, newStatus);

  if (order.status === newStatus) {
    return order;
  }

  if (newStatus !== 'cancelled') {
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: orderId, user: userId, status: order.status },
      { $set: { status: newStatus } },
      { new: true, runValidators: true }
    );
    if (!updatedOrder) {
      throw makeError('Order status changed concurrently. Reload the order and retry.', 409);
    }
    return updatedOrder;
  }

  const claimedOrder = await Order.findOneAndUpdate(
    { _id: orderId, user: userId, status: order.status, stockRestored: false },
    { $set: { status: 'cancelled', stockRestored: false } },
    { new: true, runValidators: true }
  ).select('+stockRestored');

  if (!claimedOrder) {
    throw makeError('Order status changed concurrently. Reload the order and retry.', 409);
  }

  let restoredItems = [];
  try {
    await restoreStock(claimedOrder.items, userId, undefined, (item) => {
      restoredItems.push(item);
    });

    const completedOrder = await Order.findOneAndUpdate(
      { _id: orderId, user: userId, status: 'cancelled', stockRestored: false },
      { $set: { stockRestored: true } },
      { new: true, runValidators: true }
    ).select('+stockRestored');

    if (!completedOrder) {
      throw makeError('Could not finalize order stock restoration.', 500);
    }

    return completedOrder;
  } catch (error) {
    const rollbackFailures = await compensateStock(restoredItems, userId, -1);
    if (rollbackFailures.length > 0) {
      console.error('Critical: cancellation stock rollback was incomplete.', rollbackFailures);
      throw makeError('Order cancellation inventory rollback needs attention.', 500);
    }

    const revertedOrder = await Order.findOneAndUpdate(
      { _id: orderId, user: userId, status: 'cancelled', stockRestored: false },
      { $set: { status: order.status } },
      { new: true }
    );

    if (!revertedOrder) {
      console.error('Critical: failed to restore the previous order status after cancellation failure.');
      throw makeError('Order cancellation failed and needs attention.', 500);
    }

    throw error;
  }
};

export const updateOrderStatus = async (orderId, userId, newStatus) => {
  if (await transactionSupport()) {
    return updateStatusWithTransaction(orderId, userId, newStatus);
  }

  return updateStatusWithCompensation(orderId, userId, newStatus);
};
