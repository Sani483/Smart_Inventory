const errorHandler = (error, request, response, next) => {
  let statusCode = error.statusCode || error.status || 500;
  let message = statusCode === 500 ? 'Internal server error' : error.message;

  if (error.code === 11000) {
    statusCode = 409;
    if (error.keyPattern?.email) {
      message = 'Email is already registered.';
    } else if (error.keyPattern?.sku) {
      message = 'SKU is already in use.';
    } else if (error.keyPattern?.orderNumber) {
      message = 'Order number is already in use.';
    } else {
      message = 'A record with this value already exists.';
    }
  } else if (error.name === 'ValidationError' || error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request validation failed.';
  }

  response.status(statusCode).json({
    status: 'error',
    message
  });
};

export default errorHandler;
