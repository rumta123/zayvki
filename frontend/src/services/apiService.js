import { API_URL, apiRequest } from "../utils/api";

// ============ ROLES ============
export const roleService = {
  getAll: () => apiRequest("/roles", "GET"), // GET /roles — должен возвращать [{ id, name }]
};

// ============ AUTH ============
export const authService = {
  login: (email, password) =>
    apiRequest("/auth/login", "POST", { email, password }),

  register: (email, password, fullName, phone, roleId) =>
    apiRequest("/auth/register", "POST", {
      email,
      password,
      fullName,
      phone,
      roleId, // ← добавлено
    }),
  updateUserRole: (userId, roleId) =>
    apiRequest(`/auth/users/${userId}/role`, "PATCH", { roleId }),
  getProfile: () => apiRequest("/auth/profile", "GET"),
  updateUserStatus: (id, isActive) =>
    apiRequest(`/auth/users/${id}/status`, "PATCH", { isActive }),
  getAllUsers: () => apiRequest("/auth/users", "GET"),

  updateUser: (id, data) => apiRequest(`/auth/update/${id}`, "PUT", data),

  deleteUser: (id) => apiRequest(`/auth/delete/${id}`, "DELETE"),
};

// ============ REQUESTS ============
export const requestsService = {
  getAll: () => apiRequest("/requests", "GET"),

  getById: (id) => apiRequest(`/requests/${id}`, "GET"),

  create: (data) => apiRequest("/requests", "POST", data),

  update: (id, data) => apiRequest(`/requests/${id}`, "PATCH", data),

  assign: (id, data) => apiRequest(`/requests/${id}/assign`, "PATCH", data),

  changeStatus: (id, statusId) =>
    apiRequest(`/requests/${id}`, "PATCH", { statusId }),

  close: (id, data) => apiRequest(`/requests/${id}/close`, "PATCH", data),

  delete: (id) => apiRequest(`/requests/${id}`, "DELETE"),
  // Для клиентов: только их заявки
  getMine: (userId) => apiRequest(`/requests/mine/${userId}`, "GET"),

  // Для сотрудников: только неназначенные
  getNew: () => apiRequest("/requests/new", "GET"),
};

// ============ COMMENTS ============
export const commentsService = {
  getByRequestId: (requestId) =>
    apiRequest(`/comments/request/${requestId}`, "GET"),

  create: (data) => apiRequest("/comments", "POST", data),

  delete: (id) => apiRequest(`/comments/${id}`, "DELETE"),
};

// ============ ATTACHMENTS ============
export const attachmentsService = {
  getByCommentId: (commentId) =>
    apiRequest(`/attachments/comment/${commentId}`, "GET"),

  create: (data) => apiRequest("/attachments", "POST", data),

  delete: (id) => apiRequest(`/attachments/${id}`, "DELETE"),
};
// ============ REQUEST STATUSES ============
export const requestStatusService = {
  getAll: () => apiRequest("/request-statuses", "GET"),

  getById: (id) => apiRequest(`/request-statuses/${id}`, "GET"),

  create: (name) => apiRequest("/request-statuses", "POST", { name }),

  update: (id, name) =>
    apiRequest(`/request-statuses/${id}`, "PATCH", { name }),

  delete: (id) => apiRequest(`/request-statuses/${id}`, "DELETE"),
};

// ============ REQUEST PRIORITIES ============
export const requestPriorityService = {
  getAll: () => apiRequest("/request-priorities", "GET"),

  getById: (id) => apiRequest(`/request-priorities/${id}`, "GET"),

  create: (name) => apiRequest("/request-priorities", "POST", { name }),

  update: (id, name) =>
    apiRequest(`/request-priorities/${id}`, "PATCH", { name }),

  delete: (id) => apiRequest(`/request-priorities/${id}`, "DELETE"),
};

// ============ AUDIT LOGS ============
export const auditLogsService = {
  getAll: () => apiRequest("/audit-log"),
  getByUser: (userId) => apiRequest(`/audit-log/user/${userId}`),
};