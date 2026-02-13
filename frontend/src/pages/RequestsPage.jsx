import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useAuth } from "../hooks/useAuth";
import { requestsService } from "../services/apiService";
import CommentForm from "../сomponents/CommentForm"; // ← латиница!
import RequestForm from "../сomponents/RequestForm"; // ← латиница!
import { formatDate } from "../utils/formatDate";
import { socket } from "../services/socket";
import { commentsService } from "../services/apiService";
const SERVER_BASE = "http://localhost:3000";

// Цвета приоритетов
const PRIORITY_CONFIG = {
  1: { name: "Низкий", color: "bg-green-100 border-green-300" },
  2: { name: "Средний", color: "bg-yellow-100 border-yellow-300" },
  3: { name: "Высокий", color: "bg-orange-100 border-orange-300" },
  4: { name: "Критический", color: "bg-red-100 border-red-500" },
};

// роли поддержки
const SUPPORT_ROLES = ["admin", "manager", "technologist"];

function normalizeFileUrl(fileName) {
  if (!fileName) return "#";
  const s = String(fileName);
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (s.startsWith("/")) return `${SERVER_BASE}${s}`;
  return `${SERVER_BASE}/${s}`;
}

export default function RequestsPage() {
  const { userId, role } = useAuth();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [unassignReason, setUnassignReason] = useState("");
  const [requestToUnassign, setRequestToUnassign] = useState(null);

  // filters: new | mine | awaiting | closed | all
  const [filter, setFilter] = useState(role === "user" ? "mine" : "all");

  // если роль подгружается асинхронно — синхронизируем фильтр
  useEffect(() => {
    setFilter(role === "user" ? "mine" : "all");
  }, [role]);

  const loadData = useCallback(async () => {
    try {
      if (!userId) return;
      setLoading(true);

      const res = await requestsService.getAll();
      const data = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : [];

      setRequests(data);
    } catch (err) {
      console.error("Ошибка загрузки данных:", err);
      alert("Не удалось загрузить заявки");
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ---- helpers ----
  const isSupportAuthor = useCallback((author) => {
    const roles = author?.roles || [];
    return roles.some((r) =>
      SUPPORT_ROLES.includes(String(r?.name || "").trim()),
    );
  }, []);

  const getLastComment = useCallback((req) => {
    const comments = Array.isArray(req?.comments) ? req.comments : [];
    if (comments.length === 0) return null;

    // берём самый свежий по createdAt (не доверяем порядку массива)
    return comments.reduce((latest, c) => {
      if (!latest) return c;
      const t1 = new Date(c?.createdAt || 0).getTime();
      const t2 = new Date(latest?.createdAt || 0).getTime();
      return t1 > t2 ? c : latest;
    }, null);
  }, []);

  // Ждём ответа клиента = последний комментарий от поддержки (и заявка не закрыта)
  const isAwaitingClientResponse = useCallback(
    (req) => {
      if (req?.closedAt) return false;
      const lastComment = getLastComment(req);
      if (!lastComment) return false;
      return isSupportAuthor(lastComment.author);
    },
    [getLastComment, isSupportAuthor],
  );

  // Новое сообщение от клиента (за последние 5 минут)
  const hasNewClientMessage = useCallback(
    (req) => {
      if (req?.closedAt) return false;
      const lastComment = getLastComment(req);
      if (!lastComment) return false;

      const isClient = !isSupportAuthor(lastComment.author);
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const createdAtMs = new Date(lastComment?.createdAt || 0).getTime();

      return isClient && createdAtMs > fiveMinutesAgo;
    },
    [getLastComment, isSupportAuthor],
  );

  // ---- WS: подписки ----
  useEffect(() => {
    const onCommentCreated = ({ requestId, comment }) => {
      if (!requestId || !comment) return;

      setRequests((prev) =>
        prev.map((r) => {
          if (String(r.id) !== String(requestId)) return r;

          const comments = Array.isArray(r.comments) ? r.comments : [];
          const idx = comments.findIndex(
            (c) => String(c.id) === String(comment.id),
          );

          if (idx !== -1) {
            const next = [...comments];
            next[idx] = { ...next[idx], ...comment };
            return { ...r, comments: next };
          }

          return {
            ...r,
            comments: [...comments, comment],
            lastActivityAt: comment.createdAt || r.lastActivityAt,
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    };

    const onAttachmentCreated = ({ commentId, attachment }) => {
      if (!commentId || !attachment) return;

      setRequests((prev) =>
        prev.map((r) => ({
          ...r,
          comments: (Array.isArray(r.comments) ? r.comments : []).map((c) => {
            if (String(c.id) !== String(commentId)) return c;

            const atts = Array.isArray(c.attachments) ? c.attachments : [];
            const exists = atts.some(
              (a) => String(a.id) === String(attachment.id),
            );
            return { ...c, attachments: exists ? atts : [...atts, attachment] };
          }),
        })),
      );
    };

    const onRequestCreated = (req) => {
      if (!req?.id) return;
      setRequests((prev) => {
        const exists = prev.some((r) => String(r.id) === String(req.id));
        return exists
          ? prev.map((r) => (String(r.id) === String(req.id) ? req : r))
          : [req, ...prev];
      });
    };

    const onRequestUpdated = (req) => {
      if (!req?.id) return;
      setRequests((prev) =>
        prev.map((r) => (String(r.id) === String(req.id) ? req : r)),
      );
    };

    const onRequestDeleted = ({ id }) => {
      if (!id) return;
      setRequests((prev) => prev.filter((r) => String(r.id) !== String(id)));
    };

    socket.on("comment.created", onCommentCreated);
    socket.on("attachment.created", onAttachmentCreated);
    socket.on("request.created", onRequestCreated);
    socket.on("request.updated", onRequestUpdated);
    socket.on("request.deleted", onRequestDeleted);

    return () => {
      socket.off("comment.created", onCommentCreated);
      socket.off("attachment.created", onAttachmentCreated);
      socket.off("request.created", onRequestCreated);
      socket.off("request.updated", onRequestUpdated);
      socket.off("request.deleted", onRequestDeleted);
    };
  }, []);

  // ---- СЧЕТЧИКИ (мгновенные) ----
  const newCount = useMemo(() => {
    if (role === "user") return 0;
    // новые = не назначены и НЕ закрыты
    return requests.filter((r) => !r?.assignedTo && !r?.closedAt).length;
  }, [requests, role]);

  const awaitingCount = useMemo(() => {
    if (role === "user") return 0;
    if (!userId) return 0;
    // ожидают = назначены мне и ожидают
    return requests.filter(
      (r) =>
        r?.assignedTo?.id === userId &&
        !r?.closedAt &&
        isAwaitingClientResponse(r),
    ).length;
  }, [requests, role, userId, isAwaitingClientResponse]);

  const mineCount = useMemo(() => {
    if (!userId) return 0;

    if (role === "user") {
      // клиент: мои = созданные мной (закрытые тоже есть, но показываем их только во вкладке "Закрытые")
      return requests.filter((r) => r?.createdBy?.id === userId && !r?.closedAt)
        .length;
    }

    // сотрудник: мои = назначены мне И НЕ ожидают И НЕ закрыты
    return requests.filter(
      (r) =>
        r?.assignedTo?.id === userId &&
        !r?.closedAt &&
        !isAwaitingClientResponse(r),
    ).length;
  }, [requests, role, userId, isAwaitingClientResponse]);

  const closedCount = useMemo(() => {
    if (!userId) return 0;

    if (role === "user") {
      // клиент видит закрытые только свои
      return requests.filter((r) => r?.createdBy?.id === userId && r?.closedAt)
        .length;
    }

    // сотрудник: закрытые = (назначены мне) ИЛИ (созданы мной) — если нужно только назначенные, убери createdBy
    return requests.filter(
      (r) =>
        !!r?.closedAt &&
        (r?.assignedTo?.id === userId || r?.createdBy?.id === userId),
    ).length;
  }, [requests, role, userId]);

  // ---- фильтрация + сортировка ----
  const sortedAndFiltered = useMemo(() => {
    let result = [...requests];

    // ВАЖНО: закрытые показываем ТОЛЬКО во вкладке "Закрытые"
    if (filter !== "closed") {
      result = result.filter((r) => !r?.closedAt);
    }

    if (role === "user") {
      // клиент видит только свои заявки (и активные, и закрытые — в зависимости от вкладки)
      result = result.filter((req) => req?.createdBy?.id === userId);
    } else if (filter === "new") {
      result = result.filter((req) => !req?.assignedTo);
    } else if (filter === "mine") {
      result = result.filter(
        (req) =>
          req?.assignedTo?.id === userId && !isAwaitingClientResponse(req),
      );
    } else if (filter === "awaiting") {
      result = result.filter(
        (req) =>
          req?.assignedTo?.id === userId && isAwaitingClientResponse(req),
      );
    } else if (filter === "closed") {
      // закрытые:
      if (role === "user") {
        result = result.filter(
          (r) => r?.createdBy?.id === userId && r?.closedAt,
        );
      } else {
        // сотрудник: закрытые по которым он участник (назначен) или автор
        result = result.filter(
          (r) =>
            !!r?.closedAt &&
            (r?.assignedTo?.id === userId || r?.createdBy?.id === userId),
        );
      }
    } else if (filter === "all") {
      // all уже отфильтровали закрытые выше, если filter !== closed
    }

    // Сортировка: по приоритету, потом по активности
    return result.sort((a, b) => {
      const priorityA = a?.priority?.id || 1;
      const priorityB = b?.priority?.id || 1;
      if (priorityA !== priorityB) return priorityB - priorityA;

      // для закрытых сортируем по closedAt/lastActivityAt
      const timeA =
        (a?.closedAt && filter === "closed"
          ? a.closedAt
          : a?.lastActivityAt || a?.updatedAt || a?.createdAt) || 0;
      const timeB =
        (b?.closedAt && filter === "closed"
          ? b.closedAt
          : b?.lastActivityAt || b?.updatedAt || b?.createdAt) || 0;

      return new Date(timeB).getTime() - new Date(timeA).getTime();
    });
  }, [requests, filter, role, userId, isAwaitingClientResponse]);

  // ---- actions ----
  const handleCreateRequest = async (formData) => {
    try {
      const isAdmin = role === "admin" || role === "manager";
      const requestData = {
        subject: formData.subject,
        description: formData.description,
        priorityId: parseInt(formData.priorityId, 10),
        statusId:
          isAdmin && formData.statusId ? parseInt(formData.statusId, 10) : 1,
      };

      if (isAdmin && formData.assignedToId) {
        requestData.assignedToId = parseInt(formData.assignedToId, 10);
      }

      await requestsService.create(requestData);
      setShowForm(false);
      alert("Заявка создана!");
    } catch (err) {
      console.error("Ошибка:", err);
      alert("Ошибка создания заявки");
    }
  };

  const handleDeleteRequest = async (id) => {
    if (!window.confirm("Удалить заявку?")) return;
    try {
      await requestsService.delete(id);
      alert("Заявка удалена!");
    } catch (err) {
      console.error("Ошибка:", err);
      alert("Ошибка удаления заявки");
    }
  };

  const handleTakeRequest = async (id) => {
    if (!userId) return alert("Вы не авторизованы");

    const assignedToId = parseInt(userId, 10);
    if (Number.isNaN(assignedToId))
      return alert("Некорректный ID пользователя");

    try {
      await requestsService.assign(id, { assignedToId });
      alert("Вы взяли заявку!");
    } catch (err) {
      console.error("Ошибка при взятии заявки:", err);
      alert("Не удалось взять заявку: " + (err?.message || "ошибка сервера"));
    }
  };

  const handleCloseRequest = async (id) => {
    if (!window.confirm("Закрыть заявку?")) return;
    try {
      await requestsService.close(id, {});
      alert("Заявка закрыта!");
    } catch (err) {
      console.error("Ошибка:", err);
      alert("Ошибка закрытия заявки");
    }
  };

  // 🔹 НОВОЕ: Отказ от заявки с причиной
  const handleUnassignRequest = (id) => {
    setRequestToUnassign(id);
    setUnassignReason("");
  };

  const confirmUnassign = async () => {
    if (!requestToUnassign || !userId) return;

    try {
      // 1. Отказаться от заявки
      await requestsService.assign(requestToUnassign, { assignedToId: null });

      // 2. Добавить комментарий с причиной
      if (unassignReason.trim()) {
        const newComment = await commentsService.create({
          requestId: requestToUnassign,
          body: `Причина отказа: ${unassignReason.trim()}`,
          isInternal: true,
          authorId: userId,
        });

        // 🔹 ВАЖНО: обновить UI вручную
        handleLocalCommentCreated(requestToUnassign, newComment);
      }

      alert("Вы отказались от заявки");
      setRequestToUnassign(null);
      setUnassignReason("");
    } catch (err) {
      console.error("Ошибка при отказе от заявки:", err);
      alert("Не удалось отказаться: " + (err?.message || "ошибка сервера"));
    }
  };

  const cancelUnassign = () => {
    setRequestToUnassign(null);
    setUnassignReason("");
  };

  // локально добавить/обновить комментарий автора (чтобы сразу видеть)
  const handleLocalCommentCreated = useCallback((requestId, createdComment) => {
    if (!requestId || !createdComment) return;

    setRequests((prev) =>
      prev.map((r) => {
        if (String(r.id) !== String(requestId)) return r;

        const comments = Array.isArray(r.comments) ? r.comments : [];
        const idx = comments.findIndex(
          (c) => String(c.id) === String(createdComment.id),
        );

        if (idx !== -1) {
          const next = [...comments];
          next[idx] = {
            ...next[idx],
            ...createdComment,
            attachments: Array.isArray(createdComment.attachments)
              ? createdComment.attachments
              : next[idx].attachments,
          };
          return { ...r, comments: next };
        }

        return {
          ...r,
          comments: [...comments, createdComment],
          lastActivityAt: createdComment.createdAt || r.lastActivityAt,
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  }, []);

  if (loading) return <div className="p-6 text-center">Загрузка...</div>;

  const Badge = ({ value }) =>
    value > 0 ? (
      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
        {value}
      </span>
    ) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Модальное окно для причины отказа */}
      {requestToUnassign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Укажите причину отказа</h3>
            <textarea
              value={unassignReason}
              onChange={(e) => setUnassignReason(e.target.value)}
              placeholder="Например: не хватает компетенций, высокая нагрузка и т.д."
              className="w-full border rounded p-2 mb-4 h-24"
            />
            <div className="flex gap-2">
              <button
                onClick={confirmUnassign}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2 rounded"
              >
                Подтвердить
              </button>
              <button
                onClick={cancelUnassign}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Управление заявками
        </h1>

        <div className="flex flex-wrap gap-2">
          {role === "user" ? (
            <>
              <button
                onClick={() => setFilter("mine")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "mine"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Мои (активные)
                <Badge value={mineCount} />
              </button>

              <button
                onClick={() => setFilter("closed")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "closed"
                    ? "bg-gray-800 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Закрытые
                <Badge value={closedCount} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setFilter("new")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "new"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Новые
                <Badge value={newCount} />
              </button>

              <button
                onClick={() => setFilter("mine")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "mine"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Мои
                <Badge value={mineCount} />
              </button>

              <button
                onClick={() => setFilter("awaiting")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "awaiting"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Ожидают ответа пользователя
                <Badge value={awaitingCount} />
              </button>

              <button
                onClick={() => setFilter("closed")}
                className={`px-4 py-2 rounded-md text-sm font-medium relative ${
                  filter === "closed"
                    ? "bg-gray-800 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Закрытые
                <Badge value={closedCount} />
              </button>

              <button
                onClick={() => setFilter("all")}
                className={`px-4 py-2 rounded-md text-sm font-medium ${
                  filter === "all"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                Все (активные)
              </button>
            </>
          )}

          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded whitespace-nowrap"
          >
            {showForm ? "Отменить" : "+ Новая заявка"}
          </button>
        </div>
      </div>

      {showForm && (
        <RequestForm
          onSubmit={handleCreateRequest}
          onCancel={() => setShowForm(false)}
        />
      )}

      {sortedAndFiltered.length === 0 ? (
        <p className="text-gray-500 text-center py-8">Нет заявок</p>
      ) : (
        <div className="space-y-4">
          {sortedAndFiltered.map((req) => {
            const priorityId = req?.priority?.id;
            const priorityConfig =
              PRIORITY_CONFIG[priorityId] || PRIORITY_CONFIG[1];

            return (
              <div
                key={req.id}
                className={`border rounded-lg p-4 shadow-sm transition ${
                  req?.closedAt
                    ? "bg-gray-50 border-gray-300"
                    : hasNewClientMessage(req)
                      ? "bg-blue-50 border-blue-300 animate-pulse"
                      : isAwaitingClientResponse(req)
                        ? "bg-yellow-50 border-yellow-300"
                        : priorityConfig.color
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                  <div>
                    <h3 className="font-bold text-gray-900">
                      #{req.id} — {req.subject}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {req.description}
                    </p>

                    <p className="text-xs text-gray-500 mt-2">
                      Создал: {req?.createdBy?.fullName || "—"}
                    </p>

                    <p className="text-xs text-gray-500">
                      Взял:{" "}
                      {req?.assignedTo
                        ? `${req.assignedTo.fullName}`
                        : "Не назначен"}
                    </p>

                    <p className="text-xs text-gray-500">
                      Создана: {formatDate(req.createdAt)}
                    </p>

                    <p className="text-xs text-gray-500">
                      Статус:{" "}
                      <span className="font-medium">
                        {req?.status?.name || "—"}
                      </span>{" "}
                      | Приоритет:{" "}
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          priorityId === 4
                            ? "bg-red-500 text-white"
                            : priorityId === 3
                              ? "bg-orange-500 text-white"
                              : priorityId === 2
                                ? "bg-yellow-500 text-white"
                                : "bg-green-500 text-white"
                        }`}
                      >
                        {priorityConfig.name}
                      </span>
                    </p>

                    {req.closedAt && (
                      <p className="text-xs text-gray-500">
                        Закрыта: {formatDate(req.closedAt)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Комментарии */}
                <div className="mt-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-800 mb-3">
                    Комментарии
                  </h4>

                  {!req.closedAt && (
                    <CommentForm
                      requestId={req.id}
                      onCommentCreated={(createdComment) =>
                        handleLocalCommentCreated(req.id, createdComment)
                      }
                    />
                  )}

                  <div className="mt-4 space-y-3">
                    {(() => {
                      const allComments = Array.isArray(req.comments)
                        ? req.comments
                        : [];
                      const visibleComments = allComments.filter((comment) => {
                        // Внутренние комментарии видны ТОЛЬКО сотрудникам
                        if (comment.isInternal && role === "user") {
                          return false;
                        }
                        return true;
                      });

                      if (visibleComments.length === 0) {
                        return (
                          <p className="text-gray-500 italic text-sm">
                            Комментариев пока нет
                          </p>
                        );
                      }

                      return [...visibleComments]
                        .sort(
                          (a, b) =>
                            new Date(b.createdAt) - new Date(a.createdAt),
                        )
                        .map((comment) => {
                          const isSupport = isSupportAuthor(comment.author);
                          const label = isSupport ? "Поддержка" : "Клиент";

                          return (
                            <div key={comment.id} className="w-full">
                              <div
                                className={`flex ${isSupport ? "justify-end" : "justify-start"}`}
                              >
                                <div
                                  className={[
                                    "w-full max-w-2xl",
                                    "rounded-2xl px-4 py-3",
                                    "border shadow-sm",
                                    isSupport
                                      ? "bg-blue-50 border-blue-200"
                                      : "bg-white border-gray-200",
                                    comment.isInternal
                                      ? "border-l-4 border-l-yellow-500"
                                      : "",
                                  ].join(" ")}
                                >
                                  <div className="flex items-center justify-between gap-3 mb-2">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={[
                                          "text-xs font-semibold px-2 py-0.5 rounded-full",
                                          isSupport
                                            ? "bg-blue-600 text-white"
                                            : "bg-gray-900 text-white",
                                        ].join(" ")}
                                      >
                                        {label}
                                      </span>

                                      <span className="text-xs text-gray-600">
                                        {comment?.author?.fullName ||
                                          (isSupport ? "Сотрудник" : "Клиент")}
                                      </span>

                                      {comment.isInternal && (
                                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800">
                                          Внутренний
                                        </span>
                                      )}
                                    </div>

                                    <span className="text-xs text-gray-500">
                                      {formatDate(comment.createdAt)}
                                    </span>
                                  </div>

                                  <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                                    {comment.body}
                                  </p>

                                  {Array.isArray(comment.attachments) &&
                                    comment.attachments.length > 0 && (
                                      <div className="mt-2">
                                        <div className="text-xs text-gray-500 mb-1">
                                          Вложений: {comment.attachments.length}
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                          {comment.attachments.map((a) => {
                                            const url = normalizeFileUrl(
                                              a.fileName,
                                            );
                                            const name = String(a.fileName)
                                              .split("/")
                                              .pop();
                                            return (
                                              <a
                                                key={a.id}
                                                href={url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs underline text-blue-700"
                                                title={url}
                                              >
                                                📎 {name}
                                              </a>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                </div>
                              </div>
                            </div>
                          );
                        });
                    })()}
                  </div>
                </div>

                {/* Кнопки действий */}
                {!req.closedAt && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {/* Если не назначен — можно взять */}
                    {!req.assignedTo && (
                      <button
                        onClick={() => handleTakeRequest(req.id)}
                        className="text-sm bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded"
                      >
                        Взять
                      </button>
                    )}

                    {/* Если назначен на меня — можно отказаться */}
                    {req.assignedTo?.id === userId && (
                      <button
                        onClick={() => handleUnassignRequest(req.id)}
                        className="text-sm bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded"
                      >
                        Отказаться
                      </button>
                    )}

                    {/* Закрыть — доступно всем сотрудникам */}
                    {role !== "user" && (
                      <button
                        onClick={() => handleCloseRequest(req.id)}
                        className="text-sm bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded"
                      >
                        Закрыть
                      </button>
                    )}

                    {/* Удалить — только админ/менеджер */}
                    {(role === "admin" || role === "manager") && (
                      <button
                        onClick={() => handleDeleteRequest(req.id)}
                        className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
