import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPw, setShowPw] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Register form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regError, setRegError] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccess, setRegSuccess] = useState(false);

  const loginMutation = trpc.appAuth.login.useMutation();
  const registerMutation = trpc.appAuth.register.useMutation();

  if (user && user.status === "approved") {
    navigate("/");
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please enter email and password.");
      return;
    }
    setLoginLoading(true);
    setLoginError("");
    try {
      const result = await loginMutation.mutateAsync({ email: loginEmail.trim().toLowerCase(), password: loginPassword });
      login(
        { id: result.user.id, name: result.user.name, email: result.user.email, role: result.user.role, status: result.user.status },
        result.token
      );
      navigate("/");
    } catch (e: unknown) {
      setLoginError((e as Error).message || "Invalid email or password.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setRegError("All fields are required.");
      return;
    }
    if (regPassword.length < 6) {
      setRegError("Password must be at least 6 characters.");
      return;
    }
    setRegLoading(true);
    setRegError("");
    try {
      const result = await registerMutation.mutateAsync({ name: regName.trim(), email: regEmail.trim().toLowerCase(), password: regPassword });
      if (result.user.status === "approved") {
        login(
          { id: result.user.id, name: result.user.name, email: result.user.email, role: result.user.role, status: "approved" },
          result.token
        );
        navigate("/");
      } else {
        setRegSuccess(true);
      }
    } catch (e: unknown) {
      setRegError((e as Error).message || "Registration failed.");
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-primary-light flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <span className="text-primary font-bold text-2xl">SA</span>
          </div>
          <h1 className="text-white text-2xl font-bold">Shreeji Associates</h1>
          <p className="text-white/60 text-sm mt-1">Legal Document Management</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-border">
            <button
              onClick={() => setTab("login")}
              className={`flex-1 py-4 text-sm font-semibold transition-colors ${tab === "login" ? "text-primary border-b-2 border-primary" : "text-muted hover:text-gray-700"}`}
            >
              Sign In
            </button>
            <button
              onClick={() => setTab("register")}
              className={`flex-1 py-4 text-sm font-semibold transition-colors ${tab === "register" ? "text-primary border-b-2 border-primary" : "text-muted hover:text-gray-700"}`}
            >
              Register
            </button>
          </div>

          <div className="p-6">
            {tab === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Welcome Back</h2>
                  <p className="text-muted text-sm mt-1">Sign in to your account</p>
                </div>
                {loginError && (
                  <div className="bg-error/10 border border-error/20 text-error text-sm rounded-lg px-3 py-2">{loginError}</div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary pr-10"
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-gray-700">
                      {showPw ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary-light transition-colors disabled:opacity-60"
                >
                  {loginLoading ? "Signing in..." : "Sign In"}
                </button>
                <p className="text-center text-sm text-muted">
                  Don't have an account?{" "}
                  <button type="button" onClick={() => setTab("register")} className="text-primary font-semibold hover:underline">
                    Register here
                  </button>
                </p>
              </form>
            ) : regSuccess ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 bg-warning/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">⏳</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Registration Submitted</h3>
                <p className="text-muted text-sm mb-4">Your account is pending admin approval. You'll be able to log in once approved.</p>
                <button onClick={() => { setTab("login"); setRegSuccess(false); }} className="text-primary text-sm font-semibold hover:underline">
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Create Account</h2>
                  <p className="text-muted text-sm mt-1">Register to join the team</p>
                </div>
                {regError && (
                  <div className="bg-error/10 border border-error/20 text-error text-sm rounded-lg px-3 py-2">{regError}</div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? "text" : "password"}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary pr-10"
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-gray-700">
                      {showPw ? "🙈" : "👁️"}
                    </button>
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700">
                  After registering, your account will be reviewed by the admin before you can access the app.
                </div>
                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary-light transition-colors disabled:opacity-60"
                >
                  {regLoading ? "Creating Account..." : "Create Account"}
                </button>
                <p className="text-center text-sm text-muted">
                  Already have an account?{" "}
                  <button type="button" onClick={() => setTab("login")} className="text-primary font-semibold hover:underline">
                    Sign in
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
