// Header.jsx
import React, { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import NotificationsBell from "./NotificationsBell";
const Header = () => {
  const auth = useContext(AuthContext);
  const { isLoggedIn, userName, logout } = auth || {};
  const navigate = useNavigate();

  const handleLogout = () => {
    console.log("Logout clicked");
    if (logout) {
      logout();
    }
    navigate("/login");
  };

  return (
    <header className="bg-blue-600 text-white shadow-md">
      <div className="container mx-auto flex justify-between items-center p-4">
        <div className="text-xl font-bold">Управление заявками</div>
        <nav className="space-x-4 flex items-center">
          <NotificationsBell />

          {isLoggedIn && (
            <div className="flex items-center space-x-4">
              <span className="text-sm">{userName}</span>
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-700 text-white py-2 px-4 rounded transition"
              >
                Выйти
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
