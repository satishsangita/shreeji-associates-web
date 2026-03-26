import { useState } from "react";
import { trpc } from "../lib/api";
import { exportToExcel } from "../lib/excel";

interface SaleDeed {
  id: number;
  sellerName: string;
  purchaserName: string;
  purchaserMobile?: string | null;
  propertyDetails: string;
  sroOffice?: string | null;
  saleDeedNumber?: string | null;
  saleDeedPayment?: string | null;
  saleDeedPaymentReference?: string | null;
  saleDeedPaymentScreenshot?: string | null;
  entryBy?: string | null;
  checkedBy?: string | null;
  registrationDoneBy?: string | null;
  advocateFees?: string | null;
  officeReceivedBy?: string | null;
  handOverToName?: string | null;
  handOverToNumber?: string | null;
  createdAt: Date | string;
}

const EMPTY_FORM = {
  sellerName: "",
  purchaserName: "",
  purchaserMobile: "",
  propertyDetails: "",
  sroOffice: "",
  saleDeedNumber: "",
  saleDeedPayment: "",
  saleDeedPaymentReference: "",
  entryBy: "",
  checkedBy: "",
  registrationDoneBy: "",
  advocateFees: "",
  officeReceivedBy: "",
  handOverToName: "",
  handOverToNumber: "",
};

export default function SaleDeedPage() {
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const { data: deeds = [], refetch } = trpc.saleDeeds.list.useQuery();
  const createMutation = trpc.saleDeeds.create.useMutation();
  const updateMutation = trpc.saleDeeds.update.useMutation();
  const deleteMutation = trpc.saleDeeds.delete.useMutation();

  const filtered = (deeds as SaleDeed[]).filter(
    (r) =>
      r.sellerName?.toLowerCase().includes(search.toLowerCase()) ||
      r.purchaserName?.toLowerCase().includes(search.toLowerCase()) ||
      r.saleDeedNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.purchaserMobile?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm({ ...EMPTY_FORM });
    setEditId(null);
    setError("");
    setShowModal(true);
  };

  const openEdit = (r: SaleDeed) => {
    setForm({
      sellerName: r.sellerName ?? "",
      purchaserName: r.purchaserName ?? "",
      purchaserMobile: r.purchaserMobile ?? "",
      propertyDetails: r.propertyDetails ?? "",
      sroOffice: r.sroOffice ?? "",
      saleDeedNumber: r.saleDeedNumber ?? "",
      saleDeedPayment: r.saleDeedPayment ?? "",
      saleDeedPaymentReference: r.saleDeedPaymentReference ?? "",
      entryBy: r.entryBy ?? "",
      checkedBy: r.checkedBy ?? "",
      registrationDoneBy: r.registrationDoneBy ?? "",
      advocateFees: r.advocateFees ?? "",
      officeReceivedBy: r.officeReceivedBy ?? "",
      handOverToName: r.handOverToName ?? "",
      handOverToNumber: r.handOverToNumber ?? "",
    });
    setEditId(r.id);
    setError("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sellerName.trim() || !form.purchaserName.trim() || !form.propertyDetails.trim()) {
      setError("Seller name, purchaser name, and property details are required.");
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
    if (!confirm("Delete this sale deed?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
      await refetch();
    } catch {
      alert("Failed to delete.");
    }
  };

  const handleExport = () => {
    const data = (deeds as SaleDeed[]).map((r) => ({
      "Seller Name": r.sellerName,
      "Purchaser Name": r.purchaserName,
      "Purchaser Mobile": r.purchaserMobile ?? "",
      "Property Details": r.propertyDetails,
      "SRO Office": r.sroOffice ?? "",
      "Sale Deed Number": r.saleDeedNumber ?? "",
      "Sale Deed Payment": r.saleDeedPayment ?? "",
      "Payment Reference": r.saleDeedPaymentReference ?? "",
      "Entry By": r.entryBy ?? "",
      "Checked By": r.checkedBy ?? "",
      "Registration Done By": r.registrationDoneBy ?? "",
      "Advocate Fees": r.advocateFees ?? "",
      "Office Received By": r.officeReceivedBy ?? "",
      "Hand Over To Name": r.handOverToName ?? "",
      "Hand Over To Number": r.handOverToNumber ?? "",
      "Created At": r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : "",
    }));
    exportToExcel(data, "Sale_Deeds.xlsx");
  };

  const f = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sale Deeds</h1>
          <p className="text-muted text-sm mt-1">{(deeds as SaleDeed[]).length} records total</p>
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
          placeholder="Search by seller, purchaser, deed number, mobile..."
          className="w-full max-w-md border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-border">
                <th className="text-left px-4 py-3 font-semibold text-muted">Seller Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Purchaser Name</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Mobile</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Deed No.</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">SRO Office</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Entry By</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Reg. Done By</th>
                <th className="text-left px-4 py-3 font-semibold text-muted">Advocate Fees</th>
                <th className="text-right px-4 py-3 font-semibold text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted">
                    {search ? "No matching records found." : "No sale deeds yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{r.sellerName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.purchaserName}</td>
                    <td className="px-4 py-3 text-gray-700">{r.purchaserMobile ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.saleDeedNumber ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">{r.sroOffice ?? "-"}</td>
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
              <h2 className="text-base font-bold text-gray-900">{editId !== null ? "Edit Sale Deed" : "Add Sale Deed"}</h2>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-gray-700 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "sellerName", label: "Seller Name *", placeholder: "Seller name" },
                  { key: "purchaserName", label: "Purchaser Name *", placeholder: "Purchaser name" },
                  { key: "purchaserMobile", label: "Purchaser Mobile", placeholder: "10-digit mobile" },
                  { key: "sroOffice", label: "SRO Office", placeholder: "Sub-Registrar Office" },
                  { key: "saleDeedNumber", label: "Sale Deed Number", placeholder: "Deed registration number" },
                  { key: "saleDeedPayment", label: "Sale Deed Payment", placeholder: "Amount" },
                  { key: "saleDeedPaymentReference", label: "Payment Reference", placeholder: "Reference number" },
                  { key: "entryBy", label: "Entry By", placeholder: "Staff name" },
                  { key: "checkedBy", label: "Checked By", placeholder: "Staff name" },
                  { key: "registrationDoneBy", label: "Registration Done By", placeholder: "Staff name" },
                  { key: "advocateFees", label: "Advocate Fees", placeholder: "Amount" },
                  { key: "officeReceivedBy", label: "Office Received By", placeholder: "Staff name" },
                  { key: "handOverToName", label: "Hand Over To (Name)", placeholder: "Name" },
                  { key: "handOverToNumber", label: "Hand Over To (Number)", placeholder: "Mobile" },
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
