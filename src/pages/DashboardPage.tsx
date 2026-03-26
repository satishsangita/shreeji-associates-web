import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";

interface TitleReport {
  id: number;
  partyName: string;
  bankName: string;
  createdAt: Date | string;
}

interface Task {
  id: number;
  title: string;
  priority: string;
  status: string;
  dueDate?: string | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: titleReports = [] } = trpc.titleReports.list.useQuery();
  const { data: mortgageDeeds = [] } = trpc.mortgageDeeds.list.useQuery();
  const { data: saleDeeds = [] } = trpc.saleDeeds.list.useQuery();
  const { data: tasks = [] } = trpc.tasks.listForUser.useQuery(
    { userId: user?.id ?? 0 },
    { enabled: !!user }
  );

  const stats = [
    { label: "Title Reports", count: (titleReports as TitleReport[]).length, icon: "📄", color: "bg-blue-50 text-blue-600", path: "/title-report" },
    { label: "Mortgage Deeds", count: (mortgageDeeds as unknown[]).length, icon: "🏦", color: "bg-green-50 text-green-600", path: "/mortgage-deed" },
    { label: "Sale Deeds", count: (saleDeeds as unknown[]).length, icon: "🤝", color: "bg-purple-50 text-purple-600", path: "/sale-deed" },
    { label: "My Tasks", count: (tasks as Task[]).length, icon: "✅", color: "bg-amber-50 text-amber-600", path: "/tasks" },
  ];

  const quickActions = [
    { label: "New Title Report", icon: "📄", path: "/title-report", color: "bg-blue-600 hover:bg-blue-700" },
    { label: "New Mortgage Deed", icon: "🏦", path: "/mortgage-deed", color: "bg-green-600 hover:bg-green-700" },
    { label: "New Sale Deed", icon: "🤝", path: "/sale-deed", color: "bg-purple-600 hover:bg-purple-700" },
    { label: "AI Legal Assistant", icon: "🤖", path: "/ai-assistant", color: "bg-indigo-600 hover:bg-indigo-700" },
    { label: "MIS Report", icon: "📊", path: "/mis-report", color: "bg-orange-600 hover:bg-orange-700" },
    { label: "View Tasks", icon: "✅", path: "/tasks", color: "bg-teal-600 hover:bg-teal-700" },
  ];

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(" ")[0] ?? "User"} 👋
        </h1>
        <p className="text-muted text-sm mt-1">{today}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => navigate(stat.path)}
            className="bg-white rounded-2xl p-5 shadow-sm border border-border hover:shadow-md transition-all text-left group"
          >
            <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center mb-3`}>
              <span className="text-xl">{stat.icon}</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.count}</p>
            <p className="text-muted text-sm mt-0.5">{stat.label}</p>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-border mb-6">
        <h2 className="text-base font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              className={`${action.color} text-white rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2 transition-colors`}
            >
              <span>{action.icon}</span>
              {action.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-border">
          <h2 className="text-base font-bold text-gray-900 mb-4">Recent Title Reports</h2>
          {(titleReports as TitleReport[]).length > 0 ? (
            <div className="space-y-3">
              {(titleReports as TitleReport[]).slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{r.partyName}</p>
                    <p className="text-xs text-muted">{r.bankName}</p>
                  </div>
                  <span className="text-xs text-muted">{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted text-sm">No title reports yet.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-border">
          <h2 className="text-base font-bold text-gray-900 mb-4">Recent Tasks</h2>
          {(tasks as Task[]).length > 0 ? (
            <div className="space-y-3">
              {(tasks as Task[]).slice(0, 5).map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t.title}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      t.priority === "high" ? "bg-red-100 text-red-700" :
                      t.priority === "medium" ? "bg-amber-100 text-amber-700" :
                      "bg-green-100 text-green-700"
                    }`}>{t.priority}</span>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    t.status === "completed" ? "bg-green-100 text-green-700" :
                    t.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>{t.status.replace("_", " ")}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted text-sm">No tasks assigned yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
