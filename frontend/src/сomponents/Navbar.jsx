// src/components/Navbar.jsx
import { useUnreadCounts } from "../hooks/useUnreadCounts";

export default function Navbar() {
  const { unreadRequests, unreadComments } = useUnreadCounts();

  return (
    <nav className="bg-gray-800 text-white p-4">
      <ul className="flex space-x-6">
        <li>
          <a href="/requests" className="relative">
            Заявки
            {unreadRequests > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {unreadRequests}
              </span>
            )}
          </a>
        </li>
        <li>
          <a href="/messages" className="relative">
            Сообщения
            {unreadComments > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {unreadComments}
              </span>
            )}
          </a>
        </li>
      </ul>
    </nav>
  );
}
