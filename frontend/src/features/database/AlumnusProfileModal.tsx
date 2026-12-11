"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { COUNTRIES } from "@/lib/constants/countries";
import { formatLongDate, getInitials, truncateText } from "@/lib/format";
import type {
  AlumnusAddressRecord,
  AlumnusAddressType,
  AlumnusEducationRecord,
  AlumnusEmploymentRecord,
  AlumnusFullProfile,
  AlumnusMembershipRecord,
  DatabaseFilterOptions,
  EducationType,
} from "@/types/alumni";

type SubTableType = "status" | "address" | "education" | "employment" | "membership";

interface AlumnusProfileModalProps {
  alumnusId: number | null;
  filterOptions: DatabaseFilterOptions | null;
  pendingEducationForId: number | null;
  onClearPendingEducation: () => void;
  onClose: () => void;
  onEditBasic: (profile: AlumnusFullProfile) => void;
  onDeleteAlumnus: (alumnusId: number, fullName: string) => void;
  onMutated: () => void;
  showToast: (type: "success" | "error", title: string, message: string) => void;
}

export function AlumnusProfileModal({
  alumnusId,
  filterOptions,
  pendingEducationForId,
  onClearPendingEducation,
  onClose,
  onEditBasic,
  onDeleteAlumnus,
  onMutated,
  showToast,
}: AlumnusProfileModalProps) {
  const [profile, setProfile] = useState<AlumnusFullProfile | null>(null);
  const [loading, setLoading] = useState(false);

  // Sub-record CRUD modal state
  const [subModal, setSubModal] = useState<{
    type: SubTableType;
    mode: "add" | "edit";
    targetId?: number;
  } | null>(null);

  // Sub-record form fields
  const [statusId, setStatusId] = useState("");
  const [addrType, setAddrType] = useState<AlumnusAddressType>("Present");
  const [country, setCountry] = useState("Philippines");
  const [region, setRegion] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [barangay, setBarangay] = useState("");
  const [street, setStreet] = useState("");

  const [eduType, setEduType] = useState<EducationType>("UP_Primary");
  const [univName, setUnivName] = useState("University of the Philippines Baguio");
  const [collegeName, setCollegeName] = useState("");
  const [degreeName, setDegreeName] = useState("");
  const [majorName, setMajorName] = useState("");
  const [minorName, setMinorName] = useState("");
  const [yearStarted, setYearStarted] = useState("");
  const [yearGraduated, setYearGraduated] = useState("");
  const [honor, setHonor] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [position, setPosition] = useState("");
  const [empYearStarted, setEmpYearStarted] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyMobile, setCompanyMobile] = useState("");
  const [businessWebsite, setBusinessWebsite] = useState("");

  const [chapterName, setChapterName] = useState("");
  const [highestPosition, setHighestPosition] = useState("");
  const [memYearStarted, setMemYearStarted] = useState("");
  const [memYearEnded, setMemYearEnded] = useState("");

  // Sub-record password delete
  const [subDelete, setSubDelete] = useState<{
    type: SubTableType;
    id: number;
    label: string;
  } | null>(null);
  const [delPwd, setDelPwd] = useState("");
  const [busy, setBusy] = useState(false);

  const activeId = alumnusId || pendingEducationForId;

  const loadProfile = useCallback(async (id: number) => {
    setLoading(true);
    const res = await api.database.getAlumnusProfile(id);
    setProfile(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (activeId) {
      loadProfile(activeId);
    } else {
      setProfile(null);
    }
  }, [activeId, loadProfile]);

  // Auto-open Education sub-modal after Add Alumni or Academic Path change
  useEffect(() => {
    if (pendingEducationForId && profile && profile.basic.alumnusId === pendingEducationForId) {
      setEduType("UP_Primary");
      setUnivName("University of the Philippines Baguio");
      setCollegeName("");
      setDegreeName("");
      setMajorName("");
      setMinorName("");
      setYearStarted("");
      setYearGraduated("");
      setHonor("");
      setSubModal({ type: "education", mode: "add" });
      onClearPendingEducation();
    }
  }, [pendingEducationForId, profile, onClearPendingEducation]);

  if (!activeId) return null;

  const isEmployed = Boolean(
    profile?.statuses.some(
      (s) => s.statusName === "Employed" || s.statusName === "Self-Employed"
    )
  );

  const openAddSub = (type: SubTableType) => {
    setStatusId("");
    setAddrType("Present");
    setCountry("Philippines");
    setRegion("");
    setProvince("");
    setCity("");
    setBarangay("");
    setStreet("");
    setEduType("UP_Primary");
    setUnivName("University of the Philippines Baguio");
    setCollegeName("");
    setDegreeName("");
    setMajorName("");
    setMinorName("");
    setYearStarted("");
    setYearGraduated("");
    setHonor("");
    setCompanyName("");
    setPosition("");
    setEmpYearStarted("");
    setCompanyEmail("");
    setCompanyMobile("");
    setBusinessWebsite("");
    setChapterName("");
    setHighestPosition("");
    setMemYearStarted("");
    setMemYearEnded("");
    setSubModal({ type, mode: "add" });
  };

  const openEditAddress = (a: AlumnusAddressRecord) => {
    setAddrType(a.addressType);
    setCountry(a.country || "Philippines");
    setRegion(a.region || "");
    setProvince(a.province || "");
    setCity(a.city || "");
    setBarangay(a.barangay || "");
    setStreet(a.streetAddress || "");
    setSubModal({ type: "address", mode: "edit", targetId: a.addressId });
  };

  const openEditEducation = (e: AlumnusEducationRecord) => {
    setEduType(e.educationType);
    setUnivName(e.universityName || "");
    setCollegeName(e.collegeName || "");
    setDegreeName(e.degreeName || "");
    setMajorName(e.majorName || "");
    setMinorName(e.minorName || "");
    setYearStarted(e.yearStarted ? String(e.yearStarted) : "");
    setYearGraduated(e.yearGraduated ? String(e.yearGraduated) : "");
    setHonor(e.honorDistinction || "");
    setSubModal({ type: "education", mode: "edit", targetId: e.educationId });
  };

  const openEditEmployment = (e: AlumnusEmploymentRecord) => {
    setCompanyName(e.companyName);
    setPosition(e.position);
    setEmpYearStarted(e.yearStarted ? String(e.yearStarted) : "");
    setCompanyEmail(e.companyEmail || "");
    setCompanyMobile(e.companyMobile || "");
    setBusinessWebsite(e.businessWebsite || "");
    setCountry(e.country || "Philippines");
    setRegion(e.region || "");
    setProvince(e.province || "");
    setCity(e.city || "");
    setBarangay(e.barangay || "");
    setStreet(e.streetAddress || "");
    setSubModal({ type: "employment", mode: "edit", targetId: e.employmentId });
  };

  const openEditMembership = (m: AlumnusMembershipRecord) => {
    setChapterName(m.chapterName);
    setHighestPosition(m.highestPosition || "");
    setMemYearStarted(m.yearStarted ? String(m.yearStarted) : "");
    setMemYearEnded(m.yearEnded ? String(m.yearEnded) : "");
    setSubModal({ type: "membership", mode: "edit", targetId: m.membershipId });
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !subModal) return;
    const aid = profile.basic.alumnusId;
    setBusy(true);
    try {
      if (subModal.type === "status") {
        const sid = Number.parseInt(statusId, 10);
        if (subModal.mode === "edit" && subModal.targetId) {
          await api.database.updateStatus(aid, subModal.targetId, sid);
        } else {
          await api.database.addStatus(aid, sid);
        }
      } else if (subModal.type === "address") {
        const payload = {
          addressType: addrType,
          country,
          region,
          province,
          city,
          barangay,
          streetAddress: street,
        };
        if (subModal.mode === "edit" && subModal.targetId) {
          await api.database.updateAddress(aid, subModal.targetId, payload);
        } else {
          await api.database.addAddress(aid, payload);
        }
      } else if (subModal.type === "education") {
        const payload = {
          educationType: eduType,
          universityName:
            eduType === "UP_Primary" ? "University of the Philippines Baguio" : univName,
          collegeName,
          degreeName,
          majorName,
          minorName,
          yearStarted: Number.parseInt(yearStarted, 10),
          yearGraduated: yearGraduated ? Number.parseInt(yearGraduated, 10) : null,
          honorDistinction: honor,
        };
        if (subModal.mode === "edit" && subModal.targetId) {
          await api.database.updateEducation(aid, subModal.targetId, payload);
        } else {
          await api.database.addEducation(aid, payload);
        }
      } else if (subModal.type === "employment") {
        const payload = {
          companyName,
          position,
          yearStarted: Number.parseInt(empYearStarted, 10),
          companyEmail,
          companyMobile,
          businessWebsite,
          country,
          region,
          province,
          city,
          barangay,
          streetAddress: street,
        };
        if (subModal.mode === "edit" && subModal.targetId) {
          await api.database.updateEmployment(aid, subModal.targetId, payload);
        } else {
          await api.database.addEmployment(aid, payload);
        }
      } else if (subModal.type === "membership") {
        const payload = {
          chapterName,
          highestPosition,
          yearStarted: Number.parseInt(memYearStarted, 10),
          yearEnded: memYearEnded ? Number.parseInt(memYearEnded, 10) : null,
        };
        if (subModal.mode === "edit" && subModal.targetId) {
          await api.database.updateMembership(aid, subModal.targetId, payload);
        } else {
          await api.database.addMembership(aid, payload);
        }
      }

      setSubModal(null);
      showToast("success", "Saved", "Record saved successfully.");
      await loadProfile(aid);
      onMutated();
    } catch (err) {
      showToast("error", "Error", (err as Error).message || "Could not save record.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSubDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !subDelete) return;
    const aid = profile.basic.alumnusId;
    setBusy(true);
    try {
      if (subDelete.type === "status") {
        await api.database.deleteStatus(aid, subDelete.id, delPwd);
      } else if (subDelete.type === "address") {
        await api.database.deleteAddress(aid, subDelete.id, delPwd);
      } else if (subDelete.type === "education") {
        await api.database.deleteEducation(aid, subDelete.id, delPwd);
      } else if (subDelete.type === "employment") {
        await api.database.deleteEmployment(aid, subDelete.id, delPwd);
      } else if (subDelete.type === "membership") {
        await api.database.deleteMembership(aid, subDelete.id, delPwd);
      }
      setSubDelete(null);
      setDelPwd("");
      showToast("success", "Deleted", "Sub-record deleted.");
      await loadProfile(aid);
      onMutated();
    } catch (err) {
      showToast("error", "Delete Failed", (err as Error).message || "Incorrect password.");
    } finally {
      setBusy(false);
    }
  };

  const fullName = profile
    ? [profile.basic.givenName, profile.basic.middleName, profile.basic.familyName]
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <>
      <div id="viewOverlay" className="popup-overlay active" onClick={onClose}>
        <div
          className="popup-modal"
          style={{ maxWidth: "1150px", width: "96%" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="popup-header">
            <h3 className="popup-header-title">Alumni Full Profile</h3>
            <button type="button" className="popup-close" onClick={onClose}>
              <i className="fas fa-times" />
            </button>
          </div>

          <div className="popup-body">
            {loading || !profile ? (
              <p style={{ textAlign: "center", padding: "40px 0" }}>Loading alumni profile...</p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(260px, 320px) 1fr",
                  gap: "24px",
                  alignItems: "start",
                }}
              >
                {/* Left Sidebar */}
                <div
                  style={{
                    background: "#f8f9fa",
                    border: "1px solid var(--border-color)",
                    borderRadius: "10px",
                    padding: "20px",
                    textAlign: "center",
                  }}
                >
                  <div
                    className="card-avatar"
                    style={{ margin: "0 auto 12px", width: "72px", height: "72px", fontSize: "1.5rem" }}
                  >
                    {getInitials(profile.basic.givenName, profile.basic.familyName)}
                  </div>
                  <h3 style={{ margin: "0 0 4px", color: "var(--up-maroon)" }}>
                    {truncateText(fullName, 60)}
                  </h3>
                  {profile.basic.titleName && (
                    <div style={{ fontSize: "0.9rem", color: "#555", marginBottom: "6px" }}>
                      {profile.basic.titleName}
                    </div>
                  )}
                  <div className="path-badge path-badge-regular" style={{ display: "inline-block", marginBottom: "14px" }}>
                    {profile.basic.pathName || "Regular"}
                  </div>

                  <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginBottom: "18px" }}>
                    <button
                      type="button"
                      className="btn-apply-actions"
                      style={{ padding: "6px 14px", fontSize: "0.85rem" }}
                      onClick={() => onEditBasic(profile)}
                    >
                      <i className="fas fa-pen" style={{ marginRight: "5px" }} />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-clear-actions"
                      style={{ padding: "6px 14px", fontSize: "0.85rem", color: "#b43c25" }}
                      onClick={() => onDeleteAlumnus(profile.basic.alumnusId, fullName)}
                    >
                      <i className="fas fa-trash" style={{ marginRight: "5px" }} />
                      Delete
                    </button>
                  </div>

                  <div style={{ textAlign: "left", fontSize: "0.88rem", borderTop: "1px solid #e0e0e0", paddingTop: "14px" }}>
                    <p style={{ margin: "6px 0" }}>
                      <strong>Student ID:</strong> {profile.basic.studentId}
                    </p>
                    <p style={{ margin: "6px 0" }}>
                      <strong>Sex &bull; Gender:</strong> {profile.basic.sexName || "—"} &bull;{" "}
                      {profile.basic.genderName || "—"}
                    </p>
                    {profile.basic.maidenName && (
                      <p style={{ margin: "6px 0" }}>
                        <strong>Maiden Name:</strong> {profile.basic.maidenName}
                      </p>
                    )}
                    <p style={{ margin: "6px 0" }}>
                      <strong>Email:</strong> {profile.basic.emailAddress}
                    </p>
                    <p style={{ margin: "6px 0" }}>
                      <strong>Mobile:</strong> {profile.basic.countryCode}{" "}
                      {profile.basic.mobileNumber}
                    </p>
                    {profile.basic.socialMediaLink && (
                      <p style={{ margin: "6px 0", wordBreak: "break-all" }}>
                        <strong>Social:</strong>{" "}
                        <a
                          href={profile.basic.socialMediaLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {profile.basic.socialMediaLink}
                        </a>
                      </p>
                    )}
                    <p style={{ margin: "6px 0", color: "#666" }}>
                      <strong>Profile Created:</strong> {formatLongDate(profile.basic.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Right Main Relational Pane */}
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {/* 1. Current Status */}
                  <section style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "var(--up-dark-green)" }}>Current Status</h4>
                      <button
                        type="button"
                        className="btn-apply-actions"
                        style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                        onClick={() => openAddSub("status")}
                      >
                        + Add
                      </button>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {profile.statuses.length === 0 ? (
                        <span style={{ color: "#888", fontSize: "0.88rem" }}>No statuses recorded.</span>
                      ) : (
                        profile.statuses.map((st) => (
                          <span
                            key={st.statusId}
                            className="status-chip-item"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "5px 12px",
                              borderRadius: "20px",
                              background: "#eaf4ee",
                              color: "#094424",
                              fontWeight: 600,
                              fontSize: "0.85rem",
                            }}
                          >
                            {st.statusName}
                            <button
                              type="button"
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#b43c25" }}
                              title="Remove status"
                              onClick={() => {
                                setDelPwd("");
                                setSubDelete({ type: "status", id: st.statusId, label: st.statusName });
                              }}
                            >
                              &times;
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </section>

                  {/* 2. Address History */}
                  <section style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "var(--up-dark-green)" }}>Address History</h4>
                      <button
                        type="button"
                        className="btn-apply-actions"
                        style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                        onClick={() => openAddSub("address")}
                      >
                        + Add
                      </button>
                    </div>
                    {profile.addresses.length === 0 ? (
                      <span style={{ color: "#888", fontSize: "0.88rem" }}>No addresses recorded.</span>
                    ) : (
                      profile.addresses.map((ad) => (
                        <div
                          key={`${ad.addressType}-${ad.addressId}`}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "8px 0",
                            borderBottom: "1px solid #f0f0f0",
                            fontSize: "0.88rem",
                          }}
                        >
                          <div>
                            <strong>{ad.addressType}:</strong>{" "}
                            {[ad.streetAddress, ad.barangay, ad.city, ad.province, ad.region, ad.country]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem" }}
                              onClick={() => openEditAddress(ad)}
                            >
                              <i className="fas fa-pen" />
                            </button>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem", color: "#b43c25" }}
                              onClick={() => {
                                setDelPwd("");
                                setSubDelete({
                                  type: "address",
                                  id: ad.addressId,
                                  label: `${ad.addressType} Address`,
                                });
                              }}
                            >
                              <i className="fas fa-trash" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>

                  {/* 3. Educational Attainment */}
                  <section style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "var(--up-dark-green)" }}>Educational Attainment</h4>
                      <button
                        type="button"
                        className="btn-apply-actions"
                        style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                        onClick={() => openAddSub("education")}
                      >
                        + Add
                      </button>
                    </div>
                    {profile.education.length === 0 ? (
                      <span style={{ color: "#888", fontSize: "0.88rem" }}>No educational records.</span>
                    ) : (
                      profile.education.map((edu) => (
                        <div
                          key={edu.educationId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            padding: "8px 0",
                            borderBottom: "1px solid #f0f0f0",
                            fontSize: "0.88rem",
                          }}
                        >
                          <div>
                            <strong>{edu.degreeName || "Degree"}</strong> ({edu.educationType.replace("_", " ")})
                            <div style={{ color: "#555" }}>
                              {edu.universityName}
                              {edu.collegeName ? ` — ${edu.collegeName}` : ""}
                            </div>
                            <div style={{ color: "#666", fontSize: "0.82rem" }}>
                              {edu.yearStarted || "?"} – {edu.yearGraduated || "Present"}
                              {edu.majorName ? ` | Major: ${edu.majorName}` : ""}
                              {edu.minorName ? ` | Minor: ${edu.minorName}` : ""}
                              {edu.honorDistinction ? ` | ${edu.honorDistinction}` : ""}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem" }}
                              onClick={() => openEditEducation(edu)}
                            >
                              <i className="fas fa-pen" />
                            </button>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem", color: "#b43c25" }}
                              onClick={() => {
                                setDelPwd("");
                                setSubDelete({
                                  type: "education",
                                  id: edu.educationId,
                                  label: edu.degreeName || "Education Record",
                                });
                              }}
                            >
                              <i className="fas fa-trash" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>

                  {/* 4. Employment History (+ Add hidden unless Employed / Self-Employed) */}
                  <section style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "var(--up-dark-green)" }}>Employment History</h4>
                      {isEmployed && (
                        <button
                          type="button"
                          className="btn-apply-actions"
                          style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                          onClick={() => openAddSub("employment")}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                    {profile.employments.length === 0 ? (
                      <span style={{ color: "#888", fontSize: "0.88rem" }}>
                        No employment records.
                      </span>
                    ) : (
                      profile.employments.map((emp) => (
                        <div
                          key={emp.employmentId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            padding: "8px 0",
                            borderBottom: "1px solid #f0f0f0",
                            fontSize: "0.88rem",
                          }}
                        >
                          <div>
                            <strong>{emp.position}</strong> at <strong>{emp.companyName}</strong>
                            <div style={{ color: "#666", fontSize: "0.82rem" }}>
                              Started {emp.yearStarted || "—"}
                              {emp.country ? ` | ${[emp.city, emp.country].filter(Boolean).join(", ")}` : ""}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem" }}
                              onClick={() => openEditEmployment(emp)}
                            >
                              <i className="fas fa-pen" />
                            </button>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem", color: "#b43c25" }}
                              onClick={() => {
                                setDelPwd("");
                                setSubDelete({
                                  type: "employment",
                                  id: emp.employmentId,
                                  label: emp.companyName,
                                });
                              }}
                            >
                              <i className="fas fa-trash" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>

                  {/* 5. Chapter Membership */}
                  <section style={{ border: "1px solid var(--border-color)", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <h4 style={{ margin: 0, color: "var(--up-dark-green)" }}>Chapter Membership</h4>
                      <button
                        type="button"
                        className="btn-apply-actions"
                        style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                        onClick={() => openAddSub("membership")}
                      >
                        + Add
                      </button>
                    </div>
                    {profile.memberships.length === 0 ? (
                      <span style={{ color: "#888", fontSize: "0.88rem" }}>No chapter memberships.</span>
                    ) : (
                      profile.memberships.map((mem) => (
                        <div
                          key={mem.membershipId}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "8px 0",
                            borderBottom: "1px solid #f0f0f0",
                            fontSize: "0.88rem",
                          }}
                        >
                          <div>
                            <strong>{mem.chapterName}</strong> — {mem.highestPosition || "Member"} (
                            {mem.yearStarted || "?"} – {mem.yearEnded || "Present"})
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem" }}
                              onClick={() => openEditMembership(mem)}
                            >
                              <i className="fas fa-pen" />
                            </button>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "3px 8px", fontSize: "0.78rem", color: "#b43c25" }}
                              onClick={() => {
                                setDelPwd("");
                                setSubDelete({
                                  type: "membership",
                                  id: mem.membershipId,
                                  label: mem.chapterName,
                                });
                              }}
                            >
                              <i className="fas fa-trash" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>

          <div className="popup-footer">
            <button type="button" className="btn-clear-actions" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Record CRUD Modal */}
      {subModal && (
        <div
          id="subCrudOverlay"
          className="popup-overlay active"
          style={{ zIndex: 10015 }}
          onClick={() => setSubModal(null)}
        >
          <div className="popup-modal" style={{ maxWidth: "560px" }} onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  className="btn-clear-actions"
                  style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                  onClick={() => setSubModal(null)}
                >
                  &lsaquo; Profile
                </button>
                <h3 style={{ margin: 0 }}>
                  {subModal.mode === "add" ? "Add" : "Edit"} {subModal.type}
                </h3>
              </div>
              <button type="button" className="popup-close" onClick={() => setSubModal(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveSub}>
              <div className="popup-body">
                {subModal.type === "status" && (
                  <div className="popup-row">
                    <label>
                      Employment Status <span className="required">*</span>
                    </label>
                    <select required value={statusId} onChange={(e) => setStatusId(e.target.value)}>
                      <option value="">Select Status</option>
                      {(filterOptions?.employmentStatuses || []).map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {subModal.type === "address" && (
                  <>
                    <div className="popup-row">
                      <label>Address Type *</label>
                      <select
                        value={addrType}
                        onChange={(e) => setAddrType(e.target.value as AlumnusAddressType)}
                      >
                        <option value="Present">Present</option>
                        <option value="Permanent">Permanent</option>
                        {isEmployed && <option value="Employment">Employment</option>}
                      </select>
                    </div>
                    <div className="popup-row">
                      <label>Country *</label>
                      <select required value={country} onChange={(e) => setCountry(e.target.value)}>
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="popup-row">
                      <label>Region / State *</label>
                      <input type="text" required value={region} onChange={(e) => setRegion(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Province</label>
                      <input type="text" value={province} onChange={(e) => setProvince(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>City / Municipality *</label>
                      <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Barangay</label>
                      <input type="text" value={barangay} onChange={(e) => setBarangay(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Street Address *</label>
                      <input type="text" required value={street} onChange={(e) => setStreet(e.target.value)} />
                    </div>
                  </>
                )}

                {subModal.type === "education" && (
                  <>
                    <div className="popup-row">
                      <label>Education Type *</label>
                      <select
                        value={eduType}
                        onChange={(e) => {
                          const val = e.target.value as EducationType;
                          setEduType(val);
                          if (val === "UP_Primary") {
                            setUnivName("University of the Philippines Baguio");
                          }
                        }}
                      >
                        <option value="UP_Primary">UP Primary</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Postgraduate">Postgraduate</option>
                        <option value="Shiftee">Shiftee</option>
                        <option value="Transferee">Transferee</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="popup-row">
                      <label>University *</label>
                      <input
                        type="text"
                        required
                        disabled={eduType === "UP_Primary"}
                        value={univName}
                        onChange={(e) => setUnivName(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>College</label>
                      <input
                        type="text"
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Degree *</label>
                      <input
                        type="text"
                        required
                        value={degreeName}
                        onChange={(e) => setDegreeName(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Major</label>
                      <input type="text" value={majorName} onChange={(e) => setMajorName(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Minor</label>
                      <input type="text" value={minorName} onChange={(e) => setMinorName(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Year Started *</label>
                      <input
                        type="number"
                        required
                        min={1900}
                        max={2100}
                        value={yearStarted}
                        onChange={(e) => setYearStarted(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Year Graduated {eduType === "UP_Primary" ? "*" : ""}</label>
                      <input
                        type="number"
                        required={eduType === "UP_Primary"}
                        min={1900}
                        max={2100}
                        value={yearGraduated}
                        onChange={(e) => setYearGraduated(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Honor / Distinction</label>
                      <input type="text" value={honor} onChange={(e) => setHonor(e.target.value)} />
                    </div>
                  </>
                )}

                {subModal.type === "employment" && (
                  <>
                    <div className="popup-row">
                      <label>Company Name *</label>
                      <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Position *</label>
                      <input type="text" required value={position} onChange={(e) => setPosition(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Year Started *</label>
                      <input
                        type="number"
                        required
                        value={empYearStarted}
                        onChange={(e) => setEmpYearStarted(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Company Email</label>
                      <input type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Company Mobile</label>
                      <input type="text" value={companyMobile} onChange={(e) => setCompanyMobile(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Business Website</label>
                      <input type="text" value={businessWebsite} onChange={(e) => setBusinessWebsite(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Country *</label>
                      <select required value={country} onChange={(e) => setCountry(e.target.value)}>
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="popup-row">
                      <label>Region *</label>
                      <input type="text" required value={region} onChange={(e) => setRegion(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>City *</label>
                      <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Street Address *</label>
                      <input type="text" required value={street} onChange={(e) => setStreet(e.target.value)} />
                    </div>
                  </>
                )}

                {subModal.type === "membership" && (
                  <>
                    <div className="popup-row">
                      <label>Chapter Name *</label>
                      <input type="text" required value={chapterName} onChange={(e) => setChapterName(e.target.value)} />
                    </div>
                    <div className="popup-row">
                      <label>Highest Position *</label>
                      <input
                        type="text"
                        required
                        value={highestPosition}
                        onChange={(e) => setHighestPosition(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Year Started *</label>
                      <input
                        type="number"
                        required
                        value={memYearStarted}
                        onChange={(e) => setMemYearStarted(e.target.value)}
                      />
                    </div>
                    <div className="popup-row">
                      <label>Year Ended</label>
                      <input
                        type="number"
                        value={memYearEnded}
                        onChange={(e) => setMemYearEnded(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setSubModal(null)}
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

      {/* Sub-Record Password Delete Modal */}
      {subDelete && (
        <div className="popup-overlay active" style={{ zIndex: 10025 }}>
          <div className="popup-modal" style={{ maxWidth: "420px" }}>
            <div className="popup-header">
              <h3>Confirm Deletion</h3>
              <button type="button" className="popup-close" onClick={() => setSubDelete(null)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleConfirmSubDelete}>
              <div className="popup-body">
                <p style={{ marginBottom: "12px" }}>
                  Enter admin password to permanently delete <strong>{subDelete.label}</strong>.
                </p>
                <div className="popup-row">
                  <label>Admin Password *</label>
                  <input
                    type="password"
                    required
                    value={delPwd}
                    onChange={(e) => setDelPwd(e.target.value)}
                  />
                </div>
              </div>
              <div className="popup-footer">
                <button
                  type="button"
                  className="btn-clear-actions"
                  onClick={() => setSubDelete(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-apply-actions"
                  disabled={busy || !delPwd.trim()}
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
