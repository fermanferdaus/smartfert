import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

interface Props {
  title: string;
}

export default function Navbar({ title }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // TUTUP DROPDOWN KETIKA KLIK DI LUAR
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className="sticky top-5 sm:top-9 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-0">
        <div className="bg-white shadow-md rounded-2xl px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          {/* LEFT */}
          <div className="flex items-center gap-3">
            {/* LOGO */}
            <img src="/Logo.png" alt="SmartFert Logo" className="h-18 w-auto" />

            {/* TEXT */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-red-600 leading-tight">
                SmartFert
              </h1>
              <p className="text-xs text-gray-500">{title}</p>
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex items-center gap-3 relative" ref={ref}>
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-700">Hi, Admin</p>
              <p className="text-xs text-gray-500">Dashboard</p>
            </div>

            {/* AVATAR */}
            <button
              onClick={() => setOpen(!open)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-red-600 text-white flex items-center justify-center font-semibold"
            >
              A
            </button>

            {/* DROPDOWN */}
            {open && (
              <div className="absolute right-0 top-12 bg-white shadow-lg rounded-xl w-36 overflow-hidden">
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
