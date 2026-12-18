import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { createOrder, updateOrderStatus } from '../services/orderService.js';

const validIdPattern = /^[a-f\d]{24}$/i;
const allowedStatuses = ['pending', 'processing', 'completed', 'cancelled'];

const sendBadRequest = (response, message) =>
  response.status(400).json({ status: 'error', message });

const validObjectId = (id) => validIdPattern.test(id) && mongoose.isValidObjectId(id);

const toPublicOrder = (order) => {
  const result = order.toObject ? order.toObject() : order;
  delete result.stockRestored;
  delete result.__v;
  return result;
};

export const create = async (request, response) => {
  const body = request.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendBadRequest(response, 'Request body must be a JSON object.');
  }

  if (Object.keys(body).some((key) => key !== 'items')) {
    return sendBadRequest(response, 'Only the items field may be provided.');
  }

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
    return sendBadRequest(response, 'items must contain between 1 and 100 products.');
  }

  const quantitiesByProduct = new Map();
  for (const item of body.items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return sendBadRequest(response, 'Each order item must be an object.');
    }

    if (Object.keys(item).some((key) => !['productId', 'quantity'].includes(key))) {
      return sendBadRequest(response, 'Order items may contain only productId and quantity.');
    }

    const { productId, quantity } = item;
    if (typeof productId !== 'string' || !validObjectId(productId)) {
      return sendBadRequest(response, 'Each productId must be a valid MongoDB ID.');
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return sendBadRequest(response, 'Each quantity must be a positive safe integer.');
    }

    const normalizedId = new mongoose.Types.ObjectId(productId).toString();
    const combinedQuantity = (quantitiesByProduct.get(normalizedId) ?? 0) + quantity;
    if (!Number.isSafeInteger(combinedQuantity)) {
      return sendBadRequest(response, 'Combined product quantity exceeds the supported amount.');
    }
    quantitiesByProduct.set(normalizedId, combinedQuantity);
  }

  const items = [...quantitiesByProduct].map(([productId, quantity]) => ({ productId, quantity }));
  const order = await createOrder(items, request.user.id);

  return response.status(201).json({ order: toPublicOrder(order) });
};

export const list = async (request, response) => {
  const filter = { user: request.user.id };
  const { status } = request.query;

  if (status !== undefined) {
    if (typeof status !== 'string' || !allowedStatuses.includes(status)) {
      return sendBadRequest(response, 'status must be pending, processing, completed, or cancelled.');
    }
    filter.status = status;
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 });
  return response.status(200).json({ orders: orders.map(toPublicOrder) });
};

export const getById = async (request, response) => {
  if (!validObjectId(request.params.id)) {
    return sendBadRequest(response, 'Invalid order ID.');
  }

  const order = await Order.findOne({
    _id: request.params.id,
    user: request.user.id
  });

  if (!order) {
    return response.status(404).json({ status: 'error', message: 'Order not found.' });
  }

  return response.status(200).json({ order: toPublicOrder(order) });
};

export const changeStatus = async (request, response) => {
  if (
    !request.body ||
    typeof request.body !== 'object' ||
    Array.isArray(request.body) ||
    Object.keys(request.body).length !== 1 ||
    typeof request.body.status !== 'string' ||
    !allowedStatuses.includes(request.body.status)
  ) {
    return sendBadRequest(response, 'Provide one valid order status.');
  }

  if (!validObjectId(request.params.id)) {
    return sendBadRequest(response, 'Invalid order ID.');
  }

  const order = await updateOrderStatus(
    request.params.id,
    request.user.id,
    request.body.status
  );

  return response.status(200).json({ order: toPublicOrder(order) });
};

export const deleteOrder = async (request, response) => {
  if (!validObjectId(request.params.id)) {
    return sendBadRequest(response, 'Invalid order ID.');
  }

  const order = await Order.findOne({
    _id: request.params.id,
    user: request.user.id
  }).select('_id');

  if (!order) {
    return response.status(404).json({ status: 'error', message: 'Order not found.' });
  }

  return response.status(405).json({
    status: 'error',
    message: 'Orders are retained as history and cannot be deleted.'
  });
};
