import { useState } from "react";
import { Lock, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";

const API = import.meta.env.VITE_API_URL;

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Login gagal");
      }

      // ✅ simpan token & user
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        {/* LOGO */}
        <div className="text-center mb-8">
          <img
            src="/Logo.png"
            alt="SmartFert Logo"
            className="mx-auto mb-3 h-25 w-auto"
          />

          <h1 className="text-3xl font-bold text-red-600">SmartFert</h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitoring Mesin Pencacah
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">
            {error}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleLogin} className="space-y-5">
          {/* USERNAME */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Username</label>
            <div className="relative">
              <User
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                className="
                  w-full pl-10 pr-3 py-3
                  border border-gray-200 rounded-xl
                  focus:outline-none focus:ring-2 focus:ring-red-500/30
                  text-sm
                "
                required
              />
            </div>
          </div>

          {/* PASSWORD */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Password</label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="
                  w-full pl-10 pr-3 py-3
                  border border-gray-200 rounded-xl
                  focus:outline-none focus:ring-2 focus:ring-red-500/30
                  text-sm
                "
                required
              />
            </div>
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="
              w-full bg-red-600 hover:bg-red-700
              text-white font-semibold py-3 rounded-xl
              transition active:scale-[0.98]
              disabled:opacity-70 disabled:cursor-not-allowed
            "
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        {/* FOOTER */}
        <p className="text-xs text-gray-500 text-center mt-6">
          © {new Date().getFullYear()} SmartFert
        </p>
      </div>
    </AuthLayout>
  );
}
