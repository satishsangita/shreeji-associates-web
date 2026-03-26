import { useState } from "react";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";
import { exportToExcel } from "../lib/excel";

interface Task {
  id: number;
  title: string;
  description?: string | null;
  assignedTo: number;
  assignedBy: number;
  priority: "low" | "medium" | "high";
  status: "pending" | "in_progress" | "completed";
  dueDate?: string | null;
  createdAt: Date | string;
  completedAt?: Date | string | null;
}

interface TeamMember {
  id: number;
  name: string;
  email: string;
  status: string;
}

const EMPTY_FORM = {
  title: "",
  description: "",
  assignedTo: "" as string | number,
  priority: "medium" as "low" | "medium" | "high",
  dueDate: new Date().toISOString().split("T")[0],
};

export default function TasksPage() {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "in_progress" | "completed">("all");

  const { data: myTasks = [], refetch } = trpc.tasks.listForUser.useQuery(
    { userId: user?.id ?? 0 },
    { enabled: !!user && user.role !== "admin" }
  );
  const { data: allTasks = [], refetch: refetchAll } = trpc.tasks.listAll.useQuery(undefined, { enabled: user?.role === "admin" });
  const { data: teamMembers = [] } = trpc.team.allMembers.useQuery(
    { token: localStorage.getItem("sa_web_token") ?? "" },
    { enabled: user?.role === "admin" }
  );
  const createMutation = trpc.tasks.create.useMutation();
  const updateStatusMutation = trpc.tasks.updateStatus.useMutation();
  const deleteMutation = trpc.tasks.delete.useMutation();

  const rawTasks = user?.role === "admin" ? (allTasks as Task[]) : (myTasks as Task[]);
  const displayTasks = rawTasks.filter((t) => filter === "all" || t.status === filter);

  // Build a map of userId -> name from team members
  const memberMap = new Map<number, string>();
  (teamMembers as TeamMember[]).forEach((m) => memberMap.set(m.id, m.name));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.assignedTo) {
      setError("Title and assignee are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createMutation.mutateAsync({
        title: form.title.trim(),
        description: form.description || undefined,
        assignedTo: Number(form.assignedTo),
        assignedBy: user?.id ?? 0,
        dueDate: form.dueDate || undefined,
        priority: form.priority,
      });
      await refetchAll();
      setShowModal(false);
      setForm({ ...EMPTY_FORM });
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to create task.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (id: number, status: "pending" | "in_progress" | "completed") => {
    try {
      await updateStatusMutation.mutateAsync({ id, status });
      await refetch();
      await refetchAll();
    } catch {
      alert("Failed to update status.");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this task?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      await refetch();
      await refetchAll();
    } catch {
      alert("Failed to delete.");
    }
  };

  const handleExport = () => {
    const data = displayTasks.map((t) => ({
      "Task Title": t.title,
      Description: t.description ?? "",
      "Assigned To": memberMap.get(t.assignedTo) ?? String(t.assignedTo),
      Priority: t.priority,
      Status: t.status,
      "Due Date": t.dueDate ?? "",
      "Created At": t.createdAt ? new Date(t.createdAt).toLocaleDateString("en-IN") : "",
      "Completed At": t.completedAt ? new Date(t.completedAt).toLocaleDateString("en-IN") : "",
    }));
    exportToExcel(data, `Tasks_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const priorityBadge = (p: string) => {
    const cls = p === "high" ? "bg-red-100 text-red-700" : p === "medium" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700";
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{p}</span>;
  };

  const statusBadge = (s: string) => {
    const cls = s === "completed" ? "bg-green-100 text-green-700" : s === "in_progress" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600";
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{s.replace("_", " ")}</span>;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-muted text-sm mt-1">{displayTasks.length} {filter === "all" ? "total" : filter.replace("_", " ")} tasks</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors">
            <span>📥</span> Export Excel
          </button>
          {user?.role === "admin" && (
            <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors">
              <span>+</span> Assign Task
            </button>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-surface rounded-xl p-1 mb-6 w-fit">
        {(["all", "pending", "in_progress", "completed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${filter === f ? "bg-white text-primary shadow-sm" : "text-muted hover:text-gray-700"}`}
          >
            {f === "all" ? "All" : f.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="text-left px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Title</th>
                {user?.role === "admin" && <th className="text-left px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Assigned To</th>}
                <th className="text-left px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Priority</th>
                <th className="text-left px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Due Date</th>
                <th className="text-right px-4 py-3 font-semibold text-muted text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayTasks.length === 0 ? (
                <tr>
                  <td colSpan={user?.role === "admin" ? 6 : 5} className="text-center py-12 text-muted">
                    No {filter !== "all" ? filter.replace("_", " ") : ""} tasks found.
                  </td>
                </tr>
              ) : (
                displayTasks.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-surface/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{t.title}</p>
                      {t.description && <p className="text-xs text-muted mt-0.5 max-w-xs truncate">{t.description}</p>}
                    </td>
                    {user?.role === "admin" && (
                      <td className="px-4 py-3 text-muted">{memberMap.get(t.assignedTo) ?? `User #${t.assignedTo}`}</td>
                    )}
                    <td className="px-4 py-3">{priorityBadge(t.priority)}</td>
                    <td className="px-4 py-3">{statusBadge(t.status)}</td>
                    <td className="px-4 py-3 text-muted">{t.dueDate ?? "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {t.status !== "completed" && (
                          <select
                            value={t.status}
                            onChange={(e) => handleStatusUpdate(t.id, e.target.value as "pending" | "in_progress" | "completed")}
                            className="text-xs border border-border rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        )}
                        {user?.role === "admin" && (
                          <button onClick={() => handleDelete(t.id)} className="text-error hover:underline text-xs font-medium">Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Task Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-bold text-gray-900">Assign New Task</h2>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-gray-700 text-xl">✕</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}

              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Task Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Enter task title"
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Task description..."
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Assign To *</label>
                <select
                  value={String(form.assignedTo)}
                  onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))}
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white"
                >
                  <option value="">Select team member...</option>
                  {(teamMembers as TeamMember[]).filter((m) => m.status === "approved").map((m) => (
                    <option key={m.id} value={String(m.id)}>{m.name} ({m.email})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as "low" | "medium" | "high" }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-border rounded-xl text-sm font-semibold text-muted hover:bg-surface transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60">
                  {saving ? "Assigning..." : "Assign Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
