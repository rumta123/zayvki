export function notificationText(n) {
  const p = n.payload || {};
  switch (n.type) {
    case "COMMENT_ADDED":
      return `💬 Новый комментарий от ${p.authorName ?? "пользователя"} по заявке №${p.requestId}: ${p.subject ?? ""}`;
    case "REQUEST_ASSIGNED":
      return `✅ Вам назначена заявка №${p.requestId}`;

    case "STATUS_CHANGED":
      return `🔄 Статус заявки №${p.requestId} изменён: ${p.oldStatus} → ${p.newStatus}`;

    case "REQUEST_CREATED":
      return `🆕 Создана новая заявка №${p.requestId}`;

    default:
      return `🔔 ${n.type}`;
  }
}
