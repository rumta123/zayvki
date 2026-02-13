import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useAuth } from "../hooks/useAuth";
import { auditLogsService } from "../services/apiService";

// 🌐 Перевод действий на русский
const getActionLabel = (action) => {
  const a = String(action || "").toUpperCase();
  const labels = {
    CREATE: "Создал(а) заявку",
    UPDATE: "Обновил(а) заявку",
    DELETE: "Удалил(а) заявку",
    TAKE: "Взял(а) заявку",
    UNASSIGN: "Отказался(лась) от заявки",
    CLOSE: "Закрыл(а) заявку",
    ADD_COMMENT: "Оставил(а) комментарий",
  };
  return labels[a] || action;
};

// 🎨 Цвета для статусов
const getActionBadgeClass = (action) => {
  const a = String(action || "").toUpperCase();
  const classes = {
    CREATE: "bg-green-100 text-green-800",
    UPDATE: "bg-blue-100 text-blue-800",
    DELETE: "bg-red-100 text-red-800",
    TAKE: "bg-purple-100 text-purple-800",
    UNASSIGN: "bg-orange-100 text-orange-800",
    CLOSE: "bg-yellow-100 text-yellow-800",
    ADD_COMMENT: "bg-indigo-100 text-indigo-800",
  };
  return classes[a] || "bg-gray-100 text-gray-800";
};

export default function AuditLogsPage() {
  const { userId } = useAuth();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const loadLogs = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    try {
      let data = [];

      // Пробуем загрузить все логи (для админов/менеджеров)
      try {
        const res = await auditLogsService.getAll();
        data = Array.isArray(res) ? res : res?.items || [];
      } catch (err) {
        const msg = err?.message || "";
        const is403 =
          msg.includes("403") ||
          msg.includes("Forbidden") ||
          msg.includes("Нет прав");

        if (!is403) throw err;

        // Иначе — только свои логи
        const resMine = await auditLogsService.getByUser(userId);
        data = Array.isArray(resMine) ? resMine : resMine?.items || [];
      }

      setLogs(data);
    } catch (err) {
      console.error("Ошибка загрузки логов:", err);
      alert("Не удалось загрузить журнал аудита");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    if (filter === "all") return logs;
    return logs.filter((l) => String(l?.action || "").toUpperCase() === filter);
  }, [logs, filter]);

  if (loading) {
    return <div className="p-6">Загрузка журнала аудита...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Журнал аудита</h1>

        <div className="flex gap-2 flex-wrap">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border rounded px-3 py-2 text-sm"
          >
            <option value="all">Все действия</option>
            <option value="CREATE">Создание заявки</option>
            <option value="TAKE">Взял(а) заявку</option>
            <option value="CLOSE">Закрытие заявки</option>
            <option value="ADD_COMMENT">Комментарии</option>
            <option value="UPDATE">Изменения</option>
            <option value="UNASSIGN">Отказ от заявки</option>
            <option value="DELETE">Удаление</option>
          </select>

          <button
            onClick={loadLogs}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm"
          >
            Обновить
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                ID
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Пользователь
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Email
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Телефон
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Роль
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Действие
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Дата и время
              </th>
              <th className="border p-3 text-left text-sm font-medium text-gray-700">
                Детали
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => {
                const user = log?.user || {};
                const fullName = user.fullName || "—";
                const email = user.email || "—";
                const phone = user.phone || "—";
                const role = log?.role?.name || "—";
                const date = log?.timestamp
                  ? new Date(log.timestamp).toLocaleString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—";

                return (
                  <tr key={log.id} className="hover:bg-gray-50 border-t">
                    <td className="border p-3 text-sm">{log.id}</td>
                    <td className="border p-3 text-sm">{fullName}</td>
                    <td className="border p-3 text-sm">{email}</td>
                    <td className="border p-3 text-sm">{phone}</td>
                    <td className="border p-3 text-sm">{role}</td>
                    <td className="border p-3">
                      <span
                        className={`px-2 py-1 rounded text-xs ${getActionBadgeClass(log.action)}`}
                      >
                        {getActionLabel(log.action)}
                      </span>
                    </td>
                    <td className="border p-3 text-sm">{date}</td>
                    <td className="border p-3 text-xs max-w-[400px] break-words">
                      {log.details ? (
                        <pre className="whitespace-pre-wrap text-gray-700">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="text-center py-6 text-gray-500">
                  Нет записей в журнале аудита
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
