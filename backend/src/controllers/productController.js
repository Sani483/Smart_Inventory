import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

const editableFields = new Set([
  'productName',
  'description',
  'sku',
  'category',
  'price',
  'quantity',
  'lowStockThreshold'
]);

const validIdPattern = /^[a-f\d]{24}$/i;

const sendBadRequest = (response, message) =>
  response.status(400).json({ status: 'error', message });

const getProductValues = (body, { partial = false } = {}) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const keys = Object.keys(body);
  const unknownFields = keys.filter((key) => !editableFields.has(key));
  if (unknownFields.length > 0) {
    return { error: `Unsupported product field: ${unknownFields[0]}.` };
  }

  if (partial && keys.length === 0) {
    return { error: 'At least one product field must be provided.' };
  }

  const requiredFields = ['productName', 'sku', 'category', 'price', 'quantity'];
  if (!partial) {
    const missingField = requiredFields.find((field) => !Object.hasOwn(body, field));
    if (missingField) {
      return { error: `${missingField} is required.` };
    }
  }

  const values = {};
  for (const key of keys) {
    const value = body[key];

    if (key === 'productName' || key === 'category' || key === 'sku') {
      if (typeof value !== 'string' || !value.trim()) {
        return { error: `${key} must be a non-empty string.` };
      }

      values[key] = key === 'sku' ? value.trim().toUpperCase() : value.trim();
      continue;
    }

    if (key === 'description') {
      if (typeof value !== 'string') {
        return { error: 'description must be a string.' };
      }

      values.description = value.trim();
      continue;
    }

    if (key === 'price') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        return { error: 'price must be a non-negative number.' };
      }

      values.price = value;
      continue;
    }

    if (key === 'quantity' || key === 'lowStockThreshold') {
      if (!Number.isSafeInteger(value) || value < 0) {
        return { error: `${key} must be a non-negative integer.` };
      }

      values[key] = value;
    }
  }

  if (!partial) {
    values.description = values.description ?? '';
    values.lowStockThreshold = values.lowStockThreshold ?? 5;
  }

  return { values };
};

const findOwnedProduct = async (id, userId) => {
  if (!validIdPattern.test(id) || !mongoose.isValidObjectId(id)) {
    return { error: 'Invalid product ID.', status: 400 };
  }

  const product = await Product.findOne({ _id: id, createdBy: userId });
  if (!product) {
    return { error: 'Product not found.', status: 404 };
  }

  return { product };
};

export const createProduct = async (request, response) => {
  const { values, error } = getProductValues(request.body);
  if (error) {
    return sendBadRequest(response, error);
  }

  const existingProduct = await Product.exists({ sku: values.sku });
  if (existingProduct) {
    return response.status(409).json({ status: 'error', message: 'SKU is already in use.' });
  }

  const product = await Product.create({ ...values, createdBy: request.user.id });
  return response.status(201).json({ product });
};

export const listProducts = async (request, response) => {
  const filter = { createdBy: request.user.id };
  const { search, category } = request.query;

  if (search !== undefined) {
    if (typeof search !== 'string' || search.length > 100) {
      return sendBadRequest(response, 'search must be a string of 100 characters or fewer.');
    }

    const trimmedSearch = search.trim();
    if (trimmedSearch) {
      const escapedSearch = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchPattern = new RegExp(escapedSearch, 'i');
      filter.$or = [{ productName: searchPattern }, { sku: searchPattern }];
    }
  }

  if (category !== undefined) {
    if (typeof category !== 'string' || !category.trim() || category.length > 100) {
      return sendBadRequest(response, 'category must be a non-empty string of 100 characters or fewer.');
    }

    const escapedCategory = category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.category = new RegExp(`^${escapedCategory}$`, 'i');
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });
  return response.status(200).json({ products });
};

export const getProduct = async (request, response) => {
  const result = await findOwnedProduct(request.params.id, request.user.id);
  if (result.error) {
    return response.status(result.status).json({ status: 'error', message: result.error });
  }

  return response.status(200).json({ product: result.product });
};

export const updateProduct = async (request, response) => {
  const { values, error } = getProductValues(request.body, { partial: true });
  if (error) {
    return sendBadRequest(response, error);
  }

  const result = await findOwnedProduct(request.params.id, request.user.id);
  if (result.error) {
    return response.status(result.status).json({ status: 'error', message: result.error });
  }

  if (values.sku && values.sku !== result.product.sku) {
    const existingProduct = await Product.exists({
      sku: values.sku,
      _id: { $ne: result.product._id }
    });
    if (existingProduct) {
      return response.status(409).json({ status: 'error', message: 'SKU is already in use.' });
    }
  }

  Object.assign(result.product, values);
  await result.product.save();

  return response.status(200).json({ product: result.product });
};

export const updateProductStock = async (request, response) => {
  if (
    !request.body ||
    typeof request.body !== 'object' ||
    Array.isArray(request.body) ||
    Object.keys(request.body).length !== 1 ||
    !Object.hasOwn(request.body, 'quantity') ||
    !Number.isSafeInteger(request.body.quantity) ||
    request.body.quantity < 0
  ) {
    return sendBadRequest(response, 'quantity must be a non-negative integer.');
  }

  const result = await findOwnedProduct(request.params.id, request.user.id);
  if (result.error) {
    return response.status(result.status).json({ status: 'error', message: result.error });
  }

  result.product.quantity = request.body.quantity;
  await result.product.save();

  return response.status(200).json({ product: result.product });
};

export const listLowStockProducts = async (request, response) => {
  const products = await Product.find({
    createdBy: request.user.id,
    $expr: { $lte: ['$quantity', '$lowStockThreshold'] }
  }).sort({ quantity: 1, productName: 1 });

  return response.status(200).json({ products });
};

export const deleteProduct = async (request, response) => {
  const result = await findOwnedProduct(request.params.id, request.user.id);
  if (result.error) {
    return response.status(result.status).json({ status: 'error', message: result.error });
  }

  const referencedOrder = await Order.exists({ 'items.product': result.product._id });
  if (referencedOrder) {
    return response.status(409).json({
      status: 'error',
      message: 'Product cannot be deleted because it is referenced by an order.'
    });
  }

  await result.product.deleteOne();
  return response.status(200).json({ message: 'Product deleted successfully.' });
};
