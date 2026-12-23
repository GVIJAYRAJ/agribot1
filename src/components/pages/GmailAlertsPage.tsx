import React, { useCallback, useEffect, useState } from 'react';
import { Mail, RefreshCw, Search, Send, FileText } from 'lucide-react';
import { GmailSummary, OperatingMode, PendingEmailDraft, TelemetryReading } from '../../types/agribot';
import { GmailApiError, getGmailMessage, listGmailMessages, sendGmailMessage } from '../../lib/gmail';
import { ConfirmSendModal } from '../ConfirmSendModal';

interface GmailAlertsPageProps {
  accessToken: string | null;
  userEmail: string | null;
  latest: TelemetryReading | null;
  operatingMode: OperatingMode;
  onAuthExpired: () => void;
  onConnectGmail: () => void;
  isConnectingGmail: boolean;
}

export const GmailAlertsPage: React.FC<GmailAlertsPageProps> = ({
  accessToken,
  userEmail,
  latest,
  operatingMode,
  onAuthExpired,
  onConnectGmail,
  isConnectingGmail,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'agribot' | 'sent'>('all');
  const [searchText, setSearchText] = useState('');
  const [messages, setMessages] = useState<GmailSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<GmailSummary | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [toEmail, setToEmail] = useState(userEmail ?? '');
  const [subject, setSubject] = useState('AgriBot Field Status Report');
  const [body, setBody] = useState('');
  const [pendingDraft, setPendingDraft] = useState<PendingEmailDraft | null>(null);
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    if (!accessToken) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const parts: string[] = [];
      if (filterMode === 'agribot') parts.push('AgriBot');
      if (filterMode === 'sent') parts.push('in:sent');
      if (searchText.trim()) parts.push(searchText.trim());
      const list = await listGmailMessages(accessToken, {
        query: parts.join(' '),
        maxResults: 15,
      });
      setMessages(list);
    } catch (err) {
      if (err instanceof GmailApiError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load Gmail messages.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, filterMode, searchText, onAuthExpired]);

  useEffect(() => {
    if (accessToken) {
      loadMessages();
    }
  }, [filterMode, accessToken, loadMessages]);

  const handleOpenMessage = async (msg: GmailSummary) => {
    setSelectedId(msg.id);
    setSelectedMessage(msg);
    if (!accessToken) return;
    setLoadingDetail(true);
    try {
      const full = await getGmailMessage(accessToken, msg.id);
      setSelectedMessage(full);
    } catch (err) {
      if (err instanceof GmailApiError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to read email content.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleInsertSnapshot = () => {
    const lines = [
      'AgriBot Field Telemetry Snapshot',
      `Timestamp: ${new Date().toLocaleString()}`,
      `Operating Mode: ${operatingMode}`,
      `Source: ${latest ? latest.source.toUpperCase() : 'No live ESP32 packet'}`,
      '',
      `Soil Moisture: ${latest?.soilMoisture != null ? `${latest.soilMoisture.toFixed(1)}%` : 'N/A'}`,
      `Soil Temperature: ${latest?.soilTemperature != null ? `${latest.soilTemperature.toFixed(1)} °C` : 'N/A'}`,
      `Soil pH: ${latest?.soilPh != null ? latest.soilPh.toFixed(2) : 'N/A'}`,
      `Soil EC: ${latest?.soilEc != null ? `${latest.soilEc.toFixed(2)} mS/cm` : 'N/A'}`,
      `Air Temperature: ${latest?.airTemperature != null ? `${latest.airTemperature.toFixed(1)} °C` : 'N/A'}`,
      `Humidity: ${latest?.humidity != null ? `${latest.humidity.toFixed(0)}%` : 'N/A'}`,
      `NPK: N=${latest?.nitrogen ?? 'N/A'} · P=${latest?.phosphorus ?? 'N/A'} · K=${latest?.potassium ?? 'N/A'}`,
      `Battery: ${latest?.battery != null ? `${latest.battery.toFixed(0)}%` : 'N/A'}`,
      `Seed Hopper: ${latest?.hopperLevel != null ? `${latest.hopperLevel.toFixed(0)}%` : 'N/A'}`,
      `Spray Tank: ${latest?.tankLevel != null ? `${latest.tankLevel.toFixed(0)}%` : 'N/A'}`,
      `GPS Coordinates: ${
        latest?.lat != null && latest?.lng != null
          ? `${latest.lat.toFixed(6)}, ${latest.lng.toFixed(6)}`
          : 'N/A'
      }`,
    ];
    setBody(lines.join('\n'));
  };

  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    setSendSuccess(null);
    if (!toEmail.trim() || !subject.trim() || !body.trim()) {
      setError('Complete recipient, subject, and message before sending.');
      return;
    }
    setError(null);
    setPendingDraft({
      to: toEmail.trim(),
      subject: subject.trim(),
      body,
    });
  };

  const handleConfirmSend = async () => {
    if (!pendingDraft || !accessToken) return;
    setSending(true);
    setError(null);
    try {
      await sendGmailMessage(accessToken, pendingDraft);
      setSendSuccess(`Email sent to ${pendingDraft.to}.`);
      setPendingDraft(null);
      setBody('');
      if (filterMode === 'sent') {
        loadMessages();
      }
    } catch (err) {
      if (err instanceof GmailApiError && err.status === 401) {
        setPendingDraft(null);
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to send email.');
    } finally {
      setSending(false);
    }
  };

  if (!accessToken) {
    return (
      <div className="space-y-6 page-transition">
        <section className="glass-panel rounded-2xl p-8 text-center sm:p-10">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF3DF] text-[#123D26]">
            <Mail className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#0B2E1B]">
            Connect Gmail for Alerts &amp; Reports
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#3E5C4A]">
            You are signed in with your AgriBot account password. Connect your Google account below
            to read field alert threads and send telemetry reports via Gmail with your permission.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={onConnectGmail}
              disabled={isConnectingGmail}
              className="gsi-material-button"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isConnectingGmail ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 page-transition">
      <section className="glass-panel rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#3E5C4A]">Connected Gmail Workspace</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2E1B] sm:text-3xl">
              Gmail Alerts &amp; Reports
            </h1>
            <p className="mt-1 text-sm text-[#3E5C4A]">
              Read live field alert messages and send operational telemetry reports after confirming
              each email.
            </p>
          </div>
          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#228B45]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#123D26] hover:bg-[#F4F7F4] whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 text-[#228B45] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Inbox</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadMessages}
              className="font-semibold underline hover:text-amber-950"
            >
              Retry
            </button>
          </div>
        )}
        {sendSuccess && (
          <p className="mt-4 rounded-xl bg-[#DDF3DF] px-4 py-2.5 text-xs font-semibold text-[#123D26]">
            {sendSuccess}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Gmail Message Browser */}
        <section className="glass-panel-solid flex flex-col rounded-2xl p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#228B45]/15 pb-4">
            <div className="flex rounded-xl bg-[#F4F7F4] p-1">
              {(
                [
                  { id: 'all', label: 'All Mail' },
                  { id: 'agribot', label: 'AgriBot Alerts' },
                  { id: 'sent', label: 'Sent' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    filterMode === tab.id
                      ? 'bg-[#123D26] text-white'
                      : 'text-[#3E5C4A] hover:text-[#0B2E1B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadMessages();
              }}
              className="flex flex-1 items-center gap-2 sm:max-w-xs"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#55705F]" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search Gmail..."
                  className="w-full rounded-xl border border-[#228B45]/25 bg-white py-2 pl-8 pr-3 text-xs text-[#0B2E1B] outline-none focus:border-[#228B45]"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#123D26] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B2E1B]"
              >
                Search
              </button>
            </form>
          </div>

          <div className="mt-4 grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            <div className="max-h-[440px] divide-y divide-[#228B45]/10 overflow-y-auto pr-1">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="space-y-2 py-3.5 animate-pulse">
                    <div className="h-3.5 w-3/4 rounded bg-[#DDF3DF]/70" />
                    <div className="h-3 w-1/2 rounded bg-[#F4F7F4]" />
                    <div className="h-3 w-full rounded bg-[#F4F7F4]" />
                  </div>
                ))
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#3E5C4A]">
                  <Mail className="mx-auto mb-2 h-6 w-6 text-[#55B76A]" />
                  <p>No Gmail messages matched this view.</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => handleOpenMessage(msg)}
                    className={`block w-full rounded-xl px-3 py-3 text-left transition-colors ${
                      selectedId === msg.id ? 'bg-[#DDF3DF]/70' : 'hover:bg-[#F4F7F4]'
                    }`}
                  >
                    <p className="truncate text-sm font-semibold text-[#0B2E1B]">{msg.subject}</p>
                    <p className="mt-0.5 truncate text-xs text-[#3E5C4A]">{msg.from}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-[#55705F]">{msg.snippet}</p>
                  </button>
                ))
              )}
            </div>

            <div className="rounded-xl bg-[#F4F7F4] p-4">
              {!selectedMessage ? (
                <div className="flex h-full min-h-[200px] items-center justify-center text-center text-xs text-[#3E5C4A]">
                  Select a message to view its contents.
                </div>
              ) : (
                <div className="flex h-full max-h-[410px] flex-col">
                  <h3 className="font-display text-base font-semibold text-[#0B2E1B]">
                    {selectedMessage.subject}
                  </h3>
                  <p className="mt-1 text-xs text-[#3E5C4A]">From: {selectedMessage.from}</p>
                  {selectedMessage.date && (
                    <p className="text-[11px] text-[#55705F]">{selectedMessage.date}</p>
                  )}
                  <div className="mt-3 flex-1 overflow-y-auto border-t border-[#228B45]/12 pt-3">
                    {loadingDetail ? (
                      <p className="text-xs text-[#3E5C4A]">Loading message body...</p>
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#123D26]">
                        {selectedMessage.body ?? selectedMessage.snippet}
                      </pre>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Report & Alert Composer */}
        <section className="glass-panel-solid rounded-2xl p-6 xl:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#228B45]/15 pb-3">
            <h2 className="font-display text-lg font-semibold text-[#0B2E1B]">
              Send Field Report
            </h2>
            <button
              type="button"
              onClick={handleInsertSnapshot}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#228B45] hover:text-[#123D26] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Insert telemetry</span>
            </button>
          </div>

          <form onSubmit={handleRequestSend} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">To</label>
              <input
                type="email"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="agronomist@example.com"
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 text-sm text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#123D26]">Message</label>
              <textarea
                rows={9}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a field summary or insert live ESP32 telemetry above..."
                className="w-full rounded-xl border border-[#228B45]/25 bg-white px-3.5 py-2.5 font-sans text-sm leading-relaxed text-[#0B2E1B] outline-none focus:border-[#228B45]"
              />
            </div>

            <button
              type="submit"
              className="btn-agri-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <Send className="h-4 w-4" />
              <span>Review &amp; Send via Gmail</span>
            </button>
          </form>
        </section>
      </div>

      <ConfirmSendModal
        draft={pendingDraft}
        isSending={sending}
        onCancel={() => setPendingDraft(null)}
        onConfirm={handleConfirmSend}
      />
    </div>
  );
};
