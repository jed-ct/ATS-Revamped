"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { SystemDataRecord, SystemDataTable } from "@/types/alumni";
import type { RefOption } from "@/types/survey";

interface TableConfig {
  key: SystemDataTable;
  label: string;
  parentTable?: "acad_colleges" | "acad_degrees";
  parentLabel?: string;
}

const SYSTEM_TABLES: TableConfig[] = [
  { key: "ref_titles", label: "Titles / Honorifics" },
  { key: "ref_chapters", label: "Alumni Chapters" },
  { key: "acad_universities", label: "Universities" },
  { key: "acad_colleges", label: "Colleges" },
  { key: "acad_degrees", label: "Degrees", parentTable: "acad_colleges", parentLabel: "College" },
  { key: "acad_majors", label: "Majors", parentTable: "acad_degrees", parentLabel: "Degree" },
  { key: "acad_minors", label: "Minors", parentTable: "acad_degrees", parentLabel: "Degree" },
];

interface SystemDataModalProps {
  open: boolean;
  onClose: () => void;
  onMutated: () => void;
  showToast: (type: "success" | "error", title: string, message: string) => void;
}

export function SystemDataModal({ open, onClose, onMutated, showToast }: SystemDataModalProps) {
  const [activeTable, setActiveTable] = useState<SystemDataTable>("ref_titles");
  const [sort, setSort] = useState<"id_desc" | "id_asc" | "name_asc" | "name_desc">("id_desc");
  const [records, setRecords] = useState<SystemDataRecord[]>([]);
  const [parentOptions, setParentOptions] = useState<RefOption[]>([]);
  const [loading, setLoading] = useState(false);

  // Add/Edit sub-modal
  const [crudOpen, setCrudOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SystemDataRecord | null>(null);
  const [recordName, setRecordName] = useState("");
  const [parentId, setParentId] = useState<string>("");

  // Password delete modal
  const [deleteTarget, setDeleteTarget] = useState<SystemDataRecord | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState(false);

  const tableConfig = SYSTEM_TABLES.find((t) => t.key === activeTable)!;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.database.listSystemData(activeTable, sort);
      setRecords(list);
      if (tableConfig.parentTable) {
        const opts = await api.database.getSystemParentOptions(tableConfig.parentTable);
        setParentOptions(opts);
      } else {
        setParentOptions([]);
      }
    } finally {
      setLoading(false);
    }
  }, [activeTable, sort, tableConfig.parentTable]);

  useEffect(() => {
    if (open) loadRecords();
  }, [open, loadRecords]);

  if (!open) return null;

  const openAdd = () => {
    setEditingRecord(null);
    setRecordName("");
    setParentId("");
    setCrudOpen(true);
  };

  const openEdit = (rec: SystemDataRecord) => {
    setEditingRecord(rec);
    setRecordName(rec.name);
    setParentId(rec.parentId ? String(rec.parentId) : "");
    setCrudOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        name: recordName,
        parentId: parentId ? Number.parseInt(parentId, 10) : null,
      };
      if (editingRecord) {
        await api.database.updateSystemRecord(activeTable, editingRecord.id, payload);
        showToast("success", "Updated", "System record updated.");
      } else {
        await api.database.createSystemRecord(activeTable, payload);
        showToast("success", "Added", "System record created.");
      }
      setCrudOpen(false);
      await loadRecords();
      onMutated();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Failed to save record.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.database.deleteSystemRecord(activeTable, deleteTarget.id, deletePassword);
      showToast("success", "Deleted", "System record deleted.");
      setDeleteTarget(null);
      setDeletePassword("");
      await loadRecords();
      onMutated();
    } catch (err) {
      showToast("error", "Delete Failed", (err as Error).message || "Could not delete record.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div id="systemDataOverlay" className="popup-overlay active" onClick={onClose}>
        <div
          className="popup-modal"
          style={{ maxWidth: "860px", width: "95%" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="popup-header">
            <h3 className="popup-header-title">
              <i className="fas fa-database" style={{ marginRight: "8px" }} />
              System Reference Data Manager
            </h3>
            <button type="button" className="popup-close" onClick={onClose}>
              <i className="fas fa-times" />
            </button>
          </div>

          <div className="popup-body">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                <select
                  value={activeTable}
                  onChange={(e) => setActiveTable(e.target.value as SystemDataTable)}
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid var(--border-color)" }}
                >
                  {SYSTEM_TABLES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  value={sort}
                  onChange={(e) =>
                    setSort(e.target.value as "id_desc" | "id_asc" | "name_asc" | "name_desc")
                  }
                  style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid var(--border-color)" }}
                >
                  <option value="id_desc">Newest First (ID Desc)</option>
                  <option value="id_asc">Oldest First (ID Asc)</option>
                  <option value="name_asc">Name (A-Z)</option>
                  <option value="name_desc">Name (Z-A)</option>
                </select>
              </div>
              <button type="button" className="btn-apply-actions" onClick={openAdd}>
                <i className="fas fa-plus" style={{ marginRight: "6px" }} />
                Add {tableConfig.label.replace(/s$/, "")}
              </button>
            </div>

            <div style={{ maxHeight: "420px", overflowY: "auto", border: "1px solid var(--border-color)", borderRadius: "8px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                <thead>
                  <tr style={{ background: "#f5f5f5", textAlign: "left" }}>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid var(--border-color)" }}>ID</th>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid var(--border-color)" }}>Name</th>
                    {tableConfig.parentLabel && (
                      <th style={{ padding: "10px 12px", borderBottom: "1px solid var(--border-color)" }}>
                        {tableConfig.parentLabel}
                      </th>
                    )}
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid var(--border-color)", textAlign: "right" }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "20px", textAlign: "center" }}>
                        Loading records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "20px", textAlign: "center" }}>
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => (
                      <tr key={rec.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "8px 12px", color: "#666" }}>{rec.id}</td>
                        <td style={{ padding: "8px 12px", fontWeight: 600 }}>{rec.name}</td>
                        {tableConfig.parentLabel && (
                          <td style={{ padding: "8px 12px", color: "#555" }}>
                            {rec.parentName || "—"}
                          </td>
                        )}
                        <td style={{ padding: "8px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="btn-clear-actions"
                            style={{ padding: "4px 10px", fontSize: "0.8rem", marginRight: "6px" }}
                            onClick={() => openEdit(rec)}
                          >
                            <i className="fas fa-pen" />
                          </button>
                          <button
                            type="button"
                            className="btn-clear-actions"
                            style={{ padding: "4px 10px", fontSize: "0.8rem", color: "#b43c25" }}
                            onClick={() => {
                              setDeletePassword("");
                              setDeleteTarget(rec);
                            }}
                          >
                            <i className="fas fa-trash" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="popup-footer">
            <button type="button" className="btn-clear-actions" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit System Record */}
      {crudOpen && (
        <div
          id="sysCrudOverlay"
          className="popup-overlay active"
          style={{ zIndex: 10010 }}
          onClick={() => setCrudOpen(false)}
        >
          <div className="popup-modal" style={{ maxWidth: "460px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>
                {editingRecord ? "Edit" : "Add"} {tableConfig.label}
              </h3>
              <button type="button" className="popup-close" onClick={() => setCrudOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="popup-body">
                <div className="popup-row">
                  <label>
                    Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={recordName}
                    onChange={(e) => setRecordName(e.target.value)}
                  />
                </div>
                {tableConfig.parentLabel && (
                  <div className="popup-row">
                    <label>{tableConfig.parentLabel}</label>
                    <select value={parentId} onChange={(e) => setParentId(e.target.value)}>
                      <option value="">None / Non-UPB</option>
                      {parentOptions.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setCrudOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-apply-actions" disabled={busy}>
                  {busy ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete System Record (Password Required) */}
      {deleteTarget && (
        <div
          className="popup-overlay active"
          style={{ zIndex: 10025 }}
          onClick={() => setDeleteTarget(null)}
        >
          <div className="popup-modal" style={{ maxWidth: "440px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Confirm Deletion</h3>
              <button type="button" className="popup-close" onClick={() => setDeleteTarget(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleDelete}>
              <div className="popup-body">
                <p style={{ marginBottom: "12px" }}>
                  Enter admin password to delete <strong>{deleteTarget.name}</strong>.
                </p>
                <div className="popup-row">
                  <label>
                    Admin Password <span className="required">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={busy || !deletePassword.trim()}
                >
                  {busy ? "Deleting..." : "Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
