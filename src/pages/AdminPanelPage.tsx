import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";

interface AppUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date | string;
}

export default function AdminPanelPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const token = localStorage.getItem("sa_web_token") ?? "";
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const [resetting, setResetting] = useState(false);

  const { data: allMembers = [], refetch } = trpc.team.allMembers.useQuery(
    { token },
    { enabled: user?.role === "admin" }
  );
  const approveUserMutation = trpc.team.approveUser.useMutation();
  const resetPasswordMutation = trpc.appAuth.resetMemberPassword.useMutation();

  if (user?.role !== "admin") {
    navigate("/");
    return null;
  }

  const members = allMembers as AppUser[];
  const pending = members.filter((u) => u.status === "pending");
  const approved = members.filter((u) => u.status === "approved");
  const rejected = members.filter((u) => u.status === "rejected");

  const handleApprove = async (id: number) => {
    try {
      await approveUserMutation.mutateAsync({ token, userId: id, action: "approve" });
      await refetch();
    } catch {
      alert("Failed to approve user.");
    }
  };

  const handleReject = async (id: number) => {
    if (!confirm("Reject this user? They will not be able to access the app.")) return;
    try {
      await approveUserMutation.mutateAsync({ token, userId: id, action: "reject" });
      await refetch();
    } catch {
      alert("Failed to reject user.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUserId || !resetPassword.trim()) {
      setResetMsg("Select a member and enter a new password.");
      return;
    }
    if (resetPassword.length < 6) {
      setResetMsg("Password must be at least 6 characters.");
      return;
    }
    setResetting(true);
    setResetMsg("");
    try {
      await resetPasswordMutation.mutateAsync({ token, userId: resetUserId, newPassword: resetPassword });
      setResetMsg("Password reset successfully.");
      setResetUserId(null);
      setResetPassword("");
    } catch (e: unknown) {
      setResetMsg((e as Error).message || "Failed to reset password.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-muted text-sm mt-1">Manage team member access and settings</p>
      </div>

      {/* Pending Approvals */}
      <div className="bg-white rounded-2xl shadow-sm border border-border mb-6">
        <div className="p-5 border-b border-border flex items-center gap-2">
          <h2 className="text-base font-bold text-gray-900">Pending Approvals</h2>
          {pending.length > 0 && (
            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">{pending.length}</span>
          )}
        </div>
        {pending.length === 0 ? (
          <div className="p-8 text-center text-muted">
            <span className="text-3xl block mb-2">✅</span>
            No pending approvals
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pending.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold text-gray-900">{u.name}</p>
                  <p className="text-sm text-muted">{u.email}</p>
                  <p className="text-xs text-muted mt-0.5">Registered {new Date(u.createdAt).toLocaleDateString("en-IN")}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(u.id)}
                    className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleReject(u.id)}
                    className="px-4 py-2 bg-red-100 text-red-700 rounded-xl text-sm font-semibold hover:bg-red-200 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approved Members */}
      <div className="bg-white rounded-2xl shadow-sm border border-border mb-6">
        <div className="p-5 border-b border-border">
          <h2 className="text-base font-bold text-gray-900">Approved Members ({approved.length})</h2>
        </div>
        {approved.length === 0 ? (
          <div className="p-8 text-center text-muted">No approved members yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {approved.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-700 text-sm font-bold">
                      {u.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{u.name}</p>
                    <p className="text-sm text-muted">{u.email}</p>
                  </div>
                </div>
                <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">Active</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rejected Members */}
      {rejected.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-border mb-6">
          <div className="p-5 border-b border-border">
            <h2 className="text-base font-bold text-gray-900">Rejected Members ({rejected.length})</h2>
          </div>
          <div className="divide-y divide-border">
            {rejected.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold text-gray-900">{u.name}</p>
                  <p className="text-sm text-muted">{u.email}</p>
                </div>
                <button
                  onClick={() => handleApprove(u.id)}
                  className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-200 transition-colors"
                >
                  Re-approve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reset Password */}
      <div className="bg-white rounded-2xl shadow-sm border border-border">
        <div className="p-5 border-b border-border">
          <h2 className="text-base font-bold text-gray-900">Reset Member Password</h2>
          <p className="text-sm text-muted mt-0.5">Reset any team member's password</p>
        </div>
        <form onSubmit={handleResetPassword} className="p-5 space-y-4">
          {resetMsg && (
            <div className={`text-sm rounded-lg px-3 py-2 ${resetMsg.includes("success") ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
              {resetMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Select Member</label>
            <select
              value={resetUserId ?? ""}
              onChange={(e) => setResetUserId(e.target.value ? Number(e.target.value) : null)}
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white"
            >
              <option value="">Select a team member...</option>
              {approved.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">New Password</label>
            <input
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="New password (min. 6 characters)"
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={resetting}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
          >
            {resetting ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
