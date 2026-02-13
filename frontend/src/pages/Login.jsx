import React, { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth"; // Импортируем хук контекста
import { useNavigate } from "react-router-dom"; // Импортируем useNavigate
import AuthForm from "../сomponents/AuthForm"; // Путь зависит от структуры вашего проекта

function Login() {
  const [isLoginMode] = useState(true);
  const { login, isLoggedIn } = useAuth(); // Получаем функцию login из контекста
  const navigate = useNavigate(); // Хук для навигации

  useEffect(() => {
    if (isLoggedIn) {
      // Если пользователь авторизован, переходим на страницу Dashboard
      navigate("/dashboard");
    }
  }, [isLoggedIn, navigate]); // Эффект срабатывает при изменении isLoggedIn

  const handleAuth = async (email, password, additionalData = {}) => {
    const endpoint = isLoginMode
      ? "http://localhost:3000/auth/login"
      : "http://localhost:3000/auth/register";

    const data = isLoginMode
      ? { email, password }
      : {
          email,
          password,
          name: additionalData.name,
          phone: additionalData.phone,
          role: additionalData.role, // Добавляем роль при регистрации
        };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText);
      }

      if (isLoginMode) {
        const result = await response.json();
        console.log("✅ Полный ответ от /auth/login:", result);
        console.log("🔑 access_token:", result.access_token);
        const name = result.user.name || result.user.email;
        const role = result.user.roles?.[0]?.name || "user"; // ← Строка!
        const token = result.access_token; // ✅ получаем токен

        if (!token) {
          throw new Error("Сервер не вернул токен авторизации");
        }

        const userId = result.user.id; // ← получите userId
        login(name, role, token, userId); // ← передайте 4 аргумента
        navigate("/dashboard");
      } else {
        alert("Регистрация успешна. Теперь вы можете войти.");
      }
    } catch (error) {
      console.error("Ошибка авторизации:", error.message);
      alert("Ошибка авторизации: " + error.message);
    }
  };

  return (
    <div style={styles.wrapper}>
      <AuthForm isLoginMode={isLoginMode} onSubmit={handleAuth} />
    </div>
  );
}

const styles = {
  wrapper: {
    fontFamily: "Arial, sans-serif",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    margin: 0,
    backgroundColor: "#f9f9f9",
  },
  switchButton: {
    marginTop: 10,
    padding: "10px",
    backgroundColor: "#ccc",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    width: "300px",
    textAlign: "center",
  },
};

export default Login;
