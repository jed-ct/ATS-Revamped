"use client";

import React, { useEffect, useState } from "react";
import { COUNTRIES } from "@/lib/constants/countries";
import {
  fetchBarangays,
  fetchCitiesForProvince,
  fetchCitiesForRegion,
  fetchProvinces,
  fetchRegions,
  NCR_REGION_CODE,
  type PsgcEntry,
} from "@/lib/psgc";
import type { SurveyAddressInput } from "@/types/survey";

interface SurveyAddressBlockProps {
  prefix: "present" | "permanent" | "employment";
  sectionNumber: string;
  value: SurveyAddressInput;
  errors: Record<string, string>;
  onChange: (next: SurveyAddressInput) => void;
  disabled?: boolean;
}

export function SurveyAddressBlock({
  prefix,
  sectionNumber,
  value,
  errors,
  onChange,
  disabled = false,
}: SurveyAddressBlockProps) {
  const isPH = value.country === "Philippines";
  const [regions, setRegions] = useState<PsgcEntry[]>([]);
  const [provinces, setProvinces] = useState<PsgcEntry[]>([]);
  const [cities, setCities] = useState<PsgcEntry[]>([]);
  const [barangays, setBarangays] = useState<PsgcEntry[]>([]);

  const selectedRegion = regions.find((r) => r.name === value.region);
  const isNCR = selectedRegion?.code === NCR_REGION_CODE;
  const selectedProvince = provinces.find((p) => p.name === value.province);
  const selectedCity = cities.find((c) => c.name === value.city);

  useEffect(() => {
    if (!isPH) return;
    fetchRegions().then(setRegions);
  }, [isPH]);

  useEffect(() => {
    if (!isPH || !selectedRegion) {
      setProvinces([]);
      return;
    }
    if (isNCR) {
      setProvinces([]);
      fetchCitiesForRegion(NCR_REGION_CODE).then(setCities);
    } else {
      fetchProvinces(selectedRegion.code).then(setProvinces);
    }
  }, [isPH, selectedRegion, isNCR]);

  useEffect(() => {
    if (!isPH || isNCR || !selectedProvince) {
      if (!isNCR) setCities([]);
      return;
    }
    fetchCitiesForProvince(selectedProvince.code).then(setCities);
  }, [isPH, isNCR, selectedProvince]);

  useEffect(() => {
    if (!isPH || !selectedCity) {
      setBarangays([]);
      return;
    }
    fetchBarangays(selectedCity.code).then(setBarangays);
  }, [isPH, selectedCity]);

  const fieldKey = (suffix: string) => `${prefix}${suffix}`;

  return (
    <div className="form-grid">
      {/* Country */}
      <div className="form-field">
        <label htmlFor={fieldKey("Country")}>
          {sectionNumber}.1 Country<span className="required">*</span>
        </label>
        <select
          id={fieldKey("Country")}
          name={fieldKey("Country")}
          disabled={disabled}
          className={errors[fieldKey("Country")] ? "input-invalid" : ""}
          value={value.country}
          onChange={(e) =>
            onChange({
              country: e.target.value,
              region: "",
              province: "",
              city: "",
              barangay: "",
              streetAddress: "",
            })
          }
        >
          <option value="">Select Country</option>
          <option value="Philippines">Philippines</option>
          {COUNTRIES.filter((c) => c !== "Philippines").map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {errors[fieldKey("Country")] && (
          <div className="field-inline-error">{errors[fieldKey("Country")]}</div>
        )}
      </div>

      {/* Region / State */}
      <div className="form-field">
        <label htmlFor={fieldKey("Region")}>
          {sectionNumber}.2 {isPH ? "Region" : "State / Province / Region"}
          <span className="required">*</span>
        </label>
        {isPH ? (
          <select
            id={fieldKey("Region")}
            name={fieldKey("Region")}
            disabled={disabled || !value.country}
            className={errors[fieldKey("Region")] ? "input-invalid" : ""}
            value={value.region}
            onChange={(e) =>
              onChange({ ...value, region: e.target.value, province: "", city: "", barangay: "" })
            }
          >
            <option value="">Select Region</option>
            {regions.map((r) => (
              <option key={r.code} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            id={fieldKey("Region")}
            name={fieldKey("Region")}
            disabled={disabled || !value.country}
            className={errors[fieldKey("Region")] ? "input-invalid" : ""}
            placeholder="State / Province / Region"
            maxLength={64}
            value={value.region}
            onChange={(e) => onChange({ ...value, region: e.target.value })}
          />
        )}
        {errors[fieldKey("Region")] && (
          <div className="field-inline-error">{errors[fieldKey("Region")]}</div>
        )}
      </div>

      {/* Province / City (hidden for PH NCR) */}
      {!(isPH && isNCR) && (
        <div className="form-field">
          <label htmlFor={fieldKey("Province")}>
            {sectionNumber}.3 {isPH ? "Province" : "City / Locality"}
            <span className="required">*</span>
          </label>
          {isPH ? (
            <select
              id={fieldKey("Province")}
              name={fieldKey("Province")}
              disabled={disabled || !value.region}
              className={errors[fieldKey("Province")] ? "input-invalid" : ""}
              value={value.province}
              onChange={(e) =>
                onChange({ ...value, province: e.target.value, city: "", barangay: "" })
              }
            >
              <option value="">Select Province</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              id={fieldKey("Province")}
              name={fieldKey("Province")}
              disabled={disabled || !value.country}
              className={errors[fieldKey("Province")] ? "input-invalid" : ""}
              placeholder="City / Locality"
              maxLength={64}
              value={value.province}
              onChange={(e) => onChange({ ...value, province: e.target.value })}
            />
          )}
          {errors[fieldKey("Province")] && (
            <div className="field-inline-error">{errors[fieldKey("Province")]}</div>
          )}
        </div>
      )}

      {/* City / Postal Code */}
      <div className="form-field">
        <label htmlFor={fieldKey("City")}>
          {sectionNumber}.4 {isPH ? "City / Municipality" : "Postal / Zip Code"}
          <span className="required">*</span>
        </label>
        {isPH ? (
          <select
            id={fieldKey("City")}
            name={fieldKey("City")}
            disabled={disabled || (!isNCR && !value.province) || (isNCR && !value.region)}
            className={errors[fieldKey("City")] ? "input-invalid" : ""}
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value, barangay: "" })}
          >
            <option value="">Select City / Municipality</option>
            {cities.map((c) => (
              <option key={c.code} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            id={fieldKey("City")}
            name={fieldKey("City")}
            disabled={disabled || !value.country}
            className={errors[fieldKey("City")] ? "input-invalid" : ""}
            placeholder="Postal / Zip Code"
            maxLength={12}
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
          />
        )}
        {errors[fieldKey("City")] && (
          <div className="field-inline-error">{errors[fieldKey("City")]}</div>
        )}
      </div>

      {/* Barangay / Apt Suite */}
      <div className="form-field">
        <label htmlFor={fieldKey("Barangay")}>
          {sectionNumber}.5 {isPH ? "Barangay" : "Apartment / Suite etc."}
        </label>
        {isPH ? (
          <select
            id={fieldKey("Barangay")}
            name={fieldKey("Barangay")}
            disabled={disabled || !value.city}
            value={value.barangay}
            onChange={(e) => onChange({ ...value, barangay: e.target.value })}
          >
            <option value="">Select Barangay</option>
            {barangays.map((b) => (
              <option key={b.code} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            id={fieldKey("Barangay")}
            name={fieldKey("Barangay")}
            disabled={disabled || !value.country}
            placeholder="Optional"
            maxLength={64}
            value={value.barangay}
            onChange={(e) => onChange({ ...value, barangay: e.target.value })}
          />
        )}
      </div>

      {/* Street Address */}
      <div className="form-field">
        <label htmlFor={fieldKey("StreetAddress")}>
          {sectionNumber}.6 Street Address<span className="required">*</span>
        </label>
        <input
          type="text"
          id={fieldKey("StreetAddress")}
          name={fieldKey("StreetAddress")}
          disabled={disabled || !value.country}
          className={errors[fieldKey("StreetAddress")] ? "input-invalid" : ""}
          placeholder="House No., Street, Subdivision"
          maxLength={128}
          value={value.streetAddress}
          onChange={(e) => onChange({ ...value, streetAddress: e.target.value })}
        />
        {errors[fieldKey("StreetAddress")] && (
          <div className="field-inline-error">{errors[fieldKey("StreetAddress")]}</div>
        )}
      </div>
    </div>
  );
}
