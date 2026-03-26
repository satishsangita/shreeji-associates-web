import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const token = localStorage.getItem("sa_web_token") ?? "";

  const [name, setName] = useState(user?.name ?? "");
  const [nameMsg, setNameMsg] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const updateNameMutation = trpc.appAuth.updateName.useMutation();
  const changePasswordMutation = trpc.appAuth.changePassword.useMutation();

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameMsg("Name cannot be empty.");
      return;
    }
    setSavingName(true);
    setNameMsg("");
    try {
      await updateNameMutation.mutateAsync({ token, name: name.trim() });
      updateUser({ name: name.trim() });
      setNameMsg("Name updated successfully.");
    } catch (e: unknown) {
      setNameMsg((e as Error).message || "Failed to update name.");
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) {
      setPwMsg("All fields are required.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg("New passwords do not match.");
      return;
    }
    if (newPw.length < 6) {
      setPwMsg("New password must be at least 6 characters.");
      return;
    }
    setSavingPw(true);
    setPwMsg("");
    try {
      await changePasswordMutation.mutateAsync({ token, currentPassword: currentPw, newPassword: newPw });
      setPwMsg("Password changed successfully.");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (e: unknown) {
      setPwMsg((e as Error).message || "Failed to change password.");
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="text-muted text-sm mt-1">Manage your account settings</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-6 mb-6 flex items-center gap-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
          <span className="text-primary text-xl font-bold">{initials}</span>
        </div>
        <div>
          <p className="text-lg font-bold text-gray-900">{user?.name}</p>
          <p className="text-sm text-muted">{user?.email}</p>
          <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${user?.role === "admin" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>
            {user?.role === "admin" ? "Admin" : "Team Member"}
          </span>
        </div>
      </div>

      {/* Update Name */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-6 mb-6">
        <h2 className="text-base font-bold text-gray-900 mb-4">Update Name</h2>
        <form onSubmit={handleUpdateName} className="space-y-4">
          {nameMsg && (
            <div className={`text-sm rounded-lg px-3 py-2 ${nameMsg.includes("success") ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
              {nameMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              placeholder="Your full name"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
          >
            {savingName ? "Saving..." : "Update Name"}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-6 mb-6">
        <h2 className="text-base font-bold text-gray-900 mb-4">Change Password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          {pwMsg && (
            <div className={`text-sm rounded-lg px-3 py-2 ${pwMsg.includes("success") ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
              {pwMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Current Password</label>
            <input
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              placeholder="Enter current password"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">New Password</label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              placeholder="New password (min. 6 characters)"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              placeholder="Confirm new password"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
          >
            {savingPw ? "Changing..." : "Change Password"}
          </button>
        </form>
      </div>

      {/* Logout */}
      <div className="bg-white rounded-2xl shadow-sm border border-border p-6">
        <h2 className="text-base font-bold text-gray-900 mb-2">Sign Out</h2>
        <p className="text-sm text-muted mb-4">You will be redirected to the login page.</p>
        <button
          onClick={handleLogout}
          className="px-6 py-2.5 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-semibold hover:bg-red-100 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
