"use client";

import { useRef } from "react";
import "./otp.css";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  id?: string;
}

export function OtpInput({
  value,
  onChange,
  disabled,
  hasError,
  id = "code",
}: OtpInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? "");

  function focusInput() {
    if (!disabled) inputRef.current?.focus();
  }

  return (
    <div
      className={`otp-cells${hasError ? " otp-cells-error" : ""}`}
      onClick={focusInput}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          focusInput();
        }
      }}
      role="group"
      aria-label="6-digit verification code"
    >
      {digits.map((digit, index) => (
        <span
          key={index}
          className={`otp-cell${
            digit ? " filled" : ""
          }${index === value.length && value.length < 6 ? " active" : ""}`}
          aria-hidden="true"
        >
          {digit}
        </span>
      ))}
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
        className="otp-input"
        aria-label="Enter 6-digit code"
      />
    </div>
  );
}
