import { Copy, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { vapiService } from '../services/vapiService';

export default function CallLogs({ callHistory, vapiPrivateKey }) {
  const [expandedCallId, setExpandedCallId] = useState(null);
  const [vapiCallLogs, setVapiCallLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('vapi'); // 'vapi' or 'local'

  // Fetch VAPI call logs when component mounts
  useEffect(() => {
    if (activeTab === 'vapi' && vapiPrivateKey) {
      fetchVapiCallLogs();
    }
  }, [activeTab, vapiPrivateKey]);

  const fetchVapiCallLogs = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const logs = await vapiService.fetchCallLogs(vapiPrivateKey, 100);
      setVapiCallLogs(logs);
    } catch (err) {
      setError('Failed to fetch call logs from VAPI');
      console.error('Error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs}s`;
    }
    return `${mins}m ${secs}s`;
  };

  const copyTranscript = (transcript) => {
    navigator.clipboard.writeText(transcript);
  };

  const downloadTranscript = (transcript, name, timestamp) => {
    const element = document.createElement('a');
    const file = new Blob([transcript], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `transcript_${name}_${timestamp}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="m-0 text-lg font-semibold text-text-primary">Call Logs</h3>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-2 border-b border-border-default">
        <button
          onClick={() => setActiveTab('vapi')}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
            activeTab === 'vapi'
              ? 'border-accent-primary text-accent-primary'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          VOICE AI Call Logs ({vapiCallLogs.length})
        </button>
        <button
          onClick={() => setActiveTab('local')}
          className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
            activeTab === 'local'
              ? 'border-accent-primary text-accent-primary'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          Local History ({callHistory.length})
        </button>
      </div>

      {/* VAPI Call Logs Tab */}
      {activeTab === 'vapi' && (
        <>
          {isLoading ? (
            <div className="rounded-container border border-border-default bg-background-secondary/50 p-8 text-center text-text-secondary">
              Loading call logs...
            </div>
          ) : error ? (
            <div className="rounded-container border border-red-500/30 bg-red-500/10 p-8 text-center text-red-400">
              {error}
            </div>
          ) : vapiCallLogs.length === 0 ? (
            <div className="rounded-container border border-border-default bg-background-secondary/50 p-8 text-center text-text-secondary">
              No call logs available from VAPI
            </div>
          ) : (
            <div className="space-y-2">
              {vapiCallLogs.map((call) => (
                <div
                  key={call.id}
                  className="rounded-button border border-border-default bg-background-secondary/50 p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-semibold text-text-primary">
                        {call.assistant?.name || call.assistantId || 'N/A'}
                      </div>
                      <div className="text-xs text-text-secondary">
                        {call.customer?.number || call.customerNumber || 'N/A'}
                      </div>
                    </div>
                    <div className="text-accent-primary font-medium">
                      {call.duration ? formatDuration(Math.round(call.duration / 1000)) : 'N/A'}
                    </div>
                    <div className="text-xs text-text-secondary">
                      {call.startedAt ? new Date(call.startedAt).toLocaleString() : 'N/A'}
                    </div>
                    {call.transcript && (
                      <button
                        onClick={() => setExpandedCallId(expandedCallId === call.id ? null : call.id)}
                        className="ml-4 rounded-button border border-accent-primary/50 bg-accent-primary/10 px-3 py-1 text-xs font-medium text-accent-primary transition hover:bg-accent-primary/20"
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Local History Tab */}
      {activeTab === 'local' && (
        <>
          {callHistory.length === 0 ? (
            <div className="rounded-container border border-border-default bg-background-secondary/50 p-8 text-center text-text-secondary">
              No calls yet. Start making calls to see them here!
            </div>
          ) : (
            <div className="space-y-2">
              {callHistory.map((call) => (
                <div
                  key={call.id}
                  className="rounded-button border border-border-default bg-background-secondary/50 p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-semibold text-text-primary">{call.name}</div>
                      <div className="text-xs text-text-secondary">{call.phoneNumber}</div>
                    </div>
                    <div className="text-accent-primary font-medium">{formatDuration(call.duration)}</div>
                    <div className="text-xs text-text-secondary">{call.timestamp}</div>
                    <div className="ml-4 flex gap-2">
                      {call.transcript && (
                        <>
                          <button
                            onClick={() => copyTranscript(call.transcript)}
                            className="flex items-center gap-1 rounded-button border border-accent-primary/50 bg-accent-primary/10 px-2 py-1 text-xs text-accent-primary transition hover:bg-accent-primary/20"
                            title="Copy transcript"
                          >
                            <Copy size={12} />
                          </button>
                          <button
                            onClick={() => downloadTranscript(call.transcript, call.name, call.id)}
                            className="flex items-center gap-1 rounded-button border border-accent-primary/50 bg-accent-primary/10 px-2 py-1 text-xs text-accent-primary transition hover:bg-accent-primary/20"
                            title="Download transcript"
                          >
                            <Download size={12} />
                          </button>
                          <button
                            onClick={() => setExpandedCallId(expandedCallId === call.id ? null : call.id)}
                            className="rounded-button border border-accent-primary/50 bg-accent-primary/10 px-2 py-1 text-xs font-medium text-accent-primary transition hover:bg-accent-primary/20"
                          >
                            {expandedCallId === call.id ? 'Hide' : 'View'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Expanded View - Local History */}
      {activeTab === 'local' && expandedCallId && (
        <div className="mt-2 rounded-button border border-border-default bg-background-secondary/50 p-4">
          {callHistory.find((c) => c.id === expandedCallId) && (
            <>
              <h4 className="mb-3 text-sm font-semibold text-text-primary">
                Full Transcript - {callHistory.find((c) => c.id === expandedCallId)?.name}
              </h4>
              <div className="max-h-72 overflow-y-auto rounded-button border border-border-default bg-background-primary p-3 font-mono text-xs text-text-secondary whitespace-pre-wrap break-words">
                {callHistory.find((c) => c.id === expandedCallId)?.transcript || 'No transcript available'}
              </div>
            </>
          )}
        </div>
      )}

      {/* Expanded View - VAPI Call Logs */}
      {activeTab === 'vapi' && expandedCallId && (
        <div className="mt-2 rounded-button border border-border-default bg-background-secondary/50 p-4">
          {vapiCallLogs.find((c) => c.id === expandedCallId) && (
            <>
              <div className="flex flex-col gap-4">
                {/* Call Transcript */}
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-text-primary">Call Transcript</h4>
                  <div className="max-h-72 overflow-y-auto rounded-button border border-border-default bg-background-primary p-3 font-mono text-xs text-text-secondary whitespace-pre-wrap break-words">
                    {vapiCallLogs.find((c) => c.id === expandedCallId)?.transcript || 'No transcript available'}
                  </div>
                </div>

                {/* Recording */}
                {vapiCallLogs.find((c) => c.id === expandedCallId)?.recordingUrl && (
                  <div>
                    <h4 className="mb-3 text-sm font-semibold text-text-primary">Call Recording</h4>
                    <audio
                      controls
                      className="w-full rounded-button border border-border-default bg-background-primary"
                    >
                      <source src={vapiCallLogs.find((c) => c.id === expandedCallId)?.recordingUrl} type="audio/mpeg" />
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
