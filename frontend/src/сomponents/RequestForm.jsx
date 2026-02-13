import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { requestPriorityService, requestStatusService, authService } from "../services/apiService";

export default function RequestForm({ request, onSubmit, onCancel }) {
  const { role } = useAuth();
  const isAdmin = role === "admin" || role === "manager";

  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    priorityId: null,
    statusId: null,
    assignedToId: null,
  });

  const [priorities, setPriorities] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSelectData();
  }, []);

  const loadSelectData = async () => {
    try {
      setLoading(true);
      const requests = [
        requestPriorityService.getAll(),
        requestStatusService.getAll(),
      ];

      // Загружаем пользователей только для админа/менеджера
      if (isAdmin) {
        requests.push(authService.getAllUsers());
      } else {
        // Для обычного пользователя - пустой массив
        requests.push(Promise.resolve([]));
      }

      const [prioritiesData, statusesData, usersData] = await Promise.all(
        requests
      );
      
      console.log("✅ Приоритеты загружены:", prioritiesData);
      console.log("✅ Статусы загружены:", statusesData);
      
      setPriorities(prioritiesData);
      setStatuses(statusesData);
      setUsers(usersData);

      // Устанавливаем дефолтные значения
      setFormData((prev) => ({
        ...prev,
        priorityId: prioritiesData[0]?.id || null,
        statusId: statusesData[0]?.id || null,
        assignedToId: null,
      }));
    } catch (err) {
      console.error("❌ Ошибка загрузки справочников:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Валидация
    if (!formData.subject || !formData.description || !formData.priorityId) {
      alert("Заполните обязательные поля");
      return;
    }

    if (isAdmin && !formData.statusId) {
      alert("Выберите статус");
      return;
    }

    onSubmit(formData);
  };

  if (loading) {
    return <div className="p-4">Загрузка справочников...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-gray-100 rounded mb-6">
      <h3 className="text-lg font-bold mb-4">
        {request ? "Редактировать заявку" : "Создать новую заявку"}
      </h3>

      {/* Тема заявки */}
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Тема *</label>
        <input
          type="text"
          value={formData.subject}
          onChange={(e) =>
            setFormData({ ...formData, subject: e.target.value })
          }
          placeholder="Описание проблемы кратко"
          className="w-full border rounded px-3 py-2"
          required
        />
      </div>

      {/* Описание */}
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Описание *</label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          placeholder="Подробное описание проблемы"
          className="w-full border rounded px-3 py-2"
          rows="4"
          required
        />
      </div>

      {/* Приоритет - для всех */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Приоритет *
          </label>
          <select
            value={formData.priorityId || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                priorityId: parseInt(e.target.value),
              })
            }
            className="w-full border rounded px-3 py-2"
            required
          >
            <option value="">-- Выберите приоритет --</option>
            {priorities && priorities.length > 0 ? (
              priorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            ) : (
              <option disabled>Нет приоритетов</option>
            )}
          </select>
        </div>

        {/* Статус - только для админа/менеджера */}
        {isAdmin && (
          <div>
            <label className="block text-sm font-medium mb-1">Статус</label>
            <select
              value={formData.statusId || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  statusId: parseInt(e.target.value),
                })
              }
              className="w-full border rounded px-3 py-2"
            >
              <option value="">-- Выберите статус --</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Исполнитель - только для админа/менеджера */}
      {isAdmin && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Исполнитель</label>
          <select
            value={formData.assignedToId || ""}
            onChange={(e) =>
              setFormData({
                ...formData,
                assignedToId: e.target.value ? parseInt(e.target.value) : null,
              })
            }
            className="w-full border rounded px-3 py-2"
          >
            <option value="">-- Без назначения --</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName || u.email}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Кнопки */}
      <div className="flex gap-2">
        <button
          type="submit"
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!formData.subject || !formData.description || !formData.priorityId}
        >
          {request ? "Обновить" : "Создать"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded"
          >
            Отменить
          </button>
        )}
      </div>
    </form>
  );
}
