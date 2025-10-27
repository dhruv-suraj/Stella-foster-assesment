'use client';

import { useCallback, useMemo, useState } from 'react';
import Sidebar, { SidebarItem } from '../components/Sidebar';
import Header, { AssistantOption } from '../components/Header';
import InputForms from '../components/InputForms';
import CallToActionPanel from '../components/CallToActionPanel';

const sidebarItems: SidebarItem[] = [
  { label: 'Overview', href: '/dashboard' },
  { label: 'Metrics', href: '/dashboard/metrics' },
  { label: 'Structured Outputs', href: '/dashboard/structured-outputs' },
  { label: 'Test Suites', href: '/dashboard/test-suites' },
  { label: 'Call Logs', href: '/dashboard/call-logs' },
];

const assistantOptions: AssistantOption[] = [
  { id: 'voice-assistant-1', name: 'Retail Concierge' },
  { id: 'voice-assistant-2', name: 'Support Specialist' },
  { id: 'voice-assistant-3', name: 'Travel Companion' },
];

export default function Page() {
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | undefined>();
  const [selectedAssistantId, setSelectedAssistantId] = useState<string | undefined>();

  const canStartCall = useMemo(() => phoneNumber.trim().length > 0 && !!selectedAssistantId, [phoneNumber, selectedAssistantId]);

  const handleAssistantChange = useCallback((assistantId: string) => {
    setSelectedAssistantId(assistantId || undefined);
  }, []);

  const handleCsvUpload = useCallback((file: File) => {
    setCsvFileName(file.name);
  }, []);

  const handleStartCall = useCallback(() => {
    if (!canStartCall) return;
    // Placeholder interaction hook-up point for VAPI call initiation
    console.info('Initiating call', {
      assistantId: selectedAssistantId,
      customerName,
      phoneNumber,
      csvFileName,
    });
  }, [canStartCall, csvFileName, customerName, phoneNumber, selectedAssistantId]);

  return (
    <div className="flex min-h-screen bg-background-primary text-text-primary">
      <Sidebar items={sidebarItems} activeHref="/dashboard" />
      <div className="flex flex-1 flex-col">
        <Header
          title="Overview"
          assistantOptions={assistantOptions}
          selectedAssistantId={selectedAssistantId}
          onAssistantChange={handleAssistantChange}
        />
        <main className="flex-1 overflow-y-auto bg-background-primary">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
            <InputForms
              customerName={customerName}
              phoneNumber={phoneNumber}
              csvFileName={csvFileName}
              onCustomerNameChange={setCustomerName}
              onPhoneNumberChange={setPhoneNumber}
              onUploadCsv={handleCsvUpload}
            />
            <CallToActionPanel
              onCall={handleStartCall}
              isCallDisabled={!canStartCall}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
