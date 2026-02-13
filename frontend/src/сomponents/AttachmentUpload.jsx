// src/сomponents/AttachmentUpload.jsx
import React, { useRef, useState } from "react";

// ВАЖНО: если у тебя baseURL другой — поменяй здесь
const API_BASE = "http://localhost:3000";

function getToken() {
  // подстрой под то, где ты хранишь токен
  return localStorage.getItem("token") || localStorage.getItem("accessToken");
}

export default function AttachmentUpload({ commentId, onUploaded }) {
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pick = () => inputRef.current?.click();

  const upload = async (file) => {
    setError("");
    if (!commentId) {
      setError("Сначала нужно создать комментарий");
      return;
    }
    if (!file) return;

    const form = new FormData();
    form.append("commentId", String(commentId));
    form.append("file", file);

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/attachments/upload`, {
        method: "POST",
        headers: {
          // ВАЖНО: Content-Type НЕ ставим! fetch сам выставит boundary
          Authorization: `Bearer ${getToken()}`,
        },
        body: form,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `HTTP ${res.status}`);
      }

      const attachment = await res.json();
      onUploaded?.(attachment);

      // сброс инпута, чтобы можно было выбрать тот же файл ещё раз
      if (inputRef.current) inputRef.current.value = "";
    } catch (e) {
      console.error("upload error:", e);
      setError("Не удалось загрузить файл");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => upload(e.target.files?.[0])}
        disabled={loading}
      />

      <button
        type="button"
        onClick={pick}
        disabled={loading || !commentId}
        className={`text-xs px-3 py-1 rounded border ${
          loading || !commentId
            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
            : "bg-white hover:bg-gray-50 text-gray-700 border-gray-300"
        }`}
        title={!commentId ? "Сначала отправьте комментарий" : "Прикрепить файл"}
      >
        {loading ? "Загрузка..." : "📎 Прикрепить"}
      </button>

      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
