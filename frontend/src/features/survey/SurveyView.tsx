"use client";

import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { COUNTRY_DIAL_CODES } from "@/lib/constants/countries";
import { SurveyAddressBlock } from "./SurveyAddressBlock";
import type {
  AdvancedEducationEntry,
  RefOption,
  SurveyAddressInput,
  SurveyOptions,
  SurveySubmissionPayload,
  UpbDegreeOption,
} from "@/types/survey";

const DRAFT_KEY = "upb_survey_draft_data";
const PAGE_KEY = "upb_survey_current_page";
const CURRENT_YEAR = new Date().getFullYear();

const EMPTY_ADDRESS: SurveyAddressInput = {
  country: "",
  region: "",
  province: "",
  city: "",
  barangay: "",
  streetAddress: "",
};

const INITIAL_FORM: SurveySubmissionPayload = {
  familyName: "",
  givenName: "",
  middleName: "",
  maidenName: "",
  sexAtBirth: "",
  gender: "",
  presentAddress: { ...EMPTY_ADDRESS },
  permanentAddress: { ...EMPTY_ADDRESS },
  countryCode: "+63",
  mobileNumber: "",
  emailAddress: "",
  socialMediaLink: "",
  studentId: "",
  titleId: "Not Applicable",
  upbCollegeId: "",
  upbDegreeId: "",
  upbMajorId: "",
  upbMinorId: "",
  upbYearStarted: "",
  upbYearGraduated: "",
  upbHonor: "",
  advancedEducations: [],
  academicPathId: "1",
  shifteePreviousCollegeId: "",
  shifteePreviousDegreeId: "",
  shifteePreviousMajorId: "",
  shifteePreviousMinorId: "",
  transfereePreviousUniversity: "",
  transfereePreviousCollege: "",
  transfereePreviousDegree: "",
  employmentStatusIds: [],
  company: "",
  position: "",
  employmentYearStarted: "",
  employmentAddress: { ...EMPTY_ADDRESS },
  employmentMobileNumber: "",
  employmentEmailAddress: "",
  employmentBusinessWebsite: "",
  isAlumniAssocMember: "",
  chapterId: "",
  alumniAssocHighestPosition: "",
  alumniAssocYearStarted: "",
  alumniAssocYearEnded: "",
};

function sanitizeAlpha(v: string): string {
  return v.replace(/[^a-zA-Z\s\-']/g, "").replace(/\s{2,}/g, " ");
}

function sanitizeDigits(v: string, maxLen: number): string {
  return v.replace(/[^0-9]/g, "").slice(0, maxLen);
}

function AutosuggestInput({
  id,
  placeholder,
  value,
  type,
  degreeTypeId,
  invalid,
  onChange,
}: {
  id: string;
  placeholder: string;
  value: string;
  type: "university" | "degree";
  degreeTypeId?: number;
  invalid?: boolean;
  onChange: (val: string) => void;
}) {
  const [items, setItems] = useState<RefOption[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onOutside);
    return () => document.removeEventListener("click", onOutside);
  }, []);

  useEffect(() => {
    if (!open || !value.trim()) {
      setItems([]);
      return;
    }
    const t = window.setTimeout(() => {
      api.reference.autosuggest(type, value, degreeTypeId).then(setItems);
    }, 50);
    return () => window.clearTimeout(t);
  }, [value, open, type, degreeTypeId]);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        maxLength={128}
        className={invalid ? "input-invalid" : ""}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
      />
      {open && items.length > 0 && (
        <div className="autosuggest-dropdown active">
          {items.map((opt) => (
            <div
              key={opt.id}
              className="autosuggest-item"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt.name);
                setOpen(false);
              }}
            >
              {opt.name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SurveyView() {
  const [options, setOptions] = useState<SurveyOptions | null>(null);
  const [form, setForm] = useState<SurveySubmissionPayload>(INITIAL_FORM);
  const [page, setPage] = useState(1);
  const [sameAsPermanent, setSameAsPermanent] = useState(false);
  const [empSameAsPresent, setEmpSameAsPresent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [studentIdExists, setStudentIdExists] = useState(false);

  // Dynamic UPB cascades
  const [upbDegrees, setUpbDegrees] = useState<UpbDegreeOption[]>([]);
  const [upbMajors, setUpbMajors] = useState<RefOption[]>([]);
  const [upbMinors, setUpbMinors] = useState<RefOption[]>([]);

  const [shiftDegrees, setShiftDegrees] = useState<UpbDegreeOption[]>([]);
  const [shiftMajors, setShiftMajors] = useState<RefOption[]>([]);
  const [shiftMinors, setShiftMinors] = useState<RefOption[]>([]);

  // Modals
  const [resetOpen, setResetOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const hydratedRef = useRef(false);

  // Load reference options & restore draft from localStorage
  useEffect(() => {
    api.reference.getSurveyOptions().then(setOptions);
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SurveySubmissionPayload>;
          setForm({ ...INITIAL_FORM, ...parsed });
        }
        const savedPage = Number.parseInt(window.sessionStorage.getItem(PAGE_KEY) || "1", 10);
        if (savedPage >= 1 && savedPage <= 4) setPage(savedPage);
      } catch {
        // Ignore corrupt draft
      } finally {
        hydratedRef.current = true;
      }
    }
  }, []);

  // Persist draft on change
  useEffect(() => {
    if (!hydratedRef.current || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      window.sessionStorage.setItem(PAGE_KEY, String(page));
    } catch {
      // Ignore quota
    }
  }, [form, page]);

  // Cascade UPB College -> Degrees
  useEffect(() => {
    const cid = Number.parseInt(form.upbCollegeId, 10);
    if (!cid) {
      setUpbDegrees([]);
      return;
    }
    api.reference.getUpbDegrees(cid).then(setUpbDegrees);
  }, [form.upbCollegeId]);

  // Cascade UPB Degree -> Majors/Minors
  useEffect(() => {
    const did = Number.parseInt(form.upbDegreeId, 10);
    if (!did) {
      setUpbMajors([]);
      setUpbMinors([]);
      return;
    }
    api.reference.getUpbSpecializations(did).then((res) => {
      setUpbMajors(res.majors);
      setUpbMinors(res.minors);
    });
  }, [form.upbDegreeId]);

  // Cascade Shiftee College -> Degrees (filtering out currently selected UPB degree!)
  useEffect(() => {
    const cid = Number.parseInt(form.shifteePreviousCollegeId, 10);
    if (!cid) {
      setShiftDegrees([]);
      return;
    }
    api.reference.getUpbDegrees(cid).then((list) => {
      setShiftDegrees(list.filter((d) => String(d.degreeId) !== form.upbDegreeId));
    });
  }, [form.shifteePreviousCollegeId, form.upbDegreeId]);

  // Cascade Shiftee Degree -> Majors/Minors
  useEffect(() => {
    const did = Number.parseInt(form.shifteePreviousDegreeId, 10);
    if (!did) {
      setShiftMajors([]);
      setShiftMinors([]);
      return;
    }
    api.reference.getUpbSpecializations(did).then((res) => {
      setShiftMajors(res.majors);
      setShiftMinors(res.minors);
    });
  }, [form.shifteePreviousDegreeId]);

  // Live Student ID uniqueness check when 9 digits entered
  useEffect(() => {
    const digits = form.studentId.replace(/\D/g, "");
    if (digits.length !== 9) {
      setStudentIdExists(false);
      return;
    }
    const formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
    let active = true;
    api.survey.checkStudentId(formatted).then((exists) => {
      if (active) setStudentIdExists(exists);
    });
    return () => {
      active = false;
    };
  }, [form.studentId]);

  const validatePage = (targetPage: number): boolean => {
    const errs: Record<string, string> = {};
    const req = (key: string, val: string, msg = "This field is required.") => {
      if (!val || !val.trim()) errs[key] = msg;
    };
    const checkYear = (key: string, val: string) => {
      const n = Number.parseInt(val, 10);
      if (!/^\d{4}$/.test(val) || n < 1900 || n > CURRENT_YEAR) {
        errs[key] = `Enter a valid year between 1900 and ${CURRENT_YEAR}.`;
      }
    };

    if (targetPage === 1) {
      req("familyName", form.familyName);
      req("givenName", form.givenName);
      req("sexAtBirth", form.sexAtBirth);
      req("gender", form.gender);

      const checkAddr = (prefix: "present" | "permanent", addr: SurveyAddressInput) => {
        req(`${prefix}Country`, addr.country);
        req(`${prefix}Region`, addr.region);
        if (!(addr.country === "Philippines" && addr.region.includes("NCR"))) {
          req(`${prefix}Province`, addr.province);
        }
        req(`${prefix}City`, addr.city);
        req(`${prefix}StreetAddress`, addr.streetAddress);
      };
      checkAddr("present", form.presentAddress);
      checkAddr("permanent", form.permanentAddress);

      if (!/^\d{10,16}$/.test(form.mobileNumber)) {
        errs.mobileNumber = "Mobile number must be 10 to 16 digits.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.emailAddress)) {
        errs.emailAddress = "Enter a valid email address.";
      }
    }

    if (targetPage === 2) {
      const digits = form.studentId.replace(/\D/g, "");
      const yrPart = Number.parseInt(digits.slice(0, 4), 10);
      if (digits.length !== 9 || yrPart < 1900 || yrPart > CURRENT_YEAR) {
        errs.studentId = `Enter a valid 9-digit UP Student Number (year 1900–${CURRENT_YEAR}).`;
      } else if (studentIdExists) {
        errs.studentId = "This Student Number is already registered.";
      }
      req("upbCollegeId", form.upbCollegeId);
      req("upbDegreeId", form.upbDegreeId);
      checkYear("upbYearStarted", form.upbYearStarted);
      checkYear("upbYearGraduated", form.upbYearGraduated);
      if (
        !errs.upbYearStarted &&
        !errs.upbYearGraduated &&
        Number(form.upbYearGraduated) < Number(form.upbYearStarted)
      ) {
        errs.upbYearGraduated = "Year graduated cannot be earlier than year started.";
      }

      form.advancedEducations.forEach((edu, idx) => {
        req(`adv_type_${idx}`, edu.degreeTypeId);
        req(`adv_univ_${idx}`, edu.university);
        req(`adv_deg_${idx}`, edu.degree);
        checkYear(`adv_start_${idx}`, edu.yearStarted);
        if (!edu.currentlyTaking) {
          checkYear(`adv_grad_${idx}`, edu.yearGraduated);
        }
      });

      if (form.academicPathId === "2") {
        req("shifteePreviousCollegeId", form.shifteePreviousCollegeId);
        req("shifteePreviousDegreeId", form.shifteePreviousDegreeId);
      } else if (form.academicPathId === "3") {
        req("transfereePreviousUniversity", form.transfereePreviousUniversity);
        req("transfereePreviousDegree", form.transfereePreviousDegree);
      }
    }

    if (targetPage === 3) {
      if (form.employmentStatusIds.length === 0) {
        errs.employmentStatus = "Please select at least one employment status.";
      }
      const isEmployed =
        form.employmentStatusIds.includes("1") || form.employmentStatusIds.includes("2");
      if (isEmployed) {
        req("company", form.company);
        req("position", form.position);
        checkYear("employmentYearStarted", form.employmentYearStarted);
        req("employmentCountry", form.employmentAddress.country);
        req("employmentRegion", form.employmentAddress.region);
        if (
          !(
            form.employmentAddress.country === "Philippines" &&
            form.employmentAddress.region.includes("NCR")
          )
        ) {
          req("employmentProvince", form.employmentAddress.province);
        }
        req("employmentCity", form.employmentAddress.city);
        req("employmentStreetAddress", form.employmentAddress.streetAddress);
      }
    }

    if (targetPage === 4) {
      req("isAlumniAssocMember", form.isAlumniAssocMember, "Please select Yes or No.");
      if (form.isAlumniAssocMember === "Yes") {
        req("chapterId", form.chapterId);
        req("alumniAssocHighestPosition", form.alumniAssocHighestPosition);
        checkYear("alumniAssocYearStarted", form.alumniAssocYearStarted);
        if (form.alumniAssocYearEnded.trim()) {
          checkYear("alumniAssocYearEnded", form.alumniAssocYearEnded);
          if (Number(form.alumniAssocYearEnded) <= Number(form.alumniAssocYearStarted)) {
            errs.alumniAssocYearEnded = "Year ended must be greater than year started.";
          }
        }
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (!validatePage(page)) return;
    setPage((p) => Math.min(4, p + 1));
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const handlePrev = () => {
    setPage((p) => Math.max(1, p - 1));
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const handleResetPageOnly = () => {
    setForm((prev) => {
      if (page === 1) {
        setSameAsPermanent(false);
        return {
          ...prev,
          familyName: "",
          givenName: "",
          middleName: "",
          maidenName: "",
          sexAtBirth: "",
          gender: "",
          presentAddress: { ...EMPTY_ADDRESS },
          permanentAddress: { ...EMPTY_ADDRESS },
          countryCode: "+63",
          mobileNumber: "",
          emailAddress: "",
          socialMediaLink: "",
        };
      }
      if (page === 2) {
        return {
          ...prev,
          studentId: "",
          titleId: "Not Applicable",
          upbCollegeId: "",
          upbDegreeId: "",
          upbMajorId: "",
          upbMinorId: "",
          upbYearStarted: "",
          upbYearGraduated: "",
          upbHonor: "",
          advancedEducations: [],
          academicPathId: "1",
          shifteePreviousCollegeId: "",
          shifteePreviousDegreeId: "",
          shifteePreviousMajorId: "",
          shifteePreviousMinorId: "",
          transfereePreviousUniversity: "",
          transfereePreviousCollege: "",
          transfereePreviousDegree: "",
        };
      }
      if (page === 3) {
        setEmpSameAsPresent(false);
        return {
          ...prev,
          employmentStatusIds: [],
          company: "",
          position: "",
          employmentYearStarted: "",
          employmentAddress: { ...EMPTY_ADDRESS },
          employmentMobileNumber: "",
          employmentEmailAddress: "",
          employmentBusinessWebsite: "",
        };
      }
      return {
        ...prev,
        isAlumniAssocMember: "",
        chapterId: "",
        alumniAssocHighestPosition: "",
        alumniAssocYearStarted: "",
        alumniAssocYearEnded: "",
      };
    });
    setErrors({});
    setResetOpen(false);
  };

  const handleResetAll = () => {
    setForm(INITIAL_FORM);
    setSameAsPermanent(false);
    setEmpSameAsPresent(false);
    setErrors({});
    setPage(1);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DRAFT_KEY);
      window.sessionStorage.removeItem(PAGE_KEY);
    }
    setResetOpen(false);
  };

  const handleAddAdvancedEdu = () => {
    if (form.advancedEducations.length >= 5) return;
    setForm((prev) => ({
      ...prev,
      // Lock prior cards' currentlyTaking to false (only latest can be currently taking)
      advancedEducations: [
        ...prev.advancedEducations.map((e) => ({ ...e, currentlyTaking: false })),
        {
          degreeTypeId: "",
          university: "",
          degree: "",
          yearStarted: "",
          yearGraduated: "",
          currentlyTaking: false,
        },
      ],
    }));
  };

  const updateAdvancedEdu = (idx: number, patch: Partial<AdvancedEducationEntry>) => {
    setForm((prev) => {
      const nextList = prev.advancedEducations.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      );
      let nextStatuses = prev.employmentStatusIds;
      if (patch.currentlyTaking && !nextStatuses.includes("5")) {
        nextStatuses = [...nextStatuses, "5"];
      }
      return { ...prev, advancedEducations: nextList, employmentStatusIds: nextStatuses };
    });
  };

  const toggleEmploymentStatus = (idStr: string) => {
    setForm((prev) => {
      const has = prev.employmentStatusIds.includes(idStr);
      const next = has
        ? prev.employmentStatusIds.filter((s) => s !== idStr)
        : [...prev.employmentStatusIds, idStr];
      return { ...prev, employmentStatusIds: next };
    });
  };

  const isEmployedGroup =
    form.employmentStatusIds.includes("1") || form.employmentStatusIds.includes("2");
  const isUnemployedGroup =
    form.employmentStatusIds.includes("3") || form.employmentStatusIds.includes("4");

  const handleConfirmSubmit = async () => {
    if (!validatePage(4)) {
      setSubmitOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      await api.survey.submit(form);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(DRAFT_KEY);
        window.sessionStorage.removeItem(PAGE_KEY);
      }
      setSubmitOpen(false);
      setSuccessOpen(true);
      window.setTimeout(() => {
        window.location.href = "/";
      }, 5000);
    } catch (err) {
      window.alert((err as Error).message || "Failed to submit survey.");
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Reset Modal */}
      <div
        id="reset-overlay"
        className={`popup-overlay${resetOpen ? " active" : ""}`}
        onClick={() => setResetOpen(false)}
      >
        <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
          <div className="popup-header">
            <h3>Reset Entries</h3>
            <button type="button" className="popup-close" onClick={() => setResetOpen(false)}>
              <i className="fas fa-times" />
            </button>
          </div>
          <div className="popup-body">
            <p>
              Are you sure you want to reset your responses? Your current progress will be lost.
            </p>
          </div>
          <div className="popup-footer">
            <button
              type="button"
              className="btn-apply-actions"
              onClick={() => setResetOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-clear-actions"
              id="confirm-reset-btn"
              onClick={handleResetPageOnly}
            >
              Reset Page Only
            </button>
            <button
              type="button"
              className="btn-clear-actions"
              id="confirm-reset-all-btn"
              onClick={handleResetAll}
            >
              Reset All
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      <div
        id="submit-overlay"
        className={`popup-overlay${submitOpen ? " active" : ""}`}
        onClick={() => setSubmitOpen(false)}
      >
        <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
          <div className="popup-header">
            <h3>Confirm Submission</h3>
            <button type="button" className="popup-close" onClick={() => setSubmitOpen(false)}>
              <i className="fas fa-times" />
            </button>
          </div>
          <div className="popup-body">
            <p>Are you sure you want to submit your responses?</p>
          </div>
          <div className="popup-footer">
            <button
              type="button"
              className="btn-clear-actions"
              onClick={() => setSubmitOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-apply-actions"
              id="confirm-submit-btn"
              disabled={submitting}
              onClick={handleConfirmSubmit}
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </div>

      {/* Success Countdown Modal */}
      <div id="success-overlay" className={`popup-overlay${successOpen ? " active" : ""}`}>
        <div className="popup-modal" onClick={(e) => e.stopPropagation()}>
          <div className="popup-header">
            <h3>Thank you!</h3>
          </div>
          <div className="timer-bar-container">
            <div id="timerBar" className={`timer-bar${successOpen ? " animate" : ""}`} />
          </div>
          <div className="popup-body" style={{ padding: "10px" }}>
            <p>
              Thank you for answering the survey! You will be redirected to the home page shortly.
              If you do not wish to wait, <a href="/">click here</a>.
            </p>
          </div>
        </div>
      </div>

      <main>
        <div className="survey-container">
          <div className="survey-header">Alumni Tracer Survey</div>
          <div className="survey-description">
            <p>
              Please spare a few minutes of your time to participate in this UP Alumni Survey. Your
              participation is <b>voluntary</b>, and your answers in this form will be kept{" "}
              <b>confidential</b>. This will be used for <b>assessment and research purposes</b>.
            </p>
          </div>
          <div className="survey-content">
            <p style={{ fontSize: "14px", color: "#494949", marginBottom: "15px", fontStyle: "italic" }}>
              (Fields marked with <span className="required">*</span> are required)
            </p>

            <form id="surveyPage1Form" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
              {/* PAGE 1 */}
              {page === 1 && (
                <div className="survey-page show" id="survey-page-1">
                  <h1>A. Personal and Demographic Information</h1>
                  <h2>1. Name &amp; Identity</h2>
                  <div className="section-card">
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="familyName">
                          1.1 Family Name<span className="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="familyName"
                          placeholder="Dela Cruz"
                          maxLength={64}
                          className={errors.familyName ? "input-invalid" : ""}
                          value={form.familyName}
                          onChange={(e) =>
                            setForm({ ...form, familyName: sanitizeAlpha(e.target.value) })
                          }
                        />
                        {errors.familyName && (
                          <div className="field-inline-error">{errors.familyName}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="givenName">
                          1.2 Given Name<span className="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="givenName"
                          placeholder="Juan"
                          maxLength={64}
                          className={errors.givenName ? "input-invalid" : ""}
                          value={form.givenName}
                          onChange={(e) =>
                            setForm({ ...form, givenName: sanitizeAlpha(e.target.value) })
                          }
                        />
                        {errors.givenName && (
                          <div className="field-inline-error">{errors.givenName}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="middleName">1.3 Middle Name</label>
                        <input
                          type="text"
                          id="middleName"
                          placeholder="Optional"
                          maxLength={64}
                          value={form.middleName}
                          onChange={(e) =>
                            setForm({ ...form, middleName: sanitizeAlpha(e.target.value) })
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="maidenName">1.4 Maiden Name</label>
                        <input
                          type="text"
                          id="maidenName"
                          placeholder="Optional"
                          maxLength={64}
                          value={form.maidenName}
                          onChange={(e) =>
                            setForm({ ...form, maidenName: sanitizeAlpha(e.target.value) })
                          }
                        />
                      </div>

                      <div className="form-field">
                        <label htmlFor="sexAtBirth">
                          1.5 Sex at Birth<span className="required">*</span>
                        </label>
                        <select
                          id="sexAtBirth"
                          className={errors.sexAtBirth ? "input-invalid" : ""}
                          value={form.sexAtBirth}
                          onChange={(e) => setForm({ ...form, sexAtBirth: e.target.value })}
                        >
                          <option value="">Select Sex at Birth</option>
                          {(options?.sexOptions || []).map((s) => (
                            <option key={s.id} value={String(s.id)}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        {errors.sexAtBirth && (
                          <div className="field-inline-error">{errors.sexAtBirth}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="gender">
                          1.6 Gender<span className="required">*</span>
                        </label>
                        <select
                          id="gender"
                          className={errors.gender ? "input-invalid" : ""}
                          value={form.gender}
                          onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        >
                          <option value="">Select Gender</option>
                          {(options?.genderOptions || []).map((g) => (
                            <option key={g.id} value={String(g.id)}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                        {errors.gender && <div className="field-inline-error">{errors.gender}</div>}
                      </div>
                    </div>
                  </div>

                  <h2>2. Present Address</h2>
                  <div className="section-card">
                    <SurveyAddressBlock
                      prefix="present"
                      sectionNumber="2"
                      value={form.presentAddress}
                      errors={errors}
                      onChange={(next) =>
                        setForm((prev) => ({
                          ...prev,
                          presentAddress: next,
                          permanentAddress: sameAsPermanent ? { ...next } : prev.permanentAddress,
                        }))
                      }
                    />
                  </div>

                  <h2>3. Permanent Address</h2>
                  <div className="section-card">
                    <div style={{ marginBottom: "14px" }}>
                      <label htmlFor="sameAsPermanent" className="same-address-check">
                        <input
                          type="checkbox"
                          id="sameAsPermanent"
                          checked={sameAsPermanent}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setSameAsPermanent(checked);
                            if (checked) {
                              setForm((prev) => ({
                                ...prev,
                                permanentAddress: { ...prev.presentAddress },
                              }));
                            }
                          }}
                        />
                        <span>Same as present address</span>
                      </label>
                    </div>
                    <SurveyAddressBlock
                      prefix="permanent"
                      sectionNumber="3"
                      value={form.permanentAddress}
                      errors={errors}
                      onChange={(next) => {
                        setSameAsPermanent(false);
                        setForm((prev) => ({ ...prev, permanentAddress: next }));
                      }}
                    />
                  </div>

                  <h2 id="contact-information-label">4. Contact Information</h2>
                  <div className="section-card">
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="mobileNumber">
                          4.1 Mobile Number<span className="required">*</span>
                        </label>
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <select
                            id="countryCode"
                            name="countryCode"
                            className="page-one-input"
                            style={{ maxWidth: "110px", flexShrink: 0 }}
                            value={form.countryCode}
                            onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                          >
                            {COUNTRY_DIAL_CODES.map((c) => (
                              <option key={`${c.code}-${c.label}`} value={c.code}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            id="mobileNumber"
                            name="mobileNumber"
                            inputMode="numeric"
                            maxLength={16}
                            placeholder="Enter your Mobile Number"
                            title="Enter 10 to 16 digits"
                            style={{ flex: 1 }}
                            className={`page-one-input${errors.mobileNumber ? " input-invalid" : ""}`}
                            value={form.mobileNumber}
                            onChange={(e) =>
                              setForm({ ...form, mobileNumber: sanitizeDigits(e.target.value, 16) })
                            }
                          />
                        </div>
                        {errors.mobileNumber && (
                          <div className="field-inline-error">{errors.mobileNumber}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="emailAddress">
                          4.2 Email Address<span className="required">*</span>
                        </label>
                        <input
                          type="email"
                          id="emailAddress"
                          name="emailAddress"
                          placeholder="Enter your Email Address"
                          maxLength={64}
                          className={`page-one-input${errors.emailAddress ? " input-invalid" : ""}`}
                          value={form.emailAddress}
                          onChange={(e) => setForm({ ...form, emailAddress: e.target.value })}
                        />
                        {errors.emailAddress && (
                          <div className="field-inline-error">{errors.emailAddress}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="socialMediaLink">
                          4.3 Social Media (Facebook, LinkedIn etc.)
                        </label>
                        <input
                          type="text"
                          id="socialMediaLink"
                          name="socialMediaLink"
                          className="page-one-input"
                          placeholder="Enter your Primary Social Media URL"
                          title="Enter a valid website URL (optionally include http:// or https://)"
                          maxLength={64}
                          value={form.socialMediaLink}
                          onChange={(e) => setForm({ ...form, socialMediaLink: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PAGE 2 */}
              {page === 2 && (
                <div className="survey-page show" id="survey-page-2">
                  <h1>B. Educational Information</h1>
                  <h2>1. Educational Details</h2>
                  <div className="section-card">
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="studentID">
                          1.1 UP Student Number (9 digits)<span className="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="studentID"
                          inputMode="numeric"
                          placeholder="202012345"
                          maxLength={9}
                          className={errors.studentId || studentIdExists ? "input-invalid" : ""}
                          value={form.studentId}
                          onChange={(e) =>
                            setForm({ ...form, studentId: sanitizeDigits(e.target.value, 9) })
                          }
                        />
                        {(errors.studentId || studentIdExists) && (
                          <div className="field-inline-error">
                            {errors.studentId || "This Student Number is already registered."}
                          </div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="title">
                          1.2 Title / Honorific<span className="required">*</span>
                        </label>
                        <select
                          id="title"
                          value={form.titleId}
                          onChange={(e) => setForm({ ...form, titleId: e.target.value })}
                        >
                          <option value="Not Applicable">Not Applicable</option>
                          {(options?.titleOptions || []).map((t) => (
                            <option key={t.id} value={String(t.id)}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <h2>2. UP Baguio Academic Profile</h2>
                  <div className="section-card">
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="upbCollege">
                          2.1 UPB College<span className="required">*</span>
                        </label>
                        <select
                          id="upbCollege"
                          className={errors.upbCollegeId ? "input-invalid" : ""}
                          value={form.upbCollegeId}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              upbCollegeId: e.target.value,
                              upbDegreeId: "",
                              upbMajorId: "",
                              upbMinorId: "",
                            })
                          }
                        >
                          <option value="">Select College</option>
                          {(options?.upbColleges || []).map((c) => (
                            <option key={c.id} value={String(c.id)}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        {errors.upbCollegeId && (
                          <div className="field-inline-error">{errors.upbCollegeId}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="upbDegree">
                          2.2 UPB Degree Program<span className="required">*</span>
                        </label>
                        <select
                          id="upbDegree"
                          disabled={!form.upbCollegeId}
                          className={errors.upbDegreeId ? "input-invalid" : ""}
                          value={form.upbDegreeId}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              upbDegreeId: e.target.value,
                              upbMajorId: "",
                              upbMinorId: "",
                            })
                          }
                        >
                          <option value="">Select Degree</option>
                          {upbDegrees.map((d) => (
                            <option key={d.degreeId} value={String(d.degreeId)}>
                              {d.degreeName}
                            </option>
                          ))}
                        </select>
                        {errors.upbDegreeId && (
                          <div className="field-inline-error">{errors.upbDegreeId}</div>
                        )}
                      </div>

                      {upbMajors.length > 0 && (
                        <div className="form-field">
                          <label htmlFor="upbMajor">2.3 Major</label>
                          <select
                            id="upbMajor"
                            value={form.upbMajorId}
                            onChange={(e) => setForm({ ...form, upbMajorId: e.target.value })}
                          >
                            <option value="">N/A (Not Applicable)</option>
                            {upbMajors.map((m) => (
                              <option key={m.id} value={String(m.id)}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {upbMinors.length > 0 && (
                        <div className="form-field">
                          <label htmlFor="upbMinor">2.4 Minor</label>
                          <select
                            id="upbMinor"
                            value={form.upbMinorId}
                            onChange={(e) => setForm({ ...form, upbMinorId: e.target.value })}
                          >
                            <option value="">N/A (Not Applicable)</option>
                            {upbMinors.map((m) => (
                              <option key={m.id} value={String(m.id)}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="form-field">
                        <label htmlFor="upbYearStarted">
                          2.5 Year Started<span className="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="upbYearStarted"
                          inputMode="numeric"
                          placeholder="YYYY"
                          maxLength={4}
                          className={errors.upbYearStarted ? "input-invalid" : ""}
                          value={form.upbYearStarted}
                          onChange={(e) =>
                            setForm({ ...form, upbYearStarted: sanitizeDigits(e.target.value, 4) })
                          }
                        />
                        {errors.upbYearStarted && (
                          <div className="field-inline-error">{errors.upbYearStarted}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="upbYearGraduated">
                          2.6 Year Graduated<span className="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="upbYearGraduated"
                          inputMode="numeric"
                          placeholder="YYYY"
                          maxLength={4}
                          className={errors.upbYearGraduated ? "input-invalid" : ""}
                          value={form.upbYearGraduated}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              upbYearGraduated: sanitizeDigits(e.target.value, 4),
                            })
                          }
                        />
                        {errors.upbYearGraduated && (
                          <div className="field-inline-error">{errors.upbYearGraduated}</div>
                        )}
                      </div>

                      <div className="form-field">
                        <label htmlFor="upbHonor">2.7 Honor / Distinction</label>
                        <select
                          id="upbHonor"
                          value={form.upbHonor}
                          onChange={(e) => setForm({ ...form, upbHonor: e.target.value })}
                        >
                          <option value="">N/A</option>
                          <option value="Summa Cum Laude">Summa Cum Laude</option>
                          <option value="Magna Cum Laude">Magna Cum Laude</option>
                          <option value="Cum Laude">Cum Laude</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <h2>3. Advanced / Postgraduate Education (Optional)</h2>
                  <div className="section-card" id="advancedEducationCard">
                    {form.advancedEducations.map((edu, idx) => {
                      const isLatest = idx === form.advancedEducations.length - 1;
                      return (
                        <div
                          key={idx}
                          style={{
                            border: "1px solid var(--border-color)",
                            borderRadius: "8px",
                            padding: "16px",
                            marginBottom: "14px",
                            background: "#fafafa",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "12px",
                            }}
                          >
                            <strong>Additional Educational Attainment #{idx + 1}</strong>
                            <button
                              type="button"
                              className="btn-clear-actions"
                              style={{ padding: "5px 12px", fontSize: "0.85rem" }}
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  advancedEducations: prev.advancedEducations.filter(
                                    (_, i) => i !== idx
                                  ),
                                }))
                              }
                            >
                              Remove
                            </button>
                          </div>
                          <div className="form-grid">
                            <div className="form-field">
                              <label>
                                Degree Type<span className="required">*</span>
                              </label>
                              <select
                                className={errors[`adv_type_${idx}`] ? "input-invalid" : ""}
                                value={edu.degreeTypeId}
                                onChange={(e) =>
                                  updateAdvancedEdu(idx, { degreeTypeId: e.target.value })
                                }
                              >
                                <option value="">Select Degree Type</option>
                                {(options?.degreeTypes || []).map((dt) => (
                                  <option key={dt.id} value={String(dt.id)}>
                                    {dt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="form-field">
                              <label>
                                University / Institution<span className="required">*</span>
                              </label>
                              <AutosuggestInput
                                id={`advUniv_${idx}`}
                                placeholder="University name"
                                type="university"
                                value={edu.university}
                                invalid={Boolean(errors[`adv_univ_${idx}`])}
                                onChange={(v) => updateAdvancedEdu(idx, { university: v })}
                              />
                            </div>
                            <div className="form-field">
                              <label>
                                Degree / Program<span className="required">*</span>
                              </label>
                              <AutosuggestInput
                                id={`advDeg_${idx}`}
                                placeholder="Degree name"
                                type="degree"
                                degreeTypeId={Number.parseInt(edu.degreeTypeId, 10) || undefined}
                                value={edu.degree}
                                invalid={Boolean(errors[`adv_deg_${idx}`])}
                                onChange={(v) => updateAdvancedEdu(idx, { degree: v })}
                              />
                            </div>
                            <div className="form-field">
                              <label>
                                Year Started<span className="required">*</span>
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="YYYY"
                                maxLength={4}
                                className={errors[`adv_start_${idx}`] ? "input-invalid" : ""}
                                value={edu.yearStarted}
                                onChange={(e) =>
                                  updateAdvancedEdu(idx, {
                                    yearStarted: sanitizeDigits(e.target.value, 4),
                                  })
                                }
                              />
                            </div>
                            {!edu.currentlyTaking && (
                              <div className="form-field">
                                <label>
                                  Year Graduated<span className="required">*</span>
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="YYYY"
                                  maxLength={4}
                                  className={errors[`adv_grad_${idx}`] ? "input-invalid" : ""}
                                  value={edu.yearGraduated}
                                  onChange={(e) =>
                                    updateAdvancedEdu(idx, {
                                      yearGraduated: sanitizeDigits(e.target.value, 4),
                                    })
                                  }
                                />
                              </div>
                            )}
                            <div className="form-field" style={{ justifyContent: "flex-end" }}>
                              <label className="checkbox-label" style={{ opacity: isLatest ? 1 : 0.5 }}>
                                <input
                                  type="checkbox"
                                  disabled={!isLatest}
                                  checked={edu.currentlyTaking}
                                  onChange={(e) =>
                                    updateAdvancedEdu(idx, {
                                      currentlyTaking: e.target.checked,
                                      yearGraduated: e.target.checked ? "" : edu.yearGraduated,
                                    })
                                  }
                                />
                                <span className="custom-checkbox" />
                                <span>Currently taking</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {form.advancedEducations.length < 5 ? (
                      <button
                        type="button"
                        id="addMoreBtn"
                        className="btn-apply-actions"
                        onClick={handleAddAdvancedEdu}
                      >
                        <i className="fas fa-plus" style={{ marginRight: "6px" }} />
                        Add Educational Attainment
                      </button>
                    ) : (
                      <p
                        id="attainmentLimitMessage"
                        style={{ color: "var(--up-terracotta)", fontWeight: 600 }}
                      >
                        Maximum of 5 educational attainments only.
                      </p>
                    )}
                  </div>

                  <h2>4. Other Academic Information</h2>
                  <div className="section-card">
                    <label>
                      4.1 Academic Path<span className="required">*</span>
                    </label>
                    <div className="radio-group" style={{ marginTop: "8px" }}>
                      {(
                        [
                          ["1", "Regular Student"],
                          ["2", "Shiftee"],
                          ["3", "Transferee"],
                          ["4", "Other"],
                        ] as const
                      ).map(([val, lbl]) => (
                        <label key={val} className="radio-label">
                          <input
                            type="radio"
                            name="academicPath"
                            value={val}
                            checked={form.academicPathId === val}
                            onChange={() => setForm({ ...form, academicPathId: val })}
                          />
                          <span className="custom-radio" />
                          <span className="radio-label-text">{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {form.academicPathId === "2" && (
                    <div className="shiftee-information">
                      <h2>5. Shiftee Information</h2>
                      <div className="section-card">
                        <div className="form-grid">
                          <div className="form-field">
                            <label>
                              Previous UPB College<span className="required">*</span>
                            </label>
                            <select
                              className={errors.shifteePreviousCollegeId ? "input-invalid" : ""}
                              value={form.shifteePreviousCollegeId}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  shifteePreviousCollegeId: e.target.value,
                                  shifteePreviousDegreeId: "",
                                  shifteePreviousMajorId: "",
                                  shifteePreviousMinorId: "",
                                })
                              }
                            >
                              <option value="">Select College</option>
                              {(options?.upbColleges || []).map((c) => (
                                <option key={c.id} value={String(c.id)}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="form-field">
                            <label>
                              Previous UPB Degree<span className="required">*</span>
                            </label>
                            <select
                              disabled={!form.shifteePreviousCollegeId}
                              className={errors.shifteePreviousDegreeId ? "input-invalid" : ""}
                              value={form.shifteePreviousDegreeId}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  shifteePreviousDegreeId: e.target.value,
                                  shifteePreviousMajorId: "",
                                  shifteePreviousMinorId: "",
                                })
                              }
                            >
                              <option value="">Select Degree</option>
                              {shiftDegrees.map((d) => (
                                <option key={d.degreeId} value={String(d.degreeId)}>
                                  {d.degreeName}
                                </option>
                              ))}
                            </select>
                          </div>
                          {shiftMajors.length > 0 && (
                            <div className="form-field">
                              <label>Previous Major</label>
                              <select
                                value={form.shifteePreviousMajorId}
                                onChange={(e) =>
                                  setForm({ ...form, shifteePreviousMajorId: e.target.value })
                                }
                              >
                                <option value="">N/A</option>
                                {shiftMajors.map((m) => (
                                  <option key={m.id} value={String(m.id)}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                          {shiftMinors.length > 0 && (
                            <div className="form-field">
                              <label>Previous Minor</label>
                              <select
                                value={form.shifteePreviousMinorId}
                                onChange={(e) =>
                                  setForm({ ...form, shifteePreviousMinorId: e.target.value })
                                }
                              >
                                <option value="">N/A</option>
                                {shiftMinors.map((m) => (
                                  <option key={m.id} value={String(m.id)}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {form.academicPathId === "3" && (
                    <div className="transferee-information">
                      <h2>5. Transferee Information</h2>
                      <div className="section-card">
                        <div className="form-grid">
                          <div className="form-field">
                            <label>
                              Previous University<span className="required">*</span>
                            </label>
                            <AutosuggestInput
                              id="transfereePreviousUniversity"
                              placeholder="Previous University"
                              type="university"
                              value={form.transfereePreviousUniversity}
                              invalid={Boolean(errors.transfereePreviousUniversity)}
                              onChange={(v) => setForm({ ...form, transfereePreviousUniversity: v })}
                            />
                          </div>
                          <div className="form-field">
                            <label>Previous College</label>
                            <input
                              type="text"
                              placeholder="Optional"
                              value={form.transfereePreviousCollege}
                              onChange={(e) =>
                                setForm({ ...form, transfereePreviousCollege: e.target.value })
                              }
                            />
                          </div>
                          <div className="form-field">
                            <label>
                              Previous Degree<span className="required">*</span>
                            </label>
                            <AutosuggestInput
                              id="transfereePreviousDegree"
                              placeholder="Previous Degree"
                              type="degree"
                              value={form.transfereePreviousDegree}
                              invalid={Boolean(errors.transfereePreviousDegree)}
                              onChange={(v) => setForm({ ...form, transfereePreviousDegree: v })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PAGE 3 */}
              {page === 3 && (
                <div className="survey-page show" id="survey-page-3">
                  <h1>C. Employment &amp; Postgraduate Education</h1>
                  <h2>1. Employment Status</h2>
                  <div className="section-card">
                    <label>
                      1.1 Current Employment Status (Select all that apply)
                      <span className="required">*</span>
                    </label>
                    <div className="employment-status-options" style={{ marginTop: "10px" }}>
                      {(options?.employmentStatuses || []).map((st) => {
                        const idStr = String(st.id);
                        const isEmpOpt = idStr === "1" || idStr === "2";
                        const isUnempOpt = idStr === "3" || idStr === "4";
                        const disabled =
                          (isEmpOpt && isUnemployedGroup) || (isUnempOpt && isEmployedGroup);
                        return (
                          <label
                            key={st.id}
                            className="employment-status-option"
                            style={{ opacity: disabled ? 0.5 : 1 }}
                          >
                            <input
                              type="checkbox"
                              id={idStr === "5" ? "status-currently-studying" : undefined}
                              disabled={disabled}
                              checked={form.employmentStatusIds.includes(idStr)}
                              onChange={() => toggleEmploymentStatus(idStr)}
                            />
                            <span>{st.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.employmentStatus && (
                      <div className="field-inline-error">{errors.employmentStatus}</div>
                    )}
                  </div>

                  {isEmployedGroup && (
                    <>
                      <h2>2. Employment Information</h2>
                      <div className="section-card">
                        <div className="form-grid">
                          <div className="form-field">
                            <label htmlFor="company">
                              2.1 Company / Organization<span className="required">*</span>
                            </label>
                            <input
                              type="text"
                              id="company"
                              maxLength={128}
                              className={errors.company ? "input-invalid" : ""}
                              value={form.company}
                              onChange={(e) => setForm({ ...form, company: e.target.value })}
                            />
                            {errors.company && (
                              <div className="field-inline-error">{errors.company}</div>
                            )}
                          </div>
                          <div className="form-field">
                            <label htmlFor="position">
                              2.2 Position / Job Title<span className="required">*</span>
                            </label>
                            <input
                              type="text"
                              id="position"
                              maxLength={128}
                              className={errors.position ? "input-invalid" : ""}
                              value={form.position}
                              onChange={(e) => setForm({ ...form, position: e.target.value })}
                            />
                            {errors.position && (
                              <div className="field-inline-error">{errors.position}</div>
                            )}
                          </div>
                          <div className="form-field">
                            <label htmlFor="employmentYearStarted">
                              2.3 Year Started<span className="required">*</span>
                            </label>
                            <input
                              type="text"
                              id="employmentYearStarted"
                              inputMode="numeric"
                              maxLength={4}
                              placeholder="YYYY"
                              className={errors.employmentYearStarted ? "input-invalid" : ""}
                              value={form.employmentYearStarted}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  employmentYearStarted: sanitizeDigits(e.target.value, 4),
                                })
                              }
                            />
                            {errors.employmentYearStarted && (
                              <div className="field-inline-error">
                                {errors.employmentYearStarted}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <h2>3. Employment Address</h2>
                      <div className="section-card">
                        <div style={{ marginBottom: "14px" }}>
                          <label htmlFor="employment-same-as-present" className="same-address-check">
                            <input
                              type="checkbox"
                              id="employment-same-as-present"
                              checked={empSameAsPresent}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setEmpSameAsPresent(checked);
                                if (checked) {
                                  setForm((prev) => ({
                                    ...prev,
                                    employmentAddress: { ...prev.presentAddress },
                                  }));
                                }
                              }}
                            />
                            <span>Same as present address</span>
                          </label>
                        </div>
                        <SurveyAddressBlock
                          prefix="employment"
                          sectionNumber="3"
                          value={form.employmentAddress}
                          errors={errors}
                          onChange={(next) => {
                            setEmpSameAsPresent(false);
                            setForm((prev) => ({ ...prev, employmentAddress: next }));
                          }}
                        />
                      </div>

                      <h2>4. Employment Contact (Optional)</h2>
                      <div className="section-card">
                        <div className="form-grid">
                          <div className="form-field">
                            <label>4.1 Company Mobile Number</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="Optional"
                              value={form.employmentMobileNumber}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  employmentMobileNumber: sanitizeDigits(e.target.value, 16),
                                })
                              }
                            />
                          </div>
                          <div className="form-field">
                            <label>4.2 Company Email Address</label>
                            <input
                              type="email"
                              placeholder="Optional"
                              value={form.employmentEmailAddress}
                              onChange={(e) =>
                                setForm({ ...form, employmentEmailAddress: e.target.value })
                              }
                            />
                          </div>
                          <div className="form-field">
                            <label htmlFor="employment-business-website">4.3 Business Website</label>
                            <input
                              type="text"
                              id="employment-business-website"
                              name="employmentBusinessWebsite"
                              className="page-three-input"
                              placeholder="Enter Company Website URL"
                              title="Enter a valid website URL (optionally include http:// or https://)"
                              maxLength={64}
                              value={form.employmentBusinessWebsite}
                              onChange={(e) =>
                                setForm({ ...form, employmentBusinessWebsite: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* PAGE 4 */}
              {page === 4 && (
                <div className="survey-page show" id="survey-page-4">
                  <h1>D. Alumni Association Information</h1>
                  <h2>1. Association Membership</h2>
                  <div className="section-card">
                    <div className="form-field">
                      <label>
                        1.1 Are you a member of any UP Alumni Association Chapter?
                        <span className="required">*</span>
                      </label>
                      <div className="radio-group">
                        {(["Yes", "No"] as const).map((val) => (
                          <label key={val} className="radio-label">
                            <input
                              type="radio"
                              name="isAlumniAssocMember"
                              value={val}
                              checked={form.isAlumniAssocMember === val}
                              onChange={() => setForm({ ...form, isAlumniAssocMember: val })}
                            />
                            <span className="custom-radio" />
                            <span className="radio-label-text">{val}</span>
                          </label>
                        ))}
                      </div>
                      {errors.isAlumniAssocMember && (
                        <div className="field-inline-error">{errors.isAlumniAssocMember}</div>
                      )}
                    </div>
                  </div>

                  {form.isAlumniAssocMember === "Yes" && (
                    <>
                      <h2>2. Alumni Chapter Details</h2>
                      <div className="section-card" id="chapterDetailsCard">
                        <div className="form-grid">
                          <div className="form-field">
                            <label htmlFor="chapterName">
                              2.1 Name of Chapter<span className="required">*</span>
                            </label>
                            <select
                              id="chapterName"
                              className={errors.chapterId ? "input-invalid" : ""}
                              value={form.chapterId}
                              onChange={(e) => setForm({ ...form, chapterId: e.target.value })}
                            >
                              <option value="">Select Chapter</option>
                              {(options?.chapters || []).map((ch) => (
                                <option key={ch.id} value={String(ch.id)}>
                                  {ch.name}
                                </option>
                              ))}
                            </select>
                            {errors.chapterId && (
                              <div className="field-inline-error">{errors.chapterId}</div>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="almuniAssocHighestPosition">
                              2.2 Highest Position Held<span className="required">*</span>
                            </label>
                            <input
                              type="text"
                              id="almuniAssocHighestPosition"
                              placeholder="Enter Position"
                              maxLength={64}
                              className={errors.alumniAssocHighestPosition ? "input-invalid" : ""}
                              value={form.alumniAssocHighestPosition}
                              onChange={(e) =>
                                setForm({ ...form, alumniAssocHighestPosition: e.target.value })
                              }
                            />
                            {errors.alumniAssocHighestPosition && (
                              <div className="field-inline-error">
                                {errors.alumniAssocHighestPosition}
                              </div>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="alumniAssocYearStarted">
                              2.3 Year Started<span className="required">*</span>
                            </label>
                            <input
                              type="text"
                              id="alumniAssocYearStarted"
                              placeholder="Enter Year"
                              inputMode="numeric"
                              maxLength={4}
                              className={errors.alumniAssocYearStarted ? "input-invalid" : ""}
                              value={form.alumniAssocYearStarted}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  alumniAssocYearStarted: sanitizeDigits(e.target.value, 4),
                                })
                              }
                            />
                            {errors.alumniAssocYearStarted && (
                              <div className="field-inline-error">
                                {errors.alumniAssocYearStarted}
                              </div>
                            )}
                          </div>

                          <div className="form-field">
                            <label htmlFor="alumniAssocYearEnded">2.4 Year Ended</label>
                            <input
                              type="text"
                              id="alumniAssocYearEnded"
                              placeholder="Enter Year"
                              inputMode="numeric"
                              maxLength={4}
                              className={errors.alumniAssocYearEnded ? "input-invalid" : ""}
                              value={form.alumniAssocYearEnded}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  alumniAssocYearEnded: sanitizeDigits(e.target.value, 4),
                                })
                              }
                            />
                            {errors.alumniAssocYearEnded && (
                              <div className="field-inline-error">
                                {errors.alumniAssocYearEnded}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Survey Footer & Progress Bar */}
              <div className="survey-footer" style={{ marginTop: "40px" }}>
                <div className="progress-section" style={{ marginBottom: "20px" }}>
                  <p style={{ fontSize: "14px", marginBottom: "5px" }}>
                    Page <span id="page-number-indicator">{page}</span> of 4
                  </p>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${page * 25}%`, height: "100%", background: "#B43C25" }}
                    />
                  </div>
                </div>

                <div className="survey-footer-actions">
                  <button
                    type="button"
                    className="btn-apply-actions"
                    id="reset-btn"
                    onClick={() => setResetOpen(true)}
                  >
                    <i className="fas fa-rotate-right" style={{ marginRight: "5px" }} />
                    Reset
                  </button>

                  <div className="nav-buttons">
                    {page > 1 && (
                      <button
                        id="previous-btn"
                        type="button"
                        className="button"
                        style={{ display: "inline-block" }}
                        onClick={handlePrev}
                      >
                        Previous
                      </button>
                    )}
                    {page < 4 ? (
                      <button id="next-btn" type="button" className="button" onClick={handleNext}>
                        Next
                      </button>
                    ) : (
                      <button
                        id="submit-btn"
                        type="button"
                        className="button"
                        style={{ display: "inline-block" }}
                        onClick={() => {
                          if (validatePage(4)) setSubmitOpen(true);
                        }}
                      >
                        Submit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
