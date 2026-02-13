// src/hooks/useUnreadCounts.js
import { useState, useEffect, useRef } from "react";
import { useAuth } from "./useAuth";
import { requestsService } from "../services/apiService";

export const useUnreadCounts = () => {
  const { userId, role } = useAuth();
  const [newRequestsCount, setNewRequestsCount] = useState(0);
  const intervalRef = useRef(null);

  const fetchNewRequestsCount = async () => {
    if (!userId || role === "user") return; // клиенты не видят "новые заявки"

    try {
      const allRequests = await requestsService.getAll();
      const newRequests = allRequests.filter(req => !req.assignedTo);
      setNewRequestsCount(newRequests.length);
    } catch (err) {
      console.error("Ошибка при подсчёте новых заявок:", err);
    }
  };

  useEffect(() => {
    // Запускаем сразу
    fetchNewRequestsCount();

    // Обновляем каждые 15 секунд
    intervalRef.current = setInterval(fetchNewRequestsCount, 15000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [userId, role]);

  return { newRequestsCount };
};