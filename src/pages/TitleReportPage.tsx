import { useState } from "react";
import { trpc } from "../lib/api";
import { exportToExcel } from "../lib/excel";

interface TitleReport {
  id: number;
  srNo: string;
  bankName: string;
  partyName: string;
  loanNumber: string;
  propertyDetails: string;
  createdAt: Date | string;
}

const EMPTY_FORM = {
  srNo: "",
  bankName: "",
  partyName: "",
  loanNumber: "",
  propertyDetails: "",
};

export default function TitleReportPage() {
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const { data: reports = [], refetch } = trpc.titleReports.list.useQuery();
  const createMutation = trpc.titleReports.create.useMutation();
  const updateMutation = trpc.titleReports.update.useMutation();
  const deleteMutation = trpc.titleReports.delete.useMutation();

  const filtered = (reports as TitleReport[]).filter(
    (r) =>
      r.partyName?.toLowerCase().includes(search.toLowerCase()) ||
      r.bankName?.toLowerCase().includes(search.toLowerCase()) ||
      r.srNo?.toLowerCase().includes(search.toLowerCase()) ||
      r.loanNumber?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm({ ...EMPTY_FORM });
    setEditId(null);
    setError("");
    setShowModal(true);
  };

  const openEdit = (r: TitleReport) => {
    setForm({
      srNo: r.srNo ?? "",
      bankName: r.bankName ?? "",
      partyName: r.partyName ?? "",
      loanNumber: r.loanNumber ?? "",
      propertyDetails: r.propertyDetails ?? "",
    });
    setEditId(r.id);
    setError("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.srNo.trim() || !form.bankName.trim() || !form.partyName.trim() || !form.loanNumber.trim() || !form.propertyDetails.trim()) {
      setError("All fields are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (editId !== null) {
        await updateMutation.mutateAsync({ id: editId, ...form });
      } else {
        await createMutation.mutateAsync(form);
      }
      await refetch();
      setShowModal(false);
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this title report?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      await refetch();
    } catch {
      alert("Failed to delete.");
    }
  };

  const handleExport = () => {
    const data = (reports as TitleReport[]).map((r) => ({
      "Sr. No.": r.srNo,
      "Bank Name": r.bankName,
      "Party Name": r.partyName,
      "Loan Number": r.loanNumber,
      "Property Details": r.propertyDetails,
      "Created At": r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : "",
    }));
    exportToExcel(data, "Title_Reports.xlsx");
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Title Reports</h1>
          <p className="text-muted text-sm mt-1">{(reports as TitleReport[]).length} records total</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors flex items-center gap-1.5"
          >
            <span>📊</span> Export Excel
          </button>
          <button
            onClick={openAdd}
            className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors flex items-center gap-1.5"
          >
            <span>+</span> Add Report
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by party name, bank, Sr. No., loan number..."
          className="w-full max-w-md border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="text-left px-4 py-3 font-semibold text-muted">Sr. No.</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Bank Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Party Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Loan Number</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Property Details</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Created</th>
                <th className="text-right px-4 py-3 font-semibold text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted">
                    {search ? "No matching records found." : "No title reports yet. Click 'Add Report' to create one."}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{r.srNo}</td>
                    <td className="px-4 py-3 text-gray-700">{r.bankName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.partyName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.loanNumber}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.propertyDetails}</td>
                    <td className="px-4 py-3 text-muted text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : ""}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(r)}
                          className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">{editId !== null ? "Edit Title Report" : "Add Title Report"}</h2>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-gray-700 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Sr. No. *</label>
                  <input
                    type="text"
                    value={form.srNo}
                    onChange={(e) => setForm((f) => ({ ...f, srNo: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    placeholder="e.g. TR-001"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Bank Name *</label>
                  <input
                    type="text"
                    value={form.bankName}
                    onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    placeholder="Bank name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Party Name *</label>
                  <input
                    type="text"
                    value={form.partyName}
                    onChange={(e) => setForm((f) => ({ ...f, partyName: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    placeholder="Party / applicant name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Loan Number *</label>
                  <input
                    type="text"
                    value={form.loanNumber}
                    onChange={(e) => setForm((f) => ({ ...f, loanNumber: e.target.value }))}
                    className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    placeholder="Loan / file number"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Property Details *</label>
                <textarea
                  value={form.propertyDetails}
                  onChange={(e) => setForm((f) => ({ ...f, propertyDetails: e.target.value }))}
                  rows={3}
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                  placeholder="Survey number, village, taluka, district..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-border rounded-xl text-sm font-semibold text-muted hover:bg-surface transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
                >
                  {saving ? "Saving..." : editId !== null ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
