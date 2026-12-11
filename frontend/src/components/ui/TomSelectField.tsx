"use client";

import React, { useEffect, useRef } from "react";
import type TomSelect from "tom-select";

export interface TomSelectOption {
  value: string;
  label: string;
}

interface TomSelectFieldProps {
  id?: string;
  name?: string;
  className?: string;
  placeholder?: string;
  options: TomSelectOption[];
  value: string | string[];
  multiple?: boolean;
  create?: boolean;
  disabled?: boolean;
  allowEmptyOption?: boolean;
  maxOptions?: number | null;
  onChange: (value: string | string[]) => void;
}

export function TomSelectField({
  id,
  name,
  className,
  placeholder,
  options,
  value,
  multiple = false,
  create = false,
  disabled = false,
  allowEmptyOption = true,
  maxOptions = null,
  onChange,
}: TomSelectFieldProps) {
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const instanceRef = useRef<TomSelect | null>(null);
  const onChangeRef = useRef(onChange);
  const syncingRef = useRef(false);

  onChangeRef.current = onChange;

  useEffect(() => {
    let mounted = true;
    const el = selectRef.current;
    if (!el) return;

    import("tom-select").then(({ default: TomSelectCtor }) => {
      if (!mounted || !selectRef.current) return;
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }

      const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;

      const ts = new TomSelectCtor(selectRef.current, {
        plugins: multiple ? ["remove_button"] : [],
        create,
        allowEmptyOption,
        placeholder: placeholder || "",
        maxOptions: maxOptions === null ? undefined : maxOptions,
        closeAfterSelect: multiple ? !isMobile : true,
        hideSelected: multiple ? !isMobile : false,
        options: options.map((o) => ({ value: o.value, text: o.label })),
        onChange: (val: string | string[]) => {
          if (syncingRef.current) return;
          if (multiple) {
            const arr = Array.isArray(val) ? val : val ? [val] : [];
            onChangeRef.current(arr);
          } else {
            onChangeRef.current(Array.isArray(val) ? val[0] || "" : val || "");
          }
        },
      });

      instanceRef.current = ts;

      syncingRef.current = true;
      if (multiple) {
        ts.setValue(Array.isArray(value) ? value : value ? [value] : [], true);
      } else {
        const strVal = Array.isArray(value) ? value[0] || "" : value || "";
        if (strVal && create && !ts.options[strVal]) {
          ts.addOption({ value: strVal, text: strVal });
        }
        ts.setValue(strVal, true);
      }
      if (disabled) {
        ts.disable();
      } else {
        ts.enable();
      }
      syncingRef.current = false;
    });

    return () => {
      mounted = false;
      if (instanceRef.current) {
        instanceRef.current.destroy();
        instanceRef.current = null;
      }
    };
    // Only re-instantiate if structural mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiple, create, placeholder]);

  // Sync options without destroying instance
  useEffect(() => {
    const ts = instanceRef.current;
    if (!ts) return;
    syncingRef.current = true;
    ts.clearOptions();
    options.forEach((o) => ts.addOption({ value: o.value, text: o.label }));
    if (multiple) {
      const vals = Array.isArray(value) ? value : value ? [value] : [];
      if (create) {
        vals.forEach((v) => {
          if (v && !ts.options[v]) ts.addOption({ value: v, text: v });
        });
      }
      ts.setValue(vals, true);
    } else {
      const strVal = Array.isArray(value) ? value[0] || "" : value || "";
      if (strVal && create && !ts.options[strVal]) {
        ts.addOption({ value: strVal, text: strVal });
      }
      ts.setValue(strVal, true);
    }
    ts.refreshOptions(false);
    syncingRef.current = false;
  }, [options, value, multiple, create]);

  // Sync disabled state
  useEffect(() => {
    const ts = instanceRef.current;
    if (!ts) return;
    if (disabled) ts.disable();
    else ts.enable();
  }, [disabled]);

  return (
    <select
      ref={selectRef}
      id={id}
      name={name}
      className={className}
      multiple={multiple}
      disabled={disabled}
      defaultValue={multiple ? (Array.isArray(value) ? value : []) : Array.isArray(value) ? "" : value}
    >
      {!multiple && placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
