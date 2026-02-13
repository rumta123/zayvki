// src/context/AuthContext.jsx
import React, { createContext, useState, useEffect } from "react";
import Cookies from "js-cookie";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");
  const [role, setRole] = useState("user"); // по умолчанию "user"
  const [token, setToken] = useState("");
  const [userId, setUserId] = useState(null);

  // Восстановление сессии при старте
  useEffect(() => {
    const storedIsLoggedIn = Cookies.get("isLoggedIn") === "true";
    const storedUserName = Cookies.get("userName");
    const storedRole = Cookies.get("role");
    const storedToken = Cookies.get("token");
    const storedUserId = Cookies.get("userId");

    console.log("AuthContext: Restoring session from cookies:", {
      storedIsLoggedIn,
      storedUserName,
      storedRole,
      storedUserId,
    });

    // Защита от "[object Object]" и пустых значений
    let safeRole = "user";
    if (storedRole && storedRole !== "[object Object]") {
      safeRole = storedRole;
    }

    if (storedIsLoggedIn && storedToken) {
      setIsLoggedIn(true);
      setUserName(storedUserName || "");
      setRole(safeRole);
      setToken(storedToken);
      setUserId(storedUserId || null);
      console.log("✅ Session restored successfully with role:", safeRole);
    }
  }, []);

  // Функция входа
  const login = (name, userRole, userToken, userIdParam) => {
    // 🔒 Гарантируем, что роль — строка
    let safeRole = "user";

    if (typeof userRole === "string") {
      safeRole = userRole;
    } else if (userRole && typeof userRole === "object" && userRole.name) {
      safeRole = userRole.name;
    } else if (userRole && typeof userRole === "object" && userRole.code) {
      safeRole = userRole.code;
    }
    // Если ничего не подошло — остаётся "user"

    console.log("🔐 AuthContext.login() вызван с:", {
      name,
      userRole,
      resolvedRole: safeRole,
      token: userToken,
      userId: userIdParam,
    });

    // Обновляем состояние
    setIsLoggedIn(true);
    setUserName(name);
    setRole(safeRole);
    setToken(userToken);
    setUserId(userIdParam);

    // Сохраняем в куки (только строки!)
    Cookies.set("isLoggedIn", "true", { expires: 365 });
    Cookies.set("userName", name, { expires: 365 });
    Cookies.set("role", safeRole, { expires: 365 });
    Cookies.set("token", userToken, { expires: 365 });
    Cookies.set("userId", String(userIdParam), { expires: 365 });

    // Также в localStorage (для API)
    localStorage.setItem("token", userToken);
    localStorage.setItem("userId", String(userIdParam));

    console.log("✅ Login successful. Role saved as:", safeRole);
  };

  // Функция выхода
  const logout = () => {
    setIsLoggedIn(false);
    setUserName("");
    setRole("user");
    setToken("");
    setUserId(null);

    // Удаляем куки
    Cookies.remove("isLoggedIn");
    Cookies.remove("userName");
    Cookies.remove("role");
    Cookies.remove("token");
    Cookies.remove("userId");

    // Удаляем из localStorage
    localStorage.removeItem("token");
    localStorage.removeItem("userId");

    console.log("🚪 User logged out");
  };

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        userName,
        role,
        token,
        userId,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext };