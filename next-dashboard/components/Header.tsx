'use client';

import { ChangeEvent } from 'react';

export interface AssistantOption {
  id: string;
  name: string;
}

interface HeaderProps {
  title: string;
  assistantOptions: AssistantOption[];
  selectedAssistantId?: string;
  onAssistantChange?: (assistantId: string) => void;
  onLogout?: () => void;
}

export default function Header({
  title,
  assistantOptions,
  selectedAssistantId,
  onAssistantChange,
  onLogout,
}: HeaderProps) {
  const handleSelect = (event: ChangeEvent<HTMLSelectElement>) => {
    onAssistantChange?.(event.target.value);
  };

  return (
    <header className="flex items-center justify-between border-b border-border-default bg-background-primary/80 px-8 py-6 backdrop-blur">
      <h2 className="text-2xl font-semibold text-text-primary">{title}</h2>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-3 text-sm font-medium text-text-secondary">
          <span>Select Assistant</span>
          <select
            value={selectedAssistantId ?? ''}
            onChange={handleSelect}
            className="rounded-button border border-border-default bg-background-secondary px-4 py-2 text-sm text-text-primary outline-none transition focus:border-accent-primary focus:shadow-glow"
          >
            <option value="">Choose…</option>
            {assistantOptions.map((assistant) => (
              <option key={assistant.id} value={assistant.id}>
                {assistant.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-button bg-gradient-to-r from-accent-primary via-accent-secondary to-accent-tertiary px-4 py-2 text-sm font-semibold text-text-primary transition hover:shadow-glow"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
