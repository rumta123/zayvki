import { apiRequest } from "../utils/api";

export const notificationService = {
  getMy: () => apiRequest("/notifications", "GET"),

  markAsRead: (id) => apiRequest(`/notifications/${id}/read`, "PATCH"),

  markAllAsRead: () => apiRequest("/notifications/read-all", "PATCH"),
};
