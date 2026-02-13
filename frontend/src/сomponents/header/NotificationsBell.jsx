import { useEffect, useRef, useState } from "react";
import { notificationService } from "../../services/notificationService";
import { socket } from "../../services/socket"; // ✅ Импорт сокета
import { formatDate } from "../../utils/formatDate";
import { notificationText } from "../../utils/notificationText";

export default function NotificationsBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const loadNotifications = async () => {
    try {
      const data = await notificationService.getMy();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load notifications:", e);
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadNotifications();

    // ✅ Исправлено: notification.created вместо notification:new
    const onNew = (notification) => {
      console.log("🔔 NEW NOTIFICATION RECEIVED:", notification);

      if (!notification || !notification.id) {
        console.warn("Invalid notification:", notification);
        return;
      }

      // Проверяем, нет ли уже такого уведомления
      setNotifications((prev) => {
        const exists = prev.some(
          (n) => String(n.id) === String(notification.id),
        );
        if (exists) {
          console.log("Notification already exists, skipping");
          return prev;
        }
        return [notification, ...prev];
      });
    };

    socket.on("notification.created", onNew);

    return () => {
      console.log("🧹 Cleaning up socket listener");
      socket.off("notification.created", onNew);
    };
  }, []);

  // ✅ Добавляем дебаг для проверки состояния сокета
  useEffect(() => {
    const timer = setInterval(() => {
      console.log("🔍 Socket status:", {
        connected: socket.connected,
        id: socket.id,
        userId: localStorage.getItem("userId"),
      });
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // закрытие по клику вне попапа
  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (!open) return;
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  const markAsReadLocal = (id) => {
    setNotifications((prev) =>
      prev.map((n) =>
        String(n.id) === String(id) ? { ...n, is_read: true } : n,
      ),
    );
  };

  const markAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      markAsReadLocal(id);
    } catch (e) {
      console.error("Failed to mark as read:", e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setOpen(false);
    } catch (e) {
      console.error("Failed to mark all as read:", e);
    }
  };

  const openRequestFromNotification = async (n) => {
    try {
      const requestId = n?.payload?.requestId;

      if (!n?.is_read) {
        // оптимистично обновим UI сразу
        markAsReadLocal(n.id);
        await notificationService.markAsRead(n.id);
      }

      if (requestId) {
        localStorage.setItem("openRequestId", String(requestId));
        localStorage.setItem("openRequestFromNotifications", "1");
      }

      setOpen(false);
    } catch (e) {
      console.error("Failed to open notification:", e);
    }
  };

  const iconFor = (n) => {
    const type = String(n?.type || "").toUpperCase();
    if (type === "COMMENT_ADDED") return "💬";
    if (type === "STATUS_CHANGED") return "🔄";
    if (type === "REQUEST_ASSIGNED") return "✅";
    if (type === "REQUEST_CREATED") return "🆕";
    return "🔔";
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="relative rounded-lg bg-blue-600 text-white shadow-md hover:bg-blue-700"
      >
        <span className="text-lg">🔔</span>

        {unreadCount > 0 && (
          <span className="ml-2 inline-flex items-center justify-center rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-[110%] z-[1000] w-[380px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-3 py-2">
            <div className="font-extrabold text-gray-900">Уведомления</div>

            {/* {unreadCount > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  markAllAsRead(); // ✅ без перезагрузки, + закрывает окно
                }}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Прочитать все
              </button>
            )} */}
          </div>

          {notifications.length === 0 ? (
            <div className="px-3 py-3 text-sm text-gray-500">
              Нет уведомлений
            </div>
          ) : (
            <div className="max-h-[420px] overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => openRequestFromNotification(n)}
                  className={[
                    "flex cursor-pointer gap-3 border-b border-gray-100 px-3 py-3 transition",
                    n.is_read
                      ? "bg-white hover:bg-gray-50"
                      : "bg-blue-50 hover:bg-blue-100",
                  ].join(" ")}
                >
                  <div className="text-lg leading-none">{iconFor(n)}</div>

                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate font-semibold text-gray-900"
                      title={notificationText(n)}
                    >
                      {notificationText(n)}
                    </div>

                    <div className="mt-1 text-xs text-gray-500">
                      {formatDate(n.created_at)}
                    </div>
                  </div>

                  {!n.is_read && (
                    <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-blue-600" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
