import { useState } from "react";
import { trpc } from "../lib/api";
import { exportToExcel } from "../lib/excel";

interface MortgageDeed {
  id: number;
  partyName: string;
  bankName: string;
  loanAmount: string;
  partyMobile: string;
  propertyDetails: string;
  paymentDetails?: string | null;
  appointmentDate?: string | null;
  mortgageDeedNumber?: string | null;
  subRegistrarOffice?: string | null;
  mortgagePaymentScreenshot?: string | null;
  mortgageReference?: string | null;
  entryBy?: string | null;
  registrationDoneBy?: string | null;
  receivedAtOfficeBy?: string | null;
  onlineCheckedBy?: string | null;
  handOverToName?: string | null;
  handOverToNumber?: string | null;
  advocateFees?: string | null;
  bankReferenceNumber?: string | null;
  createdAt: Date | string;
}

const EMPTY_FORM = {
  partyName: "",
  bankName: "",
  loanAmount: "",
  partyMobile: "",
  propertyDetails: "",
  paymentDetails: "",
  appointmentDate: "",
  mortgageDeedNumber: "",
  subRegistrarOffice: "",
  mortgageReference: "",
  entryBy: "",
  registrationDoneBy: "",
  receivedAtOfficeBy: "",
  onlineCheckedBy: "",
  handOverToName: "",
  handOverToNumber: "",
  advocateFees: "",
  bankReferenceNumber: "",
};

export default function MortgageDeedPage() {
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const { data: deeds = [], refetch } = trpc.mortgageDeeds.list.useQuery();
  const createMutation = trpc.mortgageDeeds.create.useMutation();
  const updateMutation = trpc.mortgageDeeds.update.useMutation();
  const deleteMutation = trpc.mortgageDeeds.delete.useMutation();

  const filtered = (deeds as MortgageDeed[]).filter(
    (r) =>
      r.partyName?.toLowerCase().includes(search.toLowerCase()) ||
      r.bankName?.toLowerCase().includes(search.toLowerCase()) ||
      r.mortgageDeedNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.partyMobile?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm({ ...EMPTY_FORM });
    setEditId(null);
    setError("");
    setShowModal(true);
  };

  const openEdit = (r: MortgageDeed) => {
    setForm({
      partyName: r.partyName ?? "",
      bankName: r.bankName ?? "",
      loanAmount: r.loanAmount ?? "",
      partyMobile: r.partyMobile ?? "",
      propertyDetails: r.propertyDetails ?? "",
      paymentDetails: r.paymentDetails ?? "",
      appointmentDate: r.appointmentDate ?? "",
      mortgageDeedNumber: r.mortgageDeedNumber ?? "",
      subRegistrarOffice: r.subRegistrarOffice ?? "",
      mortgageReference: r.mortgageReference ?? "",
      entryBy: r.entryBy ?? "",
      registrationDoneBy: r.registrationDoneBy ?? "",
      receivedAtOfficeBy: r.receivedAtOfficeBy ?? "",
      onlineCheckedBy: r.onlineCheckedBy ?? "",
      handOverToName: r.handOverToName ?? "",
      handOverToNumber: r.handOverToNumber ?? "",
      advocateFees: r.advocateFees ?? "",
      bankReferenceNumber: r.bankReferenceNumber ?? "",
    });
    setEditId(r.id);
    setError("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.partyName.trim() || !form.bankName.trim() || !form.loanAmount.trim() || !form.partyMobile.trim() || !form.propertyDetails.trim()) {
      setError("Party name, bank name, loan amount, mobile, and property details are required.");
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
    if (!confirm("Delete this mortgage deed?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      await refetch();
    } catch {
      alert("Failed to delete.");
    }
  };

  const handleExport = () => {
    const data = (deeds as MortgageDeed[]).map((r) => ({
      "Party Name": r.partyName,
      "Bank Name": r.bankName,
      "Loan Amount": r.loanAmount,
      "Party Mobile": r.partyMobile,
      "Property Details": r.propertyDetails,
      "Payment Details": r.paymentDetails ?? "",
      "Appointment Date": r.appointmentDate ?? "",
      "Deed Number": r.mortgageDeedNumber ?? "",
      "Sub-Registrar Office": r.subRegistrarOffice ?? "",
      "Mortgage Reference": r.mortgageReference ?? "",
      "Entry By": r.entryBy ?? "",
      "Registration Done By": r.registrationDoneBy ?? "",
      "Received At Office By": r.receivedAtOfficeBy ?? "",
      "Online Checked By": r.onlineCheckedBy ?? "",
      "Hand Over To Name": r.handOverToName ?? "",
      "Hand Over To Number": r.handOverToNumber ?? "",
      "Advocate Fees": r.advocateFees ?? "",
      "Bank Reference Number": r.bankReferenceNumber ?? "",
      "Created At": r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : "",
    }));
    exportToExcel(data, "Mortgage_Deeds.xlsx");
  };

  const f = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mortgage Deeds</h1>
          <p className="text-muted text-sm mt-1">{(deeds as MortgageDeed[]).length} records total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="px-4 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors flex items-center gap-1.5">
            <span>📊</span> Export Excel
          </button>
          <button onClick={openAdd} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors flex items-center gap-1.5">
            <span>+</span> Add Deed
          </button>
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by party name, bank, deed number, mobile..."
          className="w-full max-w-md border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="text-left px-4 py-3 font-semibold text-muted">Party Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Bank Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Loan Amount</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Mobile</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Deed No.</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Appt. Date</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Entry By</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Reg. Done By</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Advocate Fees</th>
                <th className="text-right px-4 py-3 font-semibold text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-muted">
                    {search ? "No matching records found." : "No mortgage deeds yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{r.partyName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.bankName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.loanAmount}</td>
                    <td className="px-4 py-3 text-gray-700">{r.partyMobile}</td>
                    <td className="px-4 py-3 text-gray-600">{r.mortgageDeedNumber ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.appointmentDate ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.entryBy ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.registrationDoneBy ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.advocateFees ?? "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(r)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors">Edit</button>
                        <button onClick={() => handleDelete(r.id)} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors">Delete</button>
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
              <h2 className="text-base font-bold text-gray-900">{editId !== null ? "Edit Mortgage Deed" : "Add Mortgage Deed"}</h2>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-gray-700 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "partyName", label: "Party Name *", placeholder: "Party / applicant name" },
                  { key: "bankName", label: "Bank Name *", placeholder: "Bank name" },
                  { key: "loanAmount", label: "Loan Amount *", placeholder: "e.g. ₹50,00,000" },
                  { key: "partyMobile", label: "Party Mobile *", placeholder: "10-digit mobile" },
                  { key: "appointmentDate", label: "Appointment Date", placeholder: "YYYY-MM-DD" },
                  { key: "mortgageDeedNumber", label: "Deed Number", placeholder: "Deed registration number" },
                  { key: "subRegistrarOffice", label: "Sub-Registrar Office", placeholder: "SRO name" },
                  { key: "mortgageReference", label: "Mortgage Reference", placeholder: "Reference number" },
                  { key: "entryBy", label: "Entry By", placeholder: "Staff name" },
                  { key: "registrationDoneBy", label: "Registration Done By", placeholder: "Staff name" },
                  { key: "receivedAtOfficeBy", label: "Received at Office By", placeholder: "Staff name" },
                  { key: "onlineCheckedBy", label: "Online Checked By", placeholder: "Staff name" },
                  { key: "handOverToName", label: "Hand Over To (Name)", placeholder: "Name" },
                  { key: "handOverToNumber", label: "Hand Over To (Number)", placeholder: "Mobile" },
                  { key: "advocateFees", label: "Advocate Fees", placeholder: "Amount" },
                  { key: "bankReferenceNumber", label: "Bank Reference Number", placeholder: "Reference" },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">{label}</label>
                    <input
                      type="text"
                      value={form[key as keyof typeof EMPTY_FORM]}
                      onChange={f(key as keyof typeof EMPTY_FORM)}
                      placeholder={placeholder}
                      className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Property Details *</label>
                <textarea
                  value={form.propertyDetails}
                  onChange={f("propertyDetails")}
                  rows={3}
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                  placeholder="Survey number, village, taluka, district..."
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1.5">Payment Details</label>
                <textarea
                  value={form.paymentDetails}
                  onChange={f("paymentDetails")}
                  rows={2}
                  className="w-full border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                  placeholder="Payment details..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 border border-border rounded-xl text-sm font-semibold text-muted hover:bg-surface transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60">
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
