// src/сomponents/CommentForm.jsx
import React, { useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth";

import { commentsService } from "../services/apiService";

// если у тебя другой адрес бэка — поменяй
const API_BASE = "http://localhost:3000";

function getToken() {
  return localStorage.getItem("token") || localStorage.getItem("accessToken");
}

async function uploadAttachment({ commentId, file }) {
  const form = new FormData();
  form.append("commentId", String(commentId));
  form.append("file", file);

  const res = await fetch(`${API_BASE}/attachments/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getToken()}`,
      // Content-Type НЕ ставим!
    },
    body: form,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }

  return res.json();
}

export default function CommentForm({ requestId, onCommentCreated }) {
  const { userId, role } = useAuth();

  const [body, setBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const [files, setFiles] = useState([]); // выбранные файлы
  const inputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSend = useMemo(() => {
    return !!userId && !!requestId && !!body.trim() && !loading;
  }, [userId, requestId, body, loading]);

  const pickFiles = () => inputRef.current?.click();

  const onSelectFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    // добавляем к текущим
    setFiles((prev) => {
      const merged = [...prev, ...selected];
      // ограничим дубликаты по name+size (не идеально, но норм)
      const uniq = [];
      const seen = new Set();
      for (const f of merged) {
        const key = `${f.name}-${f.size}`;
        if (seen.has(key)) continue;
        seen.add(key);
        uniq.push(f);
      }
      return uniq;
    });

    // сброс чтобы можно было выбрать тот же файл снова
    e.target.value = "";
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!body.trim()) {
      setError("Текст комментария не может быть пустым");
      return;
    }
    if (!userId) {
      setError("Вы не авторизованы");
      return;
    }

    setLoading(true);
    try {
      // 1) создаём комментарий
      const createdComment = await commentsService.create({
        requestId: String(requestId),
        authorId: String(userId),
        body: body.trim(),
        isInternal,
      });

      // 2) локально добавим коммент сразу в UI
      onCommentCreated?.(createdComment);

      // 3) загружаем файлы (если есть)
      if (files.length > 0) {
        try {
          // грузим параллельно
          const uploaded = await Promise.all(
            files.map((file) =>
              uploadAttachment({ commentId: createdComment.id, file }),
            ),
          );

          // ✅ добавим вложения прямо в returned comment (чтобы сразу было видно у автора)
          const attachments = uploaded.filter(Boolean);
          const updatedComment = {
            ...createdComment,
            attachments: attachments,
          };

          // ещё раз пробросим наружу — RequestsPage уже защищён от дубля по id
          onCommentCreated?.(updatedComment);
        } catch (upErr) {
          console.error("upload attachments error:", upErr);
          // коммент уже создан — просто предупреждаем
          setError("Комментарий отправлен, но файлы загрузить не удалось");
        }
      }

      // 4) очистка формы
      setBody("");
      setIsInternal(false);
      setFiles([]);
    } catch (err) {
      console.error("Ошибка при создании комментария:", err);
      setError("Не удалось отправить комментарий. Попробуйте позже.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 p-4 border border-gray-200 rounded-lg bg-gray-50"
    >
      <div className="flex items-start gap-3">
        <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-medium text-sm">
          {userId?.[0]?.toUpperCase() || "?"}
        </div>

        <div className="flex-grow">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Напишите комментарий..."
            className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 ${
              error
                ? "border-red-500 focus:ring-red-200"
                : "border-gray-300 focus:ring-blue-200"
            }`}
            rows={3}
            disabled={loading}
          />

          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

          {/* --- файлы --- */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              multiple
              onChange={onSelectFiles}
              disabled={loading}
            />

            <button
              type="button"
              onClick={pickFiles}
              disabled={loading}
              className={`text-xs px-3 py-2 rounded-md border ${
                loading
                  ? "bg-gray-200 text-gray-500 border-gray-200 cursor-not-allowed"
                  : "bg-white hover:bg-gray-50 text-gray-700 border-gray-300"
              }`}
              title="Прикрепить файлы"
            >
              📎 Прикрепить файлы
            </button>

            {files.length > 0 && (
              <span className="text-xs text-gray-600">
                Выбрано: {files.length}
              </span>
            )}
          </div>

          {files.length > 0 && (
            <div className="mt-2 space-y-1">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${f.size}-${idx}`}
                  className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded px-2 py-1"
                >
                  <span className="text-xs text-gray-700 truncate">
                    📎 {f.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-xs text-red-600 hover:underline"
                    disabled={loading}
                  >
                    убрать
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {role !== "user" && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="rounded"
                />
                Внутренний комментарий (виден только сотрудникам)
              </label>
            )}

            <button
              type="submit"
              disabled={!canSend}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                !canSend
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {loading ? "Отправка..." : "Отправить"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
