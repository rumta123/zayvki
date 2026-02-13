import React, { useState, useEffect, useMemo } from "react";
import { authService, roleService } from "../services/apiService";
import { useAuth } from "../hooks/useAuth";

export default function UserManagement() {
  const { role: currentUserRole } = useAuth();
  const isAdmin = currentUserRole === "admin";

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // 🔍 Поиск и сортировка
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("id");
  const [sortOrder, setSortOrder] = useState("asc");

  // 📄 Пагинация
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    phone: "",
    roleId: "",
  });

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    Promise.all([loadUsers(), loadRoles()]).finally(() => setLoading(false));
  }, [isAdmin]);

  const loadUsers = async () => {
    try {
      const data = await authService.getAllUsers();
      setUsers(data);
    } catch (err) {
      console.error("❌ Ошибка загрузки пользователей:", err);
      alert("Не удалось загрузить пользователей");
    }
  };

  const loadRoles = async () => {
    try {
      const data = await roleService.getAll();
      setRoles(data);
    } catch (err) {
      console.error("❌ Ошибка загрузки ролей:", err);
      alert("Не удалось загрузить роли");
    }
  };

  const startEdit = (user) => {
    const roleName = user.roles?.[0] || "user";
    const roleId = roles.find((r) => r.name === roleName)?.id || "";

    setEditingUser(user);
    setFormData({
      email: user.email,
      password: "",
      fullName: user.name,
      phone: user.phone || "",
      roleId: String(roleId),
    });
    setShowForm(true);
    setShowPassword(false);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      // 1. Создаём пользователя БЕЗ roleId
      const newUser = await authService.register(
        formData.email,
        formData.password,
        formData.fullName,
        formData.phone,
      );

      // 2. Если указана роль — назначаем её
      let finalUser = newUser.user;
      if (formData.roleId) {
        await authService.updateUserRole(
          newUser.user.id,
          Number(formData.roleId),
        );
        // Обновляем локально
        const roleName =
          roles.find((r) => r.id == formData.roleId)?.name || "user";
        finalUser = { ...newUser.user, roles: [roleName] };
      }

      setUsers([...users, finalUser]);
      resetForm();
      alert("✅ Пользователь создан!");
    } catch (err) {
      console.error("❌ Ошибка создания пользователя:", err);
      const msg = err?.response?.data?.message || "Ошибка создания";
      alert(msg);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      const updateData = {
        email: formData.email,
        name: formData.fullName,
        phone: formData.phone,
        roles: [roles.find((r) => r.id == formData.roleId)?.name || "user"],
        isActive: users.find((u) => u.id === editingUser.id)?.isActive,
      };
      if (formData.password) {
        updateData.password = formData.password;
      }

      await authService.updateUser(editingUser.id, updateData);
      await loadUsers();
      resetForm();
      alert("✅ Пользователь обновлён!");
    } catch (err) {
      console.error("❌ Ошибка обновления пользователя:", err);
      const msg = err?.response?.data?.message || "Ошибка обновления";
      alert(msg);
    }
  };

  const handleUpdateUserRole = async (userId, roleIdStr) => {
    const roleId = Number(roleIdStr);
    try {
      await authService.updateUserRole(userId, roleId);
      await loadUsers();
      alert("✅ Роль обновлена!");
    } catch (err) {
      console.error("❌ Ошибка обновления роли:", err);
      const msg = err?.response?.data?.message || "Не удалось изменить роль";
      alert(msg);
    }
  };

  const handleUpdateUserStatus = async (userId, isActiveStr) => {
    const isActive = isActiveStr === "true";
    try {
      await authService.updateUserStatus(userId, isActive);
      await loadUsers();
      alert("✅ Статус обновлён!");
    } catch (err) {
      console.error("❌ Ошибка обновления статуса:", err);
      const msg = err?.response?.data?.message || "Не удалось изменить статус";
      alert(msg);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm("Удалить пользователя?")) return;
    try {
      await authService.deleteUser(id);
      setUsers(users.filter((u) => u.id !== id));
      // Сбросить страницу, если она стала пустой
      setCurrentPage(1);
      alert("✅ Пользователь удалён!");
    } catch (err) {
      console.error("❌ Ошибка удаления:", err);
      alert("Ошибка удаления пользователя");
    }
  };

  const resetForm = () => {
    setFormData({
      email: "",
      password: "",
      fullName: "",
      phone: "",
      roleId: "",
    });
    setEditingUser(null);
    setShowForm(false);
    setShowPassword(false);
  };

  const getUserRoleName = (user) => {
    if (!user.roles || user.roles.length === 0) return "—";
    return user.roles[0];
  };

  // 🔍 + 📊 + 📄 — ВСЁ В ОДНОМ useMemo
  const { paginatedUsers, totalPages } = useMemo(() => {
    // 1. Фильтрация
    let filtered = users.filter(
      (user) =>
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.phone || "").toLowerCase().includes(searchTerm.toLowerCase()),
    );

    // 2. Сортировка
    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === "role") {
        aValue = getUserRoleName(a);
        bValue = getUserRoleName(b);
      }
      if (sortBy === "isActive") {
        // Сортируем false перед true при asc
        if (a.isActive === b.isActive) return 0;
        return sortOrder === "asc"
          ? a.isActive
            ? 1
            : -1
          : a.isActive
            ? -1
            : 1;
      }

      const aStr = String(aValue ?? "").toLowerCase();
      const bStr = String(bValue ?? "").toLowerCase();

      if (aStr < bStr) return sortOrder === "asc" ? -1 : 1;
      if (aStr > bStr) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    // 3. Пагинация
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedUsers = filtered.slice(
      startIndex,
      startIndex + itemsPerPage,
    );

    return { paginatedUsers, totalPages };
  }, [users, searchTerm, sortBy, sortOrder, currentPage, itemsPerPage]);

  if (!isAdmin) {
    return <div className="p-6 text-center text-red-500">Доступ запрещён</div>;
  }

  if (loading) {
    return <div className="p-6 text-center">Загрузка...</div>;
  }

  // Утилита для смены сортировки
  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setCurrentPage(1); // сброс на первую страницу при смене сортировки
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Управление пользователями</h1>
        <button
          onClick={() => {
            setEditingUser(null);
            setShowForm(!showForm);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
        >
          {showForm ? "Отменить" : "+ Новый пользователь"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
          className="mb-6 p-4 bg-gray-100 rounded"
        >
          <h3 className="text-lg font-bold mb-4">
            {editingUser
              ? "Редактировать пользователя"
              : "Создать пользователя"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="border rounded px-3 py-2 w-full"
              required
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder={
                  editingUser ? "Новый пароль (опционально)" : "Пароль"
                }
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="border rounded px-3 py-2 w-full pr-10"
                {...(editingUser ? {} : { required: true })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              >
                {showPassword ? "👁️‍🗨️" : "👁️"}
              </button>
            </div>

            <input
              type="text"
              placeholder="Полное имя"
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
              className="border rounded px-3 py-2 w-full"
              required
            />
            <input
              type="tel"
              placeholder="Телефон"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              className="border rounded px-3 py-2 w-full"
            />
            <select
              value={formData.roleId}
              onChange={(e) =>
                setFormData({ ...formData, roleId: e.target.value })
              }
              className="border rounded px-3 py-2 w-full"
              required
            >
              <option value="">Выберите роль</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
            >
              {editingUser ? "Сохранить" : "Создать"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      {/* 🔍 Поле поиска */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Поиск по email, имени или телефону..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1); // сброс на первую страницу при новом поиске
          }}
          className="border rounded px-3 py-2 w-full md:w-96"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border">
          <thead>
            <tr className="bg-gray-200">
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("id")}
              >
                ID {sortBy === "id" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("email")}
              >
                Email {sortBy === "email" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("name")}
              >
                Имя {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("phone")}
              >
                Телефон{" "}
                {sortBy === "phone" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("role")}
              >
                Роль {sortBy === "role" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th
                className="border p-2 cursor-pointer hover:bg-gray-300"
                onClick={() => toggleSort("isActive")}
              >
                Статус{" "}
                {sortBy === "isActive" && (sortOrder === "asc" ? "↑" : "↓")}
              </th>
              <th className="border p-2">Действия</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.length > 0 ? (
              paginatedUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="border p-2">{user.id}</td>
                  <td className="border p-2">{user.email}</td>
                  <td className="border p-2">{user.name}</td>
                  <td className="border p-2">{user.phone || "-"}</td>
                  <td className="border p-2">
                    <select
                      value={
                        roles.find((r) => r.name === getUserRoleName(user))
                          ?.id || ""
                      }
                      onChange={(e) =>
                        handleUpdateUserRole(user.id, e.target.value)
                      }
                      className="border rounded px-2 py-1 text-sm w-full"
                    >
                      <option value="">Без роли</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="border p-2">
                    <select
                      value={String(user.isActive)}
                      onChange={(e) =>
                        handleUpdateUserStatus(user.id, e.target.value)
                      }
                      className="border rounded px-2 py-1 text-sm w-full"
                    >
                      <option value="true">Активен</option>
                      <option value="false">Неактивен</option>
                    </select>
                  </td>
                  <td className="border p-2 flex gap-1">
                    <button
                      onClick={() => startEdit(user)}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-sm"
                    >
                      Редактировать
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-sm"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="7"
                  className="border p-4 text-center text-gray-500"
                >
                  Пользователи не найдены
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 📄 Пагинатор */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-4 space-x-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Назад
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`px-3 py-1 border rounded ${
                currentPage === i + 1 ? "bg-blue-500 text-white" : ""
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}
