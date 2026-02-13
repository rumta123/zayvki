import React, { useState } from "react";
import { commentsService } from "../services/apiService";

export default function RequestDetail({ request, onClose }) {
  const [comments, setComments] = useState(request?.comments || []);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setLoading(true);
      const comment = await commentsService.create({
        requestId: request.id,
        authorId: "1", // hardcoded for now
        body: newComment,
      });
      setComments([...comments, comment]);
      setNewComment("");
      alert("Комментарий добавлен!");
    } catch (err) {
      console.error("Ошибка:", err);
      alert("Ошибка добавления комментария");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Заявка #{request.id}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="mb-4">
          <p className="font-semibold">{request.subject}</p>
          <p className="text-gray-600 text-sm mt-2">{request.description}</p>
        </div>

        <div className="mb-4">
          <h3 className="font-semibold mb-2">Комментарии</h3>
          <div className="space-y-2 mb-4 bg-gray-50 p-2 rounded max-h-40 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-sm text-gray-500">Нет комментариев</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="text-sm">
                  <strong>{c.authorId}</strong>: {c.body}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Добавить комментарий..."
              className="flex-1 border rounded px-3 py-2 text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm"
            >
              Отправить
            </button>
          </form>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded"
        >
          Закрыть
        </button>
      </div>
    </div>
  );
}
