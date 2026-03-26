import { useState } from "react";
import { useAuth } from "../lib/auth";
import { trpc } from "../lib/api";
import { exportToExcel } from "../lib/excel";

interface MisReport {
  id: number;
  userId: number;
  userName?: string | null;
  userEmail?: string | null;
  reportDate: string;
  hoursWorked: string;
  tasksCompleted: string;
  titleReportsDone: number | null;
  mortgageDeedsDone: number | null;
  saleDeedsDone: number | null;
  courtVisits: number | null;
  clientMeetings: number | null;
  notes?: string | null;
  createdAt: Date | string;
}

const EMPTY_FORM = {
  reportDate: new Date().toISOString().split("T")[0],
  hoursWorked: "",
  tasksCompleted: "",
  courtVisits: "0",
  clientMeetings: "0",
  notes: "",
};

export default function MisReportPage() {
  const { user } = useAuth();
  const token = localStorage.getItem("sa_web_token") ?? "";
  const [tab, setTab] = useState<"my" | "team">("my");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { data: myReports = [], refetch: refetchMy } = trpc.mis.myReports.useQuery({ token });
  const { data: teamReports = [] } = trpc.mis.allReports.useQuery({ token }, { enabled: user?.role === "admin" });
  const { data: deedCounts } = trpc.mis.autoSummary.useQuery(
    { userId: user?.id ?? 0, reportDate: form.reportDate },
    { enabled: !!user }
  );
  const submitMutation = trpc.mis.submit.useMutation();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reportDate || !form.hoursWorked.trim() || !form.tasksCompleted.trim()) {
      setError("Report date, hours worked, and tasks completed are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await submitMutation.mutateAsync({
        token,
        reportDate: form.reportDate,
        hoursWorked: form.hoursWorked,
        tasksCompleted: form.tasksCompleted,
        titleReportsDone: deedCounts?.titleReports ?? 0,
        mortgageDeedsDone: deedCounts?.mortgageDeeds ?? 0,
        saleDeedsDone: deedCounts?.saleDeeds ?? 0,
        courtVisits: parseInt(form.courtVisits) || 0,
        clientMeetings: parseInt(form.clientMeetings) || 0,
        notes: form.notes || undefined,
      });
      await refetchMy();
      setShowModal(false);
      setForm({ ...EMPTY_FORM });
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to save report.");
    } finally {
      setSaving(false);
    }
  };

  const exportMyReports = () => {
    const data = (myReports as MisReport[]).map((r) => ({
      Date: r.reportDate,
      "Hours Worked": r.hoursWorked,
      "Tasks Completed": r.tasksCompleted,
      "Title Reports Done": r.titleReportsDone ?? 0,
      "Mortgage Deeds Done": r.mortgageDeedsDone ?? 0,
      "Sale Deeds Done": r.saleDeedsDone ?? 0,
      "Court Visits": r.courtVisits ?? 0,
      "Client Meetings": r.clientMeetings ?? 0,
      Notes: r.notes ?? "",
    }));
    exportToExcel(data, `My_MIS_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const exportTeamReports = () => {
    const data = (teamReports as MisReport[]).map((r) => ({
      Date: r.reportDate,
      "Team Member": r.userName ?? "",
      Email: r.userEmail ?? "",
      "Hours Worked": r.hoursWorked,
      "Tasks Completed": r.tasksCompleted,
      "Title Reports Done": r.titleReportsDone ?? 0,
      "Mortgage Deeds Done": r.mortgageDeedsDone ?? 0,
      "Sale Deeds Done": r.saleDeedsDone ?? 0,
      "Court Visits": r.courtVisits ?? 0,
      "Client Meetings": r.clientMeetings ?? 0,
      Notes: r.notes ?? "",
    }));
    exportToExcel(data, `Team_MIS_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">MIS Reports</h1>
          <p className="text-muted text-sm mt-1">Daily Management Information System reports</p>
        </div>
        <div className="flex gap-2">
          {tab === "my" ? (
            <button onClick={exportMyReports} className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors flex items-center gap-1.5">
              <span>📊</span> Export Excel
            </button>
          ) : (
            <button onClick={exportTeamReports} className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors flex items-center gap-1.5">
              <span>📊</span> Export Team Excel
            </button>
          )}
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors flex items-center gap-1.5">
            <span>+</span> Submit Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      {user?.role === "admin" && (
        <div className="flex gap-1 bg-surface rounded-xl p-1 mb-6 w-fit">
          <button onClick={() => setTab("my")} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "my" ? "bg-white text-primary shadow-sm" : "text-muted hover:text-gray-700"}`}>
            My Reports
          </button>
          <button onClick={() => setTab("team")} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === "team" ? "bg-white text-primary shadow-sm" : "text-muted hover:text-gray-700"}`}>
            Team Reports
          </button>
        </div>
      )}

      {/* My Reports Table */}
      {tab === "my" && (
        <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted">Date</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Hours</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Tasks</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Title Reports</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Mortgage Deeds</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Sale Deeds</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Court Visits</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Client Meetings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(myReports as MisReport[]).length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-muted">No reports submitted yet.</td>
                  </tr>
                ) : (
                  (myReports as MisReport[]).map((r) => (
                    <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{r.reportDate}</td>
                      <td className="px-4 py-3 text-gray-700">{r.hoursWorked}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.tasksCompleted}</td>
                      <td className="px-4 py-3 text-center">{r.titleReportsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.mortgageDeedsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.saleDeedsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.courtVisits ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.clientMeetings ?? 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Team Reports Table */}
      {tab === "team" && user?.role === "admin" && (
        <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted">Date</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Member</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Hours</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Tasks</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">TR</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">MD</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">SD</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Court</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted">Client</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(teamReports as MisReport[]).length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-muted">No team reports yet.</td>
                  </tr>
                ) : (
                  (teamReports as MisReport[]).map((r) => (
                    <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{r.reportDate}</td>
                      <td className="px-4 py-3 text-gray-700">{r.userName ?? "-"}</td>
                      <td className="px-4 py-3 text-gray-700">{r.hoursWorked}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.tasksCompleted}</td>
                      <td className="px-4 py-3 text-center">{r.titleReportsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.mortgageDeedsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.saleDeedsDone ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.courtVisits ?? 0}</td>
                      <td className="px-4 py-3 text-center">{r.clientMeetings ?? 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submit Report Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">Submit Daily MIS Report</h2>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-gray-700 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}

              {/* Auto-filled deed counts */}
              {deedCounts && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <p className="text-xs font-semibold text-blue-700 mb-2">Auto-filled from today's records:</p>
                  <div className="flex gap-4 text-xs text-blue-600">
                    <span>Title Reports: <strong>{deedCounts.titleReports}</strong></span>
                    <span>Mortgage Deeds: <strong>{deedCounts.mortgageDeeds}</strong></span>
                    <span>Sale Deeds: <strong>{deedCounts.saleDeeds}</strong></span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Report Date *</label>
                  <input
                    type="date"
                    value={form.reportDate}
                    onChange={(e) => setForm((f) => ({ ...f, reportDate: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Hours Worked *</label>
                  <input
                    type="text"
                    value={form.hoursWorked}
                    onChange={(e) => setForm((f) => ({ ...f, hoursWorked: e.target.value }))}
                    placeholder="e.g. 8"
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Court Visits</label>
                  <input
                    type="number"
                    min="0"
                    value={form.courtVisits}
                    onChange={(e) => setForm((f) => ({ ...f, courtVisits: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Client Meetings</label>
                  <input
                    type="number"
                    min="0"
                    value={form.clientMeetings}
                    onChange={(e) => setForm((f) => ({ ...f, clientMeetings: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Tasks Completed *</label>
                <textarea
                  value={form.tasksCompleted}
                  onChange={(e) => setForm((f) => ({ ...f, tasksCompleted: e.target.value }))}
                  rows={3}
                  placeholder="Describe tasks completed today..."
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  placeholder="Any additional notes..."
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-border rounded-xl text-sm font-semibold text-muted hover:bg-surface transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60">
                  {saving ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
