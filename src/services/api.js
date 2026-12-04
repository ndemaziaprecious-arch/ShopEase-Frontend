const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/$/, '');

const TOKEN_KEY = 'shopease_access_token';
const REFRESH_KEY = 'shopease_refresh_token';
const USER_KEY = 'shopease_user';

// ============================================
// AUTHENTICATION EVENT
// ============================================

function publishAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('shopease-auth-change'));
  }
}

// ============================================
// TOKEN STORAGE
// ============================================

export const tokenStore = {

  get: () => localStorage.getItem(TOKEN_KEY),

  refresh: () => localStorage.getItem(REFRESH_KEY),

  set(access, refresh, user) {

    if (access) {
      localStorage.setItem(TOKEN_KEY, access);
    }

    if (refresh) {
      localStorage.setItem(REFRESH_KEY, refresh);
    }

    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    publishAuthChange();
  },

  user() {

    try {
      return JSON.parse(
        localStorage.getItem(USER_KEY) || 'null'
      );

    } catch {
      return null;
    }
  },

  clear() {

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);

    publishAuthChange();
  },
};

// ============================================
// RESPONSE HANDLING
// ============================================

async function parseResponse(response) {

  if (response.status === 204) {
    return null;
  }

  const contentType =
    response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

function extractMessage(data, status) {

  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (data?.message) {
    return data.message;
  }

  if (data?.detail) {
    return data.detail;
  }

  if (data?.error) {
    return data.error;
  }

  if (Array.isArray(data?.errors)) {
    return data.errors.join(', ');
  }

  if (data?.validationErrors) {
    return Object.values(data.validationErrors).join(', ');
  }

  return `Request failed (${status}).`;
}

// ============================================
// REFRESH REQUEST COORDINATION
// ============================================

let refreshPromise = null;

// ============================================
// AUTHENTICATION ENDPOINTS THAT MUST NOT REFRESH
// ============================================

function shouldSkipRefresh(path) {

  const endpoint = path.split('?')[0].replace(/\/$/, '');

  const excludedEndpoints = [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/send-verification-code',
    '/auth/verify-email',
  ];

  return excludedEndpoints.includes(endpoint);
}

// ============================================
// TOKEN REFRESH
// ============================================

function refreshAccessToken() {

  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = tokenStore.refresh();

  if (!refreshToken) {
    return Promise.resolve(false);
  }

  refreshPromise = (async () => {

    try {

      const response = await fetch(
        `${API_BASE_URL}/auth/refresh`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          body: JSON.stringify({
            refreshToken,
          }),
        }
      );

      if (!response.ok) {

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          tokenStore.clear();
        }

        return false;
      }

      let data;

      try {

        data = await response.json();

      } catch {

        tokenStore.clear();

        return false;
      }

      if (
        !data ||
        !data.accessToken ||
        !data.refreshToken
      ) {

        tokenStore.clear();

        return false;
      }

      if (tokenStore.refresh() !== refreshToken) {

        return Boolean(
          tokenStore.get() &&
          tokenStore.refresh()
        );
      }

      tokenStore.set(
        data.accessToken,
        data.refreshToken,
        data.user
      );

      return true;

    } catch {

      return false;

    } finally {

      refreshPromise = null;

    }

  })();

  return refreshPromise;
}

// ============================================
// MAIN API REQUEST FUNCTION
// ============================================

export async function request(
  path,
  options = {},
  retried = false
) {

  const {
    skipAuth = false,
    ...fetchOptions
  } = options;

  const headers = new Headers(
    fetchOptions.headers || {}
  );

  if (
    fetchOptions.body !== undefined &&
    !(fetchOptions.body instanceof FormData)
  ) {

    headers.set(
      'Content-Type',
      'application/json'
    );
  }

  const token = skipAuth
    ? null
    : tokenStore.get();

  if (token) {

    headers.set(
      'Authorization',
      `Bearer ${token}`
    );
  }

  let response;

  try {

    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...fetchOptions,
        headers,
      }
    );

  } catch {

    throw new Error(
      'Cannot reach ShopEase API. Check that the Spring Boot backend is running and the API URL is correct.'
    );
  }

  // ============================================
  // AUTOMATIC TOKEN REFRESH
  // ============================================

  if (
    response.status === 401 &&
    !retried &&
    !skipAuth &&
    tokenStore.refresh() &&
    !shouldSkipRefresh(path)
  ) {

    const refreshed = await refreshAccessToken();

    if (refreshed) {

      return request(
        path,
        options,
        true
      );
    }
  }

  // ============================================
  // PROCESS RESPONSE
  // ============================================

  const data = await parseResponse(response);

  if (!response.ok) {

    throw new Error(
      extractMessage(data, response.status)
    );
  }

  return data;
}

// ============================================
// SHARED HELPERS
// ============================================

const json = (method, body, extra = {}) => ({
  method,
  body: JSON.stringify(body),
  ...extra,
});

const createIdempotencyKey = () =>
  globalThis.crypto?.randomUUID?.() ||
  `shopease-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const idempotencyHeaders = () => ({
  headers: {
    'Idempotency-Key': createIdempotencyKey(),
  },
});

// ============================================
// AUTHENTICATION API
// ============================================

export const authApi = {

  register: (payload) =>
    request(
      '/auth/register',
      json('POST', payload)
    ),

  login: async (payload) => {

    const result = await request(
      '/auth/login',
      json('POST', payload)
    );

    tokenStore.set(
      result.accessToken,
      result.refreshToken,
      result.user
    );

    return result;
  },

  me: () =>
    request('/auth/me'),

  logout: () => {

    const refreshToken = tokenStore.refresh();

    tokenStore.clear();

    if (refreshToken) {

      fetch(`${API_BASE_URL}/auth/logout`, {

        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          refreshToken,
        }),

      }).catch(() => {});
    }
  },

  requestPasswordReset: (email) =>
    request(
      '/auth/forgot-password',
      {
        ...json('POST', { email }),
        skipAuth: true,
      }
    ),

  resetPassword: (payload) =>
    request(
      '/auth/reset-password',
      {
        ...json('POST', payload),
        skipAuth: true,
      }
    ),

  sendVerificationCode: (email) =>
    request(
      '/auth/send-verification-code',
      json('POST', { email })
    ),

  verifyEmail: (payload) =>
    request(
      '/auth/verify-email',
      json('POST', payload)
    ),
};

// ============================================
// PRODUCTS API
// ============================================

export const productsApi = {

  list: (params = {}) =>
    request(
      `/products?${new URLSearchParams(
        Object.entries(params).filter(
          ([, value]) =>
            value !== '' &&
            value !== undefined &&
            value !== null
        )
      )}`
    ),

  get: (id) =>
    request(`/products/${id}`),

  categories: () =>
    request('/product-categories'),

  images: (id) =>
    request(`/products/${id}/images`),

  reviews: (id) =>
    request(`/products/${id}/reviews`),

  createReview: (id, orderId, payload) =>
    request(
      `/products/${id}/reviews?orderId=${encodeURIComponent(orderId)}`,
      json('POST', payload)
    ),
};

// ============================================
// CART API
// ============================================

export const cartApi = {

  get: () =>
    request('/cart'),

  add: (productId, quantity) =>
    request(
      '/cart/items',
      json('POST', { productId, quantity })
    ),

  update: (itemId, quantity) =>
    request(
      `/cart/items/${itemId}`,
      json('PATCH', { quantity })
    ),

  remove: (itemId) =>
    request(
      `/cart/items/${itemId}`,
      {
        method: 'DELETE',
      }
    ),

  clear: () =>
    request(
      '/cart',
      {
        method: 'DELETE',
      }
    ),
};

// ============================================
// ORDERS API
// ============================================

export const ordersApi = {

  checkout: (payload) =>
    request(
      '/orders/checkout',
      json('POST', payload)
    ),

  list: () =>
    request('/orders'),

  get: (id) =>
    request(`/orders/${id}`),

  history: (id) =>
    request(`/orders/${id}/history`),

  cancel: (id) =>
    request(
      `/orders/${id}/cancel`,
      {
        method: 'POST',
      }
    ),

  startMtnPayment: (id, phoneNumber) =>
    request(
      `/orders/${id}/payment`,
      json(
        'POST',
        { phoneNumber },
        idempotencyHeaders()
      )
    ),

  paymentStatus: (id) =>
    request(`/orders/${id}/payment`),

  delivery: (id) =>
    request(`/orders/${id}/delivery`),

  returns: () =>
    request('/returns'),

  requestReturn: (id, payload) =>
    request(
      `/orders/${id}/returns`,
      json('POST', payload)
    ),
};

// ============================================
// INVENTORY API
// ============================================

export const inventoryApi = {

  sellerList: () =>
    request('/seller/inventory'),

  sellerGet: (id) =>
    request(`/seller/inventory/${id}`),

  sellerUpdate: (id, payload) =>
    request(
      `/seller/inventory/${id}`,
      json('PUT', payload)
    ),

  adminLowStock: () =>
    request('/admin/inventory/low-stock'),

  adminGet: (id) =>
    request(`/admin/inventory/${id}`),

  adminUpdate: (id, payload) =>
    request(
      `/admin/inventory/${id}`,
      json('PUT', payload)
    ),
};

// ============================================
// SELLER API
// ============================================

export const sellerApi = {

  dashboard: () =>
    request('/seller/dashboard/summary'),

  orders: () =>
    request('/seller/orders'),

  updateFulfillment: (id, status) =>
    request(
      `/seller/orders/${id}/fulfillment`,
      json('PATCH', { status })
    ),

  products: (params = {}) =>
    request(
      `/seller/products?${new URLSearchParams(params)}`
    ),

  productsByStatus: (status, params = {}) =>
    request(
      `/seller/products/status/${encodeURIComponent(status)}?${new URLSearchParams(params)}`
    ),

  getProduct: (id) =>
    request(`/seller/products/${id}`),

  createProduct: (payload) =>
    request(
      '/seller/products',
      json('POST', payload)
    ),

  updateProduct: (id, payload) =>
    request(
      `/seller/products/${id}`,
      json('PUT', payload)
    ),

  archiveProduct: (id) =>
    request(
      `/seller/products/${id}/archive`,
      {
        method: 'PATCH',
      }
    ),

  uploadProductImage: (id, file) => {

    const body = new FormData();

    body.append('file', file);

    return request(
      `/seller/products/${id}/images`,
      {
        method: 'POST',
        body,
      }
    );
  },
};

// ============================================
// SELLER ACCOUNT API
// ============================================

export const sellerAccountApi = {

  apply: (payload) =>
    request(
      '/sellers/applications',
      json('POST', payload)
    ),

  // Retrieve the authenticated user's latest seller application.
  myApplication: () =>
    request('/sellers/applications/me'),

  plans: () =>
    request('/seller-subscription-plans'),

  selectPlan: (planId) =>
    request(
      '/seller-subscriptions',
      json('POST', { planId })
    ),

  subscription: () =>
    request('/seller-subscriptions/current'),

  subscriptionHistory: () =>
    request('/seller-subscriptions/history'),
};

// ============================================
// SUBSCRIPTION PAYMENT API
// ============================================

export const subscriptionPaymentApi = {

  create: (payload) =>
    request(
      '/payments',
      json(
        'POST',
        payload,
        idempotencyHeaders()
      )
    ),

  status: (reference) =>
    request(
      `/payments/${encodeURIComponent(reference)}`
    ),
};

// ============================================
// SELLER ADMIN API
// ============================================

export const sellerAdminApi = {

  applications: (status) =>
    request(
      status
        ? `/admin/sellers/applications/status?status=${encodeURIComponent(status)}`
        : '/admin/sellers/applications'
    ),

  reviewApplication: (sellerId, payload) =>
    request(
      `/admin/sellers/applications/${sellerId}/review`,
      json('PATCH', payload)
    ),
};

// ============================================
// PRODUCT IMAGES API
// ============================================

export const productImagesApi = {

  list: (id) =>
    request(`/products/${id}/images`),

  listAdmin: (id) =>
    request(`/admin/products/${id}/images`),

  uploadSeller: (id, file) =>
    sellerApi.uploadProductImage(id, file),

  uploadAdmin: (id, file) => {

    const body = new FormData();

    body.append('file', file);

    return request(
      `/admin/products/${id}/images`,
      {
        method: 'POST',
        body,
      }
    );
  },
};

// ============================================
// ADMIN API
// ============================================

export const adminApi = {

  dashboard: () =>
    request('/admin/dashboard/summary'),

  orders: () =>
    request('/admin/orders'),

  updateOrder: (id, status, note = '') =>
    request(
      `/admin/orders/${id}/status`,
      json('PATCH', { status, note })
    ),

  pendingSellerProducts: (params = {}) =>
    request(
      `/admin/seller-products/pending?${new URLSearchParams(params)}`
    ),

  approveSellerProduct: (id) =>
    request(
      `/admin/seller-products/${id}/approve`,
      {
        method: 'PATCH',
      }
    ),

  rejectSellerProduct: (id, reason) =>
    request(
      `/admin/seller-products/${id}/reject`,
      json('PATCH', { reason })
    ),

  createDelivery: (orderId, carrier, note = '') =>
    request(
      `/admin/deliveries/${orderId}?${new URLSearchParams({
        carrier,
        note,
      })}`,
      {
        method: 'POST',
      }
    ),

  delivery: (id) =>
    request(`/admin/deliveries/${id}`),

  updateDelivery: (id, payload) =>
    request(
      `/admin/deliveries/${id}`,
      json('PATCH', payload)
    ),

  returns: () =>
    request('/admin/returns'),

  reviewReturn: (id, payload) =>
    request(
      `/admin/returns/${id}/review`,
      json('PATCH', payload)
    ),

  completeRefund: (id, reference) =>
    request(
      `/admin/returns/${id}/complete-refund`,
      json('PATCH', { reference })
    ),

  pendingReviews: () =>
    request('/admin/reviews/pending'),

  moderateReview: (id, payload) =>
    request(
      `/admin/reviews/${id}`,
      json('PATCH', payload)
    ),

  lowStock: () =>
    request('/admin/inventory/low-stock'),

  reconcilePayment: (id) =>
    request(
      `/admin/payments/${id}/reconcile`,
      {
        method: 'POST',
      }
    ),
};

// ============================================
// ADMIN CATEGORY API
// ============================================

export const adminCategoryApi = {

  create: (payload) =>
    request(
      '/admin/product-categories',
      json('POST', payload)
    ),

  update: (id, payload) =>
    request(
      `/admin/product-categories/${id}`,
      json('PUT', payload)
    ),

  activate: (id) =>
    request(
      `/admin/product-categories/${id}/activate`,
      {
        method: 'PATCH',
      }
    ),

  deactivate: (id) =>
    request(
      `/admin/product-categories/${id}`,
      {
        method: 'DELETE',
      }
    ),
};

// ============================================
// ADMIN PRODUCT API
// ============================================

export const adminProductApi = {

  list: (params = {}) =>
    request(
      `/admin/products?${new URLSearchParams(
        Object.entries(params).filter(
          ([, value]) =>
            value !== '' &&
            value !== undefined &&
            value !== null
        )
      )}`
    ),

  create: (payload) =>
    request(
      '/admin/products',
      json('POST', payload)
    ),

  update: (id, payload) =>
    request(
      `/admin/products/${id}`,
      json('PUT', payload)
    ),

  activate: (id) =>
    request(
      `/admin/products/${id}/activate`,
      {
        method: 'PATCH',
      }
    ),

  archive: (id) =>
    request(
      `/admin/products/${id}/archive`,
      {
        method: 'PATCH',
      }
    ),
};

// ============================================
// NOTIFICATIONS API
// ============================================

export const notificationsApi = {

  list: () =>
    request('/notifications'),

  unreadCount: () =>
    request('/notifications/unread-count'),

  markRead: (id) =>
    request(
      `/notifications/${id}/read`,
      {
        method: 'PATCH',
      }
    ),

  markAllRead: () =>
    request(
      '/notifications/read-all',
      {
        method: 'PATCH',
      }
    ),
};

// ============================================
// EXPORT API BASE URL
// ============================================

export { API_BASE_URL };