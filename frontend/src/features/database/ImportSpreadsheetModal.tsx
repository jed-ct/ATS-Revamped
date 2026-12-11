"use client";

import React, { useRef, useState } from "react";
import { api } from "@/lib/api";

interface ImportSpreadsheetModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  showToast: (type: "success" | "error", title: string, message: string) => void;
}

export function ImportSpreadsheetModal({
  open,
  onClose,
  onImported,
  showToast,
}: ImportSpreadsheetModalProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const addFiles = (list: FileList | File[]) => {
    const valid = Array.from(list).filter((f) => /\.(csv|xlsx|xls)$/i.test(f.name));
    if (valid.length < list.length) {
      showToast("error", "Invalid File", "Only .csv, .xlsx, and .xls files are accepted.");
    }
    setFiles((prev) => [...prev, ...valid]);
  };

  const handleConfirmImport = async () => {
    setImporting(true);
    try {
      const summary = await api.database.importSpreadsheets(files);
      showToast(
        summary.errorCount > 0 ? "error" : "success",
        "Import Complete",
        `Inserted: ${summary.insertedCount}, Updated: ${summary.updatedCount}, Errors: ${summary.errorCount}`
      );
      setFiles([]);
      setConfirmOpen(false);
      onClose();
      onImported();
    } catch (err) {
      showToast("error", "Import Failed", (err as Error).message || "Spreadsheet import failed.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div id="importOverlay" className="popup-overlay active" onClick={onClose}>
        <div className="popup-modal" style={{ maxWidth: "560px" }} onClick={(e) => e.stopPropagation()}>
          <div className="popup-header">
            <h3 className="popup-header-title">
              <i className="fas fa-file-import" style={{ marginRight: "8px" }} />
              Import Alumni Spreadsheets
            </h3>
            <button type="button" className="popup-close" onClick={onClose}>
              <i className="fas fa-times" />
            </button>
          </div>
          <div className="popup-body">
            <div
              id="importDropZone"
              className="import-drop-zone"
              style={{
                border: `2px dashed ${dragOver ? "var(--up-dark-green)" : "var(--border-color)"}`,
                borderRadius: "10px",
                padding: "32px 20px",
                textAlign: "center",
                cursor: "pointer",
                background: dragOver ? "rgba(9,68,36,0.05)" : "#fafafa",
              }}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
              }}
            >
              <i
                className="fas fa-cloud-upload-alt"
                style={{ fontSize: "2.4rem", color: "var(--up-maroon)", marginBottom: "10px" }}
              />
              <p style={{ margin: "4px 0", fontWeight: 600 }}>
                Drag &amp; drop CSV, XLSX, or XLS files here
              </p>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#666" }}>
                or click to select files from your device
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                multiple
                style={{ display: "none" }}
                onChange={(e) => {
                  if (e.target.files?.length) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {files.length > 0 && (
              <ul style={{ listStyle: "none", padding: 0, marginTop: "14px", display: "flex", flexDirection: "column", gap: "8px" }}>
                {files.map((f, idx) => (
                  <li
                    key={`${f.name}-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      background: "#f4f4f4",
                      borderRadius: "6px",
                      fontSize: "0.88rem",
                    }}
                  >
                    <span>
                      <i className="fas fa-file-excel" style={{ marginRight: "8px", color: "#094424" }} />
                      {f.name} ({(f.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      className="popup-close"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      &times;
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="popup-footer">
            <button type="button" className="btn-clear-actions" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-apply-actions"
              disabled={files.length === 0}
              onClick={() => setConfirmOpen(true)}
            >
              Import {files.length > 0 ? `(${files.length})` : ""}
            </button>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div
          id="importConfirmOverlay"
          className="popup-overlay active"
          style={{ zIndex: 10030 }}
          onClick={() => setConfirmOpen(false)}
        >
          <div className="popup-modal" style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Confirm Import</h3>
            </div>
            <div className="popup-body">
              <p>
                Import <strong>{files.length}</strong> spreadsheet file(s) into the alumni database?
              </p>
            </div>
            <div className="popup-footer">
              <button
                type="button"
                className="btn-clear-actions"
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-apply-actions"
                disabled={importing}
                onClick={handleConfirmImport}
              >
                {importing ? "Importing..." : "Proceed"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
