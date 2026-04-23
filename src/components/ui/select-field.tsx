"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type SelectOption = {
  value: string;
  label: string;
};

export function SelectField({
  name,
  options,
  defaultValue = "",
  value,
  onValueChange,
  form,
  placeholder,
  className,
  menuClassName,
  menuWidth,
  required = false,
  invalid = false
}: {
  name: string;
  options: SelectOption[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  form?: string;
  placeholder?: string;
  className?: string;
  menuClassName?: string;
  menuWidth?: number;
  required?: boolean;
  invalid?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const [mounted, setMounted] = React.useState(false);
  const [menuStyle, setMenuStyle] = React.useState<React.CSSProperties | null>(null);
  const [showValidation, setShowValidation] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const selectRef = React.useRef<HTMLSelectElement>(null);
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;
  const isInvalid = invalid || (showValidation && required && !currentValue);
  const placeholderOption = options.find((option) => option.value === "");
  const selectedOption = options.find(
    (option) => option.value === currentValue && (option.value !== "" || !placeholder)
  );
  const menuOptions = placeholder ? options.filter((option) => option.value !== "") : options;

  React.useEffect(() => {
    if (!isControlled) {
      setInternalValue(defaultValue);
    }
  }, [defaultValue, isControlled]);

  React.useEffect(() => {
    if (required && currentValue) {
      setShowValidation(false);
    }
  }, [currentValue, required]);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;

      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    function updateMenuPosition() {
      const rect = triggerRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const desiredWidth = Math.max(rect.width, menuWidth ?? rect.width);
      const width = Math.min(desiredWidth, window.innerWidth - 16);
      const desiredHeight = Math.min(menuOptions.length * 56 + 16, 320);
      const availableBelow = window.innerHeight - rect.bottom - 16;
      const availableAbove = rect.top - 16;
      const openUpward = availableBelow < 220 && availableAbove > availableBelow;
      const maxHeight = Math.max(
        160,
        Math.min(desiredHeight, openUpward ? availableAbove - 10 : availableBelow - 10)
      );
      const height = Math.min(desiredHeight, maxHeight);
      const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);

      setMenuStyle({
        position: "fixed",
        top: openUpward ? Math.max(8, rect.top - height - 10) : rect.bottom + 10,
        left,
        width,
        maxHeight
      });
    }

    updateMenuPosition();

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [menuOptions.length, menuWidth, open]);
  const menu = open && mounted && menuStyle
    ? createPortal(
        <div
          ref={menuRef}
          style={menuStyle}
          className={cn(
            "z-[140] overflow-hidden rounded-[24px] border border-foreground/8 bg-white p-2 shadow-[0_24px_64px_rgba(15,56,53,0.14)]",
            menuClassName
          )}
        >
          <div role="listbox" className="space-y-1 overflow-y-auto" style={{ maxHeight: menuStyle.maxHeight }}>
            {menuOptions.map((option) => {
              const selected = option.value === currentValue;

              return (
                <button
                  key={`${name}-${option.value || "empty"}`}
                  type="button"
                  onClick={() => {
                    if (!isControlled) {
                      setInternalValue(option.value);
                    }
                    onValueChange?.(option.value);
                    if (required && option.value) {
                      setShowValidation(false);
                    }
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[16px] px-3.5 py-3 text-left text-base text-foreground transition hover:bg-primary/6",
                    selected && "bg-primary/10 text-primary"
                  )}
                >
                  <span>{option.label}</span>
                  <Check className={cn("h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div ref={rootRef} className="relative">
      <select
        ref={selectRef}
        name={name}
        value={currentValue}
        onChange={() => {}}
        form={form}
        required={required}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        onInvalid={() => setShowValidation(true)}
      >
        {placeholder || options.every((option) => option.value !== "") ? (
          <option value="">{placeholder ?? "Выберите"}</option>
        ) : null}
        {options.map((option) => (
          <option key={`${name}-native-${option.value || "empty"}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-14 w-full items-center justify-between rounded-[22px] border border-foreground/8 bg-white px-5 text-left text-base text-foreground shadow-[0_8px_20px_rgba(15,56,53,0.04)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
          open && "border-primary/18 ring-2 ring-primary/12",
          isInvalid && "border-rust/60 bg-[rgba(169,66,34,0.06)] ring-2 ring-[rgba(169,66,34,0.16)]"
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-invalid={isInvalid ? "true" : "false"}
      >
        <span className={cn(!selectedOption && "text-foreground/40", isInvalid && !selectedOption && "text-rust/80")}>
          {selectedOption?.label ?? (currentValue === "" ? placeholder ?? placeholderOption?.label : "Выберите")}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-foreground/42 transition-transform",
            isInvalid && "text-rust/80",
            open && "rotate-180"
          )}
        />
      </button>

      {menu}
    </div>
  );
}
