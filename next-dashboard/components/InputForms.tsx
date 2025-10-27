'use client';

import { ChangeEvent, useRef } from 'react';

interface InputFormsProps {
  customerName: string;
  phoneNumber: string;
  csvFileName?: string;
  onCustomerNameChange?: (value: string) => void;
  onPhoneNumberChange?: (value: string) => void;
  onUploadCsv?: (file: File) => void;
}

export default function InputForms({
  customerName,
  phoneNumber,
  csvFileName,
  onCustomerNameChange,
  onPhoneNumberChange,
  onUploadCsv,
}: InputFormsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUploadCsv?.(file);
    }
  };

  return (
    <section className="rounded-container bg-background-secondary/80 p-6 shadow-inner">
      <div className="grid gap-6 md:grid-cols-[1fr_1fr_auto]">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text-secondary">Customer Name</span>
          <input
            value={customerName}
            onChange={(event) => onCustomerNameChange?.(event.target.value)}
            placeholder="Jane Doe"
            className="rounded-button border border-border-default bg-background-primary px-4 py-3 text-text-primary outline-none transition focus:border-accent-primary focus:shadow-glow"
            type="text"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text-secondary">Enter Phone Number</span>
          <input
            value={phoneNumber}
            onChange={(event) => onPhoneNumberChange?.(event.target.value)}
            placeholder="+1 (555) 123-4567"
            className="rounded-button border border-border-default bg-background-primary px-4 py-3 text-text-primary outline-none transition focus:border-accent-primary focus:shadow-glow"
            type="tel"
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text-secondary">Upload Contacts CSV</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-button border border-border-default bg-background-primary px-4 py-3 text-sm font-medium text-text-primary transition hover:border-accent-primary"
          >
            {csvFileName ?? 'Upload CSV'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>
    </section>
  );
}
