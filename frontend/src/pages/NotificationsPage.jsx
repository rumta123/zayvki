import { useEffect, useState } from "react";
import { notificationService } from "../services/notificationService";
import { formatDate } from "../utils/formatDate";
import { notificationText } from "../utils/notificationText";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    notificationService.getMy().then(setNotifications);
  }, []);

  const markAsRead = async (id) => {
    await notificationService.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    );
  };

  const openRequestFromNotification = async (n) => {
    const requestId = n?.payload?.requestId;
    if (requestId) {
      localStorage.setItem("openRequestId", String(requestId));
      localStorage.setItem("openRequestFromNotifications", "1");
    }
    if (!n.is_read) await markAsRead(n.id);
    // переключение секции сделаем через Dashboard (см. ниже)
  };

  return (
    <div>
      <h2>Мои уведомления</h2>

      {notifications.map((n) => (
        <div
          key={n.id}
          onClick={() => openRequestFromNotification(n)}
          style={{
            padding: 10,
            marginBottom: 8,
            border: "1px solid #ccc",
            background: n.is_read ? "#fff" : "#eef",
            cursor: "pointer",
          }}
        >
          <b>{notificationText(n)}</b>
          <div>{formatDate(n.created_at)}</div>
        </div>
      ))}
    </div>
  );
}
