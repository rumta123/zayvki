// src/pages/Dashboard.jsx
import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import UserManagement from "./UserManagement";
import RequestsPage from "./RequestsPage";
import AuditLogsPage from "./AuditLogsPage";
import NotificationsPage from "./NotificationsPage";
export default function Dashboard() {
  const { isLoggedIn, userName, role } = useAuth();
  const [activeSection, setActiveSection] = useState("requests");

  // Защита на случай, если компонент рендерится без аутентификации
  if (!isLoggedIn) {
    return <div className="p-6 text-center">Загрузка...</div>;
  }
  

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Верхняя навигационная панель */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Панель управления
            </h1>
            <div className="text-sm text-gray-600">
              Пользователь: <strong>{userName}</strong> | Роль:{" "}
              <strong>{role}</strong>
            </div>
          </div>
        </div>
      </nav>

      {/* Основной контент с боковым меню */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Боковое меню */}
          <div className="w-48 flex-shrink-0">
            <div className="bg-white rounded-lg shadow p-4 space-y-2">
              <button
                onClick={() => setActiveSection("requests")}
                className={`w-full text-left px-4 py-2 rounded ${
                  activeSection === "requests"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 hover:bg-gray-200"
                }`}
              >
                📋 Заявки
              </button>

              {role === "admin" && (
                <button
                  onClick={() => setActiveSection("users")}
                  className={`w-full text-left px-4 py-2 rounded ${
                    activeSection === "users"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  👥 Пользователи
                </button>
              )}

              {role === "admin" && (
                <button
                  onClick={() => setActiveSection("auditlogs")}
                  className={`w-full text-left px-4 py-2 rounded ${
                    activeSection === "auditlogs"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  📊 Логи аудита
                </button>
              )}
              <button
                onClick={() => setActiveSection("notifications")}
                className={`w-full text-left px-4 py-2 rounded ${
                  activeSection === "notifications"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 hover:bg-gray-200"
                }`}
              >
                🔔 все Уведомления
              </button> 
            </div>
          </div>

          {/* Основная область содержимого */}
          <div className="flex-1 min-w-0">
            {activeSection === "requests" && <RequestsPage />}
            {activeSection === "notifications" && <NotificationsPage />} ✅
            {(role === "admin" || role === "manager") &&
              activeSection === "users" && <UserManagement />}
            {role === "admin" && activeSection === "auditlogs" && (
              <AuditLogsPage />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
