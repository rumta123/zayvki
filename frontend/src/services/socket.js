import { io } from "socket.io-client";

// Получаем userId из localStorage
const getUserId = () => {
  return localStorage.getItem("userId");
};

export const socket = io("http://localhost:3000", {
  withCredentials: true,
  transports: ["websocket"],
  query: {
    userId: getUserId(), // ✅ Передаём userId
  },
});

// Логирование для отладки
if (import.meta.env.DEV) {
  socket.on("connect", () => {
    console.log("✅ Socket connected!", {
      id: socket.id,
      userId: getUserId(),
    });
  });

  socket.on("disconnect", (reason) => {
    console.log("🔌 Socket disconnected:", reason);
  });

  socket.on("connect_error", (error) => {
    console.error("❌ Socket connection error:", error.message);
  });

  // Ловим все события для отладки
  socket.onAny((event, ...args) => {
    if (event !== "heartbeat") {
      console.log("📡 Socket event:", event, args[0]);
    }
  });
}

// Экспортируем функцию для обновления сокета при логине
export const updateSocketAuth = () => {
  const userId = getUserId();
  console.log("🔄 Updating socket with userId:", userId);

  if (socket.connected) {
    socket.disconnect();
  }

  // Обновляем query параметры
  socket.io.opts.query = { userId };
  socket.connect();
};
