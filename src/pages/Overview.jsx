import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Copy, Download, PhoneCall } from 'lucide-react';
import Vapi from '@vapi-ai/web';
import { vapiService } from '../services/vapiService';
import { API_URL } from '../config/api';
import AssistantSelector from '../components/AssistantSelector';
import styles from './Overview.module.css';

export default function Overview({
  vapiPublicKey,
  vapiPrivateKey,
  vapiPhoneNumberId,
  selectedAssistant,
  assistantDetails,
  addToCallHistory,
  callHistory = [],
  onAssistantChange,
  user,
  token,
}) {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState('idle');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [callTranscript, setCallTranscript] = useState('');
  const [csvContacts, setCsvContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [availableAssistants, setAvailableAssistants] = useState([]);
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [editingContactId, setEditingContactId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBatchCallStatus, setShowBatchCallStatus] = useState(false);
  const [batchCallStatus, setBatchCallStatus] = useState([]);
  const expectedRingTime = 30;

  const vapiInstance = useRef(null);
  const callTimerRef = useRef(null);
  const transcriptRef = useRef('');
  const vapiCallIdRef = useRef(null);
  const pollIntervalRef = useRef(null);

  useEffect(() => {
    if (!vapiPublicKey) return;

    vapiInstance.current = new Vapi(vapiPublicKey);
    vapiInstance.current.on('call-start', handleCallStart);
    vapiInstance.current.on('call-end', handleCallEnd);
    vapiInstance.current.on('message', handleMessage);
    vapiInstance.current.on('error', handleError);

    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (vapiInstance.current) vapiInstance.current.stop();
    };
  }, [vapiPublicKey]);

  useEffect(() => {
    const fetchAssistants = async () => {
      let assistants = [];

      // Clients only see assistants assigned to their organization
      if (user?.role !== 'owner' && user?.organization_id && token) {
        try {
          const response = await fetch(
            `${API_URL}/api/assistants?org_id=${user.organization_id}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          if (response.ok) {
            const data = await response.json();
            assistants = data.assistants || [];
          }
        } catch (error) {
          console.error('Failed to fetch client assistants:', error);
        }
      }
      // Developers see all VAPI assistants
      else if (vapiPrivateKey) {
        assistants = await vapiService.fetchAssistants(vapiPrivateKey);
      }

      setAvailableAssistants(assistants);
      console.log('Available assistants set to:', assistants);

      // For non-owner users, auto-select the first assigned assistant only if not already selected
      if (user?.role !== 'owner' && assistants.length > 0 && !selectedAssistant) {
        console.log('Auto-selecting first assistant for client');
        onAssistantChange(assistants[0]);
      }

      if (assistants.length === 0 || csvContacts.length === 0) return;
      setCsvContacts((previous) =>
        previous.map((contact) => {
          if (contact.assignedAssistant) return contact;
          const randomIndex = Math.floor(Math.random() * assistants.length);
          return { ...contact, assignedAssistant: assistants[randomIndex] };
        })
      );
    };
    fetchAssistants();
  }, [vapiPrivateKey, user, token, selectedAssistant, onAssistantChange]);

  const handleCallStart = () => {
    setIsCallActive(true);
    setCallStatus('active');
    setCallDuration(0);
    transcriptRef.current = '';

    callTimerRef.current = setInterval(() => {
      setCallDuration((previous) => previous + 1);
    }, 1000);
  };

  const handleCallEnd = async () => {
    setIsCallActive(false);
    setCallStatus('idle');
    if (callTimerRef.current) clearInterval(callTimerRef.current);

    // Always create a call record for local history
    const callRecord = {
      id: Date.now(),
      phoneNumber: phoneNumber || selectedContact?.phoneNumber || 'Unknown',
      name: customerName || selectedContact?.name || 'Unknown',
      duration: callDuration,
      transcript: transcriptRef.current,
      timestamp: new Date().toISOString(),
    };

    addToCallHistory(callRecord);
    setCallTranscript(transcriptRef.current);

    // Save call log to database from VAPI data
    if (selectedAssistant && token && vapiCallIdRef.current && vapiPrivateKey) {
      try {
        console.log('Fetching call details from VAPI for call ID:', vapiCallIdRef.current);

        // Fetch complete call details from VAPI
        const vapiCallDetails = await vapiService.fetchCall(vapiCallIdRef.current, vapiPrivateKey);

        if (vapiCallDetails) {
          console.log('VAPI Call Details:', vapiCallDetails);
          console.log('VAPI Duration field:', vapiCallDetails.duration);
          console.log('VAPI Duration type:', typeof vapiCallDetails.duration);
          console.log('Local call duration (seconds):', callDuration);

          // Calculate duration from VAPI data or fall back to local timer
          let durationSeconds = Math.round(callDuration);

          if (vapiCallDetails.duration) {
            // VAPI duration could be in milliseconds or seconds, try both
            const duration = parseFloat(vapiCallDetails.duration);
            if (duration > 60) {
              // Likely in milliseconds
              durationSeconds = Math.round(duration / 1000);
            } else if (duration > 0) {
              // Likely in seconds
              durationSeconds = Math.round(duration);
            }
          }

          const callLogData = {
            vapi_call_id: vapiCallDetails.id,
            assistant_id: selectedAssistant.id,
            customer_number: vapiCallDetails.customer?.number || callRecord.phoneNumber,
            customer_name: vapiCallDetails.customer?.name || callRecord.name,
            duration_seconds: durationSeconds,
            transcript: vapiCallDetails.transcript || '',
            recording_url: vapiCallDetails.recordingUrl || null,
            status: vapiCallDetails.status || 'ended',
          };

          console.log('Calculated duration_seconds:', durationSeconds);

          console.log('Saving call log to database:', callLogData);

          const response = await fetch(`${API_URL}/api/call-logs`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(callLogData),
          });

          if (!response.ok) {
            const error = await response.json();
            console.error('Failed to save call log:', error);
          } else {
            const data = await response.json();
            console.log('Call log saved successfully:', data);
          }
        } else {
          console.error('Failed to fetch call details from VAPI');
        }
      } catch (error) {
        console.error('Error saving call log:', error);
      } finally {
        // Clear the VAPI call ID
        vapiCallIdRef.current = null;
      }
    } else {
      console.log('Cannot save to database - missing:', {
        selectedAssistant: !!selectedAssistant,
        token: !!token,
        vapiCallId: !!vapiCallIdRef.current,
        vapiPrivateKey: !!vapiPrivateKey,
      });
    }
  };

  const handleMessage = (message) => {
    if (message?.transcription) {
      transcriptRef.current += `${transcriptRef.current ? '\n' : ''}${message.transcription}`;
    }
    if (message?.type === 'transcript') {
      transcriptRef.current += `${transcriptRef.current ? '\n' : ''}${message.text}`;
    }
  };

  const handleError = (error) => {
    console.error('Vapi error:', error);
    setCallStatus('idle');
    setIsCallActive(false);
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return '';
    let cleaned = phone.replace(/[^\d+]/g, '');
    if (!cleaned.startsWith('+')) {
      if (cleaned.length === 10) cleaned = '+1' + cleaned;
      else if (cleaned.length === 11 && cleaned.startsWith('1')) cleaned = '+' + cleaned;
      else if (cleaned.length < 15) cleaned = '+1' + cleaned;
    }
    return cleaned;
  };

  const startCall = async () => {
    if (!selectedAssistant?.id) {
      alert('Please select an assistant first');
      return;
    }

    let phoneToCall = selectedContact?.phoneNumber || phoneNumber;
    if (!phoneToCall) {
      alert('Phone number is required');
      return;
    }

    phoneToCall = formatPhoneNumber(phoneToCall);
    if (!/^\+\d{1,15}$/.test(phoneToCall)) {
      alert('Invalid phone number format. Please use E.164 like +1-202-555-0173.');
      return;
    }

    setCallStatus('connecting');
    try {
      const apiKey = vapiPrivateKey || vapiPublicKey;
      if (!apiKey) throw new Error('API key not configured');
      if (!vapiPhoneNumberId) throw new Error('Phone Number ID not configured');

      // Use vapi_assistant_id for API calls (this is the VAPI ID)
      // For clients, selectedAssistant comes from database and has vapi_assistant_id
      // For owners, selectedAssistant comes from VAPI and might use id directly
      const assistantIdForCall = selectedAssistant.vapi_assistant_id || selectedAssistant.id;

      const callPayload = {
        assistantId: assistantIdForCall,
        phoneNumberId: vapiPhoneNumberId,
        customer: {
          number: phoneToCall,
          name: customerName || 'Guest',
        },
      };

      if (customerName) {
        callPayload.assistantOverrides = {
          variableValues: {
            name: customerName,
          },
        };
      }

      const response = await fetch('https://api.vapi.ai/call', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(callPayload),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.message || responseData.error || `HTTP ${response.status}`);
      }

      // Store the VAPI call ID for later use when call ends
      vapiCallIdRef.current = responseData.id;
      console.log('Call initiated with VAPI ID:', vapiCallIdRef.current);

      handleCallStart();
      alert('Call initiated! Connecting...');

      // Start polling for call status to detect when call ends
      if (vapiPrivateKey) {
        startCallStatusPolling(vapiCallIdRef.current);
      }
    } catch (error) {
      console.error('Failed to start call:', error);
      setCallStatus('idle');
      alert(`Error: ${error.message}`);
    }
  };

  const endCall = async () => {
    setCallStatus('ending');
    try {
      // Clear polling interval if active
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      await vapiInstance.current?.stop();
      // Trigger handleCallEnd manually since stop() might not trigger the event
      handleCallEnd();
    } catch (error) {
      console.error('Failed to end call:', error);
    }
  };

  const toggleMic = () => {
    setIsMicEnabled((prev) => !prev);
    if (vapiInstance.current) {
      vapiInstance.current.setMuted(isMicEnabled);
    }
  };

  const handleCSVUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csv = e.target?.result;
        if (!csv) return;

        const lines = String(csv).split('\n');
        const contacts = [];
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const parts = line.split(',').map((p) => p.trim());
          if (parts.length >= 2) {
            const phoneIndex = parts.findIndex((p) => /\d{7,}/.test(p.replace(/[^\d]/g, '')));
            const nameIndex = phoneIndex === 0 ? 1 : 0;
            if (phoneIndex !== -1) {
              const contact = {
                id: i,
                name: parts[nameIndex] || 'Unknown',
                phoneNumber: parts[phoneIndex],
                assignedAssistant: availableAssistants[0] || null,
              };
              contacts.push(contact);
            }
          }
        }
        if (contacts.length > 0) {
          setCsvContacts(contacts);
        }
      } catch (error) {
        console.error('Error parsing CSV:', error);
      }
    };

    reader.readAsText(file);
    event.target.value = '';
  };

  const clearContacts = () => {
    setCsvContacts([]);
    setSelectedContact(null);
    setSelectedContactIds([]);
    setPhoneNumber('');
    setCustomerName('');
  };

  const updateContactAssistant = (contactId, assistant) => {
    setCsvContacts((previous) =>
      previous.map((contact) =>
        contact.id === contactId ? { ...contact, assignedAssistant: assistant } : contact
      )
    );
  };

  const toggleContactSelection = (contactId) => {
    setSelectedContactIds((prev) =>
      prev.includes(contactId)
        ? prev.filter((id) => id !== contactId)
        : [...prev, contactId]
    );
  };

  const selectAllContacts = () => {
    if (selectedContactIds.length === csvContacts.length) {
      setSelectedContactIds([]);
    } else {
      setSelectedContactIds(csvContacts.map((c) => c.id));
    }
  };

  const openEditModal = (contact) => {
    setEditingContactId(contact.id);
    setEditName(contact.name);
    setEditPhone(contact.phoneNumber);
    setShowEditModal(true);
  };

  const saveEditedContact = () => {
    setCsvContacts((previous) =>
      previous.map((contact) =>
        contact.id === editingContactId
          ? { ...contact, name: editName, phoneNumber: editPhone }
          : contact
      )
    );
    setShowEditModal(false);
    setEditingContactId(null);
  };

  const batchCallSelectedContacts = async () => {
    if (selectedContactIds.length === 0) {
      alert('Please select at least one contact to call');
      return;
    }
    if (!selectedAssistant?.id) {
      alert('Select a primary assistant before launching batch calls');
      return;
    }

    const selectedContactsList = csvContacts.filter((contact) =>
      selectedContactIds.includes(contact.id)
    );

    const initialStatus = selectedContactsList.map((contact) => ({
      id: contact.id,
      name: contact.name,
      status: 'pending',
      message: 'Waiting to call...',
      callId: null,
    }));

    setBatchCallStatus(initialStatus);
    setShowBatchCallStatus(true);

    try {
      const validatedContacts = selectedContactsList.map((contact) => {
        const formattedPhone = formatPhoneNumber(contact.phoneNumber);
        const valid = /^\+\d{1,15}$/.test(formattedPhone);
        return { ...contact, formattedPhone, valid };
      });

      const invalidContacts = validatedContacts.filter((contact) => !contact.valid);
      if (invalidContacts.length > 0) {
        setBatchCallStatus((previous) =>
          previous.map((status) =>
            invalidContacts.find((contact) => contact.id === status.id)
              ? { ...status, status: 'failed', message: 'Invalid phone number format' }
              : status
          )
        );
      }

      const apiKey = vapiPrivateKey || vapiPublicKey;
      const contactsByAssistant = {};
      validatedContacts
        .filter((contact) => contact.valid)
        .forEach((contact) => {
          // Use vapi_assistant_id for VAPI API calls
          const assistantIdForApi = (contact.assignedAssistant?.vapi_assistant_id || contact.assignedAssistant?.id) ||
                                     (selectedAssistant?.vapi_assistant_id || selectedAssistant?.id);
          if (!contactsByAssistant[assistantIdForApi]) {
            contactsByAssistant[assistantIdForApi] = [];
          }
          contactsByAssistant[assistantIdForApi].push(contact);
        });

      const callIds = [];
      for (const [assistantId, contacts] of Object.entries(contactsByAssistant)) {
        setBatchCallStatus((previous) =>
          previous.map((status) =>
            contacts.find((contact) => contact.id === status.id)
              ? { ...status, status: 'queued', message: 'Call queued - preparing to dial...' }
              : status
          )
        );

        const payload = {
          assistantId,
          phoneNumberId: vapiPhoneNumberId,
          customers: contacts.map((contact) => ({
            number: contact.formattedPhone,
            name: contact.name,
          })),
        };

        const response = await fetch('https://api.vapi.ai/call', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const responseData = await response.json();
        if (!response.ok) {
          setBatchCallStatus((previous) =>
            previous.map((status) =>
              contacts.find((contact) => contact.id === status.id)
                ? { ...status, status: 'failed', message: responseData.message || 'Unknown error' }
                : status
            )
          );
          continue;
        }

        const calls = Array.isArray(responseData) ? responseData : [responseData];
        calls.forEach((call, index) => {
          const contact = contacts[index];
          if (!contact) return;
          callIds.push(call.id);
          setBatchCallStatus((previous) =>
            previous.map((status) =>
              status.id === contact.id
                ? {
                    ...status,
                    status: 'ringing',
                    message: `📞 Calling - customer will hear ringing in ${expectedRingTime}s`,
                    callId: call.id,
                  }
                : status
            )
          );
        });
      }

      if (callIds.length > 0) {
        pollCallStatus(callIds);
      }
    } catch (error) {
      console.error('Error in batch calling:', error);
      setBatchCallStatus((previous) =>
        previous.map((status) => ({ ...status, status: 'failed', message: `Error: ${error.message}` }))
      );
    }

    setSelectedContactIds([]);
  };

  const startCallStatusPolling = async (callId) => {
    let pollCount = 0;
    const maxPolls = 600; // 5 minutes with 500ms interval

    const pollInterval = setInterval(async () => {
      pollCount += 1;
      if (pollCount > maxPolls) {
        clearInterval(pollInterval);
        console.log('Call polling timeout reached');
        return;
      }

      try {
        const callStatus = await vapiService.getCallStatus(callId, vapiPrivateKey);
        if (!callStatus) return;

        console.log(`Call status: ${callStatus.status}`);

        if (callStatus.status === 'ended') {
          clearInterval(pollInterval);
          console.log('Call ended, triggering handleCallEnd');
          handleCallEnd();
        }
      } catch (error) {
        console.error(`Error polling call status for ${callId}:`, error);
      }
    }, 500);

    pollIntervalRef.current = pollInterval;
  };

  const pollCallStatus = (callIds) => {
    const completedCalls = new Set();
    let pollCount = 0;
    const maxPolls = 600;

    const interval = setInterval(async () => {
      pollCount += 1;
      if (pollCount > maxPolls || completedCalls.size === callIds.length) {
        clearInterval(interval);
        return;
      }

      for (const callId of callIds) {
        if (completedCalls.has(callId)) continue;
        try {
          const callStatus = await vapiService.getCallStatus(callId, vapiPrivateKey);
          if (!callStatus) continue;

          let displayStatus = callStatus.status;
          let displayMessage = '';
          switch (callStatus.status) {
            case 'scheduled':
              displayMessage = '⏳ Call scheduled - waiting to start';
              break;
            case 'queued':
              displayMessage = '📦 Call queued - preparing to dial';
              break;
            case 'ringing':
              displayMessage = '📞 Ringing - customer hearing dial tone';
              break;
            case 'in-progress':
              displayMessage = '✓ Call connected - conversation in progress';
              break;
            case 'forwarding':
              displayMessage = '↩️ Call being forwarded';
              break;
            case 'ended':
              displayStatus = 'completed';
              displayMessage = `✓ Call ended - ${callStatus.endedReason || 'Completed'}`;
              completedCalls.add(callId);

              // Save batch call log to database
              if (token && callStatus.customer?.number) {
                const assistantIdForDb = selectedAssistant?.id;
                const saveCallLog = async () => {
                  try {
                    const callLogData = {
                      vapi_call_id: callId,
                      assistant_id: assistantIdForDb,
                      customer_number: callStatus.customer.number,
                      customer_name: callStatus.customer.name || 'Unknown',
                      duration_seconds: callStatus.duration || 0,
                      transcript: callStatus.transcript || '',
                      status: 'ended',
                    };

                    await fetch(`${API_URL}/api/call-logs`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify(callLogData),
                    });
                  } catch (error) {
                    console.error('Error saving batch call log:', error);
                  }
                };
                saveCallLog();
              }
              break;
            default:
              displayMessage = `${callStatus.status}`;
          }

          setBatchCallStatus((previous) =>
            previous.map((status) =>
              status.callId === callId
                ? { ...status, status: displayStatus, message: displayMessage }
                : status
            )
          );
        } catch (error) {
          console.error(`Error polling call status for ${callId}:`, error);
        }
      }
    }, 500);
  };

  const copyTranscript = () => {
    if (!callTranscript) return;
    navigator.clipboard.writeText(callTranscript);
  };

  const downloadTranscript = () => {
    if (!callTranscript) return;
    const element = document.createElement('a');
    const file = new Blob([callTranscript], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `transcript_${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const computedTotalCalls = callHistory.length;
  const totalDurationMinutes = Math.round(
    callHistory.reduce((sum, call) => sum + call.duration, 0) / 60
  );
  const lastCall = callHistory[0];
  const lastCallSummary = lastCall
    ? `${lastCall.name || lastCall.phoneNumber || 'Unknown'} · ${new Date(lastCall.timestamp).toLocaleDateString()}`
    : 'No calls yet';

  const callSubtitle = selectedContact
    ? `Calling ${selectedContact.name}`
    : phoneNumber
      ? `Calling ${phoneNumber}`
      : callStatus === 'active'
        ? 'Call in progress...'
        : callStatus === 'connecting'
          ? 'Connecting...'
          : 'Enter a phone number or select a contact to begin';

  const formattedCallDuration = formatDuration(callDuration);
  const hasContacts = csvContacts.length > 0;
  const hasTranscript = Boolean(callTranscript);

  const assistantMeta = assistantDetails || selectedAssistant;
  const assistantMetaLines = assistantMeta
    ? [
        assistantMeta.voiceId ? `Voice · ${assistantMeta.voiceId}` : null,
        assistantMeta.model
          ? `Model · ${typeof assistantMeta.model === 'string' ? assistantMeta.model : assistantMeta.model?.model || 'N/A'}`
          : null,
      ].filter(Boolean)
    : [];
  const handleAssistantChange = onAssistantChange || (() => {});

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <section className={styles.headerCard}>
          <div className={styles.headerLayout}>
            <div className={styles.headerCopy}>
              <span className={styles.tag}>Grahm Bell Control</span>
              <div>
                <h1 className={styles.headline}>Launch a realtime agent call</h1>
                <p className={styles.subheadline}>
                  Orchestrate customer-ready phone conversations with the same premium polish as our landing experience.
                  Configure an assistant, sync contacts, and go live in seconds.
                </p>
              </div>
              <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Total Calls</span>
                  <span className={styles.metricValue}>{computedTotalCalls}</span>
                  <span className={styles.metricSubtext}>Captured in this session</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Minutes</span>
                  <span className={styles.metricValue}>{totalDurationMinutes}</span>
                  <span className={styles.metricSubtext}>Aggregate call time</span>
                </div>
                <div className={styles.metricCard}>
                  <span className={styles.metricLabel}>Last Call</span>
                  <span className={styles.metricValue} style={{ fontSize: '20px' }}>{lastCallSummary}</span>
                  <span className={styles.metricSubtext}>Visit call logs for full transcript</span>
                </div>
              </div>
            </div>
            <div className={styles.assistantPanel}>
              <p className={styles.assistantLabel}>Assistant</p>
              {user?.role === 'owner' ? (
                <>
                  <AssistantSelector
                    vapiPrivateKey={vapiPrivateKey}
                    selectedAssistantId={selectedAssistant?.id}
                    onAssistantChange={handleAssistantChange}
                    assistantDetails={assistantMeta}
                  />
                  {assistantMeta ? (
                    <div className={styles.smallText}>
                      <strong>{assistantMeta.name}</strong>
                      {assistantMetaLines.length > 0 && (
                        <>
                          <br />
                          {assistantMetaLines.join(' · ')}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className={styles.smallText}>Choose an assistant to unlock outbound calling.</div>
                  )}
                </>
              ) : (
                <>
                  {availableAssistants && availableAssistants.length > 0 ? (
                    <div style={{ marginTop: '12px' }}>
                      <select
                        value={selectedAssistant?.id || ''}
                        onChange={(e) => {
                          const assistant = availableAssistants.find((a) => a.id === e.target.value);
                          if (assistant) onAssistantChange(assistant);
                        }}
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          borderRadius: '8px',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: '#f5f5f5',
                          fontSize: '14px',
                          fontFamily: 'inherit',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = '#ff4f00';
                          e.currentTarget.style.background = 'rgba(255, 79, 0, 0.1)';
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                        }}
                      >
                        <option value="">Select an assistant...</option>
                        {availableAssistants.map((assistant) => (
                          <option key={assistant.id} value={assistant.id}>
                            {assistant.name} - {typeof assistant.model === 'string' ? assistant.model : (assistant.model?.model || 'N/A')}
                          </option>
                        ))}
                      </select>
                      {selectedAssistant && (
                        <div className={styles.smallText} style={{ marginTop: '12px' }}>
                          <strong>{selectedAssistant.name}</strong>
                          {assistantMetaLines.length > 0 && (
                            <>
                              <br />
                              {assistantMetaLines.join(' · ')}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={styles.smallText}>Loading assigned assistants...</div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.formGrid}>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel} htmlFor="customer-name">Customer Name</label>
              <input
                id="customer-name"
                className={styles.input}
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Jordan Lee"
              />
            </div>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel} htmlFor="phone-number">Customer Phone</label>
              <input
                id="phone-number"
                className={styles.input}
                type="tel"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div className={styles.uploadRow}>
              <span className={styles.inputLabel}>CSV Contacts</span>
              <div className={styles.buttonRow}>
                <button type="button" className={styles.buttonPrimary} onClick={() => setShowImportModal(true)}>
                  Upload CSV
                </button>
                {hasContacts && (
                  <button type="button" className={styles.buttonGhost} onClick={clearContacts}>
                    Clear List
                  </button>
                )}
              </div>
              <p className={styles.helperText}>Drop in a spreadsheet to preload callers and enable batch mode.</p>
            </div>
          </div>
        </section>

        <section className={`${styles.card} ${styles.callCard}`}>
          <div>
            <h2 className={styles.callTitle}>{isCallActive ? formattedCallDuration : 'Ready to Call'}</h2>
            <p className={styles.callSubtitle}>{callSubtitle}</p>
          </div>
          <div className={styles.avatar}>
            {isCallActive ? <Mic size={44} color="#050505" /> : <PhoneCall size={40} color="#050505" />}
          </div>
          <div className={styles.callActions}>
            {isCallActive && (
              <button type="button" className={styles.buttonGhost} onClick={toggleMic}>
                {isMicEnabled ? 'Mute Mic' : 'Unmute Mic'}
              </button>
            )}
            <button
              type="button"
              className={styles.buttonPrimary}
              onClick={isCallActive ? endCall : startCall}
              disabled={
                callStatus === 'connecting' ||
                callStatus === 'ending' ||
                (!phoneNumber && !selectedContact) ||
                (!selectedAssistant && !isCallActive)
              }
            >
              {isCallActive ? 'End Call' : 'Start Call'}
            </button>
          </div>
        </section>

        {hasContacts ? (
          <section className={`${styles.card} ${styles.contactCard}`}>
            <div className={styles.alignEnd}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 600 }}>Contact Library</h3>
                <p className={styles.helperText}>Tap to auto-fill details or queue multiple contacts.</p>
              </div>
              <div className={styles.buttonRow}>
                <button type="button" className={styles.buttonGhost} onClick={selectAllContacts}>
                  {selectedContactIds.length === csvContacts.length ? 'Clear Selection' : 'Select All'}
                </button>
                {selectedContactIds.length > 0 && (
                  <button
                    type="button"
                    className={styles.buttonPrimary}
                    onClick={batchCallSelectedContacts}
                    disabled={!selectedAssistant}
                  >
                    Launch {selectedContactIds.length} Calls
                  </button>
                )}
              </div>
            </div>

            <div className={styles.contactList}>
              {csvContacts.map((contact) => {
                const isActive = selectedContact?.id === contact.id;
                const isChecked = selectedContactIds.includes(contact.id);
                return (
                  <div
                    key={contact.id}
                    className={`${styles.contactRow} ${isActive ? styles.contactRowActive : ''}`}
                    onClick={() => setSelectedContact(contact)}
                  >
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={isChecked}
                      onChange={() => toggleContactSelection(contact.id)}
                      onClick={(event) => event.stopPropagation()}
                    />
                    <div>
                      <div className={styles.contactName}>{contact.name}</div>
                      <div className={styles.contactPhone}>{contact.phoneNumber}</div>
                    </div>
                    <div className={styles.buttonRow}>
                      <select
                        className={styles.assistantSelect}
                        value={contact.assignedAssistant?.id || ''}
                        onChange={(event) => {
                          event.stopPropagation();
                          const assistantId = event.target.value;
                          const assistant = availableAssistants.find((item) => item.id === assistantId) || null;
                          updateContactAssistant(contact.id, assistant);
                        }}
                      >
                        <option value="">Default ({selectedAssistant?.name || 'Primary'})</option>
                        {availableAssistants.map((assistant) => (
                          <option key={assistant.id} value={assistant.id}>
                            {assistant.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className={styles.buttonGhost}
                        onClick={(event) => {
                          event.stopPropagation();
                          openEditModal(contact);
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <span className={styles.helperText}>
              {selectedContact
                ? `Auto-fill ready: ${selectedContact.name}`
                : 'Select a contact to set them as the active caller.'}
            </span>
          </section>
        ) : (
          <section className={`${styles.card} ${styles.contactCard}`}>
            <h3 style={{ margin: 0, fontWeight: 600 }}>No contacts yet</h3>
            <p className={styles.helperText}>
              Upload a CSV to preload customer numbers, assign assistants, and launch batch calls in a single click.
            </p>
            <button type="button" className={styles.buttonPrimary} onClick={() => setShowImportModal(true)}>
              Upload CSV
            </button>
          </section>
        )}

        {showBatchCallStatus && batchCallStatus.length > 0 && (
          <section className={styles.batchCard}>
            <div className={styles.alignEnd}>
              <h3 style={{ margin: 0, fontWeight: 600 }}>Batch Call Progress</h3>
              <button type="button" className={styles.buttonGhost} onClick={() => setShowBatchCallStatus(false)}>
                Hide
              </button>
            </div>
            {batchCallStatus.map((status) => (
              <div key={status.id} className={styles.batchRow}>
                <div className={styles.alignEnd}>
                  <span className={styles.contactName}>{status.name}</span>
                  <span className={styles.smallText} style={{ letterSpacing: '0.3em', textTransform: 'uppercase' }}>
                    {status.status}
                  </span>
                </div>
                <p className={styles.smallText}>{status.message}</p>
              </div>
            ))}
          </section>
        )}

        {hasTranscript && (
          <section className={styles.transcriptCard}>
            <div className={styles.alignEnd}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 600 }}>Call Transcript</h3>
                <p className={styles.smallText}>
                  {customerName || selectedContact?.name || 'Unknown'} · {formattedCallDuration}
                </p>
              </div>
              <div className={styles.buttonRow}>
                <button type="button" className={styles.buttonGhost} onClick={copyTranscript}>
                  <Copy size={14} /> Copy
                </button>
                <button type="button" className={styles.buttonGhost} onClick={downloadTranscript}>
                  <Download size={14} /> Download
                </button>
              </div>
            </div>
            <div className={styles.transcriptBody}>{callTranscript}</div>
          </section>
        )}
      </div>

      {showImportModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Import Contacts from CSV</h3>
              <button type="button" className={styles.modalClose} onClick={() => setShowImportModal(false)}>
                ×
              </button>
            </div>
            <p className={styles.smallText}>
              Format your file as <code>name,phone</code>. Each row preloads into your contact library.
            </p>
            <div className={styles.transcriptBody} style={{ maxHeight: 160 }}>
              name,phone
              {'\n'}Jordan,+1-202-555-0173
              {'\n'}Casey,+1-202-555-0174
            </div>
            <input
              type="file"
              accept=".csv"
              className={styles.fileInput}
              onChange={(event) => {
                handleCSVUpload(event);
                setShowImportModal(false);
              }}
            />
            <div className={styles.modalFooter}>
              <button type="button" className={styles.buttonGhost} onClick={() => setShowImportModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Edit Contact</h3>
              <button type="button" className={styles.modalClose} onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel} htmlFor="edit-name">Name</label>
              <input
                id="edit-name"
                className={styles.input}
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
              />
            </div>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel} htmlFor="edit-phone">Phone</label>
              <input
                id="edit-phone"
                className={styles.input}
                value={editPhone}
                onChange={(event) => setEditPhone(event.target.value)}
              />
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.buttonGhost} onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button type="button" className={styles.buttonPrimary} onClick={saveEditedContact}>
                Save Contact
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
