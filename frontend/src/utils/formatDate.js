// src/utils/formatDate.js
export const formatDate = (dateValue) => {
  if (!dateValue) return "—";

  try {
    // Если это строка — попробуем создать Date
    const date =
      typeof dateValue === "string" ? new Date(dateValue) : dateValue;

    // Проверяем, что дата валидна
    if (isNaN(date.getTime())) {
      console.warn("Невалидная дата:", dateValue);
      return "—";
    }

    return date.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (err) {
    console.error("Ошибка форматирования даты:", err);
    return "—";
  }
};
