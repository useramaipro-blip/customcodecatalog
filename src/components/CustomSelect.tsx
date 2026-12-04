"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  prefix?: string;
  icon?: React.ReactNode;
  placeholder?: string;
  className?: string;
  align?: "left" | "right";
  fullWidth?: boolean;
  size?: "sm" | "md";
}

export default function CustomSelect({
  value,
  onChange,
  options,
  prefix,
  icon,
  placeholder = "Select...",
  className = "",
  align = "left",
  fullWidth = false,
  size = "sm",
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? "w-full" : "inline-block"} ${className}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`${
          fullWidth ? "w-full justify-between" : ""
        } inline-flex items-center gap-2 bg-white border transition-all cursor-pointer select-none ${
          isOpen
            ? "border-slate-900 ring-2 ring-slate-900/10"
            : "border-slate-200/90 hover:border-slate-300"
        } ${
          size === "md"
            ? "rounded-lg px-3 py-2.5 text-xs shadow-2xs"
            : "rounded-lg px-3 py-1.5 text-xs shadow-2xs"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {icon && <span className="text-slate-400 shrink-0">{icon}</span>}
          {prefix && (
            <span className="text-slate-500 font-normal shrink-0">{prefix}</span>
          )}
          <span className="font-medium text-slate-800 truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180 text-slate-700" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute z-50 mt-1.5 ${
            fullWidth ? "w-full" : "min-w-48 max-w-72"
          } ${
            align === "right" ? "right-0" : "left-0"
          } bg-white rounded-xl border border-slate-200/90 shadow-xl py-1.5 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-100`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-slate-400 text-center">
              No options
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => {
                    if (opt.disabled) return;
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors ${
                    opt.disabled
                      ? "opacity-45 cursor-not-allowed text-slate-400"
                      : isSelected
                      ? "bg-slate-900/5 text-slate-900 font-semibold cursor-pointer"
                      : "text-slate-700 hover:bg-slate-50 cursor-pointer"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate">{opt.label}</div>
                    {opt.sublabel && (
                      <div className="text-[10px] text-slate-400 font-normal truncate">
                        {opt.sublabel}
                      </div>
                    )}
                  </div>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
