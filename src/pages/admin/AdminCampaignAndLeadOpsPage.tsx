import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  CheckSquare,
  Globe,
  Mail,
  Send,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  CAMPAIGN_STATUS_META,
  DISPUTE_REASON_LABELS,
  LEAD_STATUS_META,
  formatDate,
  formatDateTime,
} from '../../config/appConfig';
import { useToast } from '../../context/ToastContext';
import { apiClient, type ProspectInputRow } from '../../services/apiClient';
import type { Campaign, CampaignStatus, Dispute, Lead } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  LoadingSpinner,
  Modal,
  Select,
  Textarea,
} from '../../components/ui/CommonUI';

function parseBulkProspectText(rawText: string): ProspectInputRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ProspectInputRow[] = [];
  for (const line of lines) {
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (
      !cols[0] ||
      cols[0].toLowerCase() === 'businessname' ||
      cols[0].toLowerCase() === 'business name'
    ) {
      continue;
    }
    parsed.push({
      businessName: cols[0] ?? '',
      contactName: cols[1] ?? '',
      contactRole: cols[2] ?? '',
      email: cols[3] ?? '',
      phone: cols[4] ?? '',
      website: cols[5] ?? '',
      location: cols[6] ?? '',
      sourceNote: cols[7] ?? 'Admin public directory research',
    });
  }
  return parsed;
}

export const AdminCampaignAndLeadOpsPage: React.FC = () => {
  const { showToast, confirmAction } = useToast();

  const [tab, setTab] = useState<'PIPELINE' | 'DISPUTES' | 'AI_ASSISTANT'>('PIPELINE');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const selectedCampaignIdRef = useRef<string>('');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Selection & Operations State
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [delivering, setDelivering] = useState<boolean>(false);

  // Prospect Ingestion Modal
  const [ingestOpen, setIngestOpen] = useState<boolean>(false);
  const [bulkCsvText, setBulkCsvText] = useState<string>('');
  const [isReplacementBatch, setIsReplacementBatch] = useState<boolean>(false);
  const [ingesting, setIngesting] = useState<boolean>(false);

  // Dispute Resolution Modal
  const [resolvingDispute, setResolvingDispute] = useState<Dispute | null>(null);
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [resolvingBusy, setResolvingBusy] = useState<boolean>(false);

  // AI Assistant State
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiReply, setAiReply] = useState<string>('');
  const [aiModel, setAiModel] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    const [campRes, dispRes] = await Promise.all([
      apiClient.getAdminCampaigns(),
      apiClient.getAdminDisputes(),
    ]);

    if (!campRes.ok) {
      setError(campRes.error ?? 'Failed to load campaigns.');
      setLoading(false);
      return;
    }

    const campList = campRes.data?.campaigns ?? [];
    setCampaigns(campList);
    setDisputes(dispRes.ok && dispRes.data ? dispRes.data.disputes : []);

    const currentSelected = selectedCampaignIdRef.current;
    const activeId =
      currentSelected && campList.some((c) => c.campaignId === currentSelected)
        ? currentSelected
        : campList[0]?.campaignId ?? '';
    selectedCampaignIdRef.current = activeId;
    setSelectedCampaignId(activeId);

    if (activeId) {
      const leadsRes = await apiClient.getAdminLeads({ campaignId: activeId });
      setLeads(leadsRes.ok && leadsRes.data ? leadsRes.data.leads : []);
    } else {
      setLeads([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadCampaignLeads = async (campaignId: string) => {
    selectedCampaignIdRef.current = campaignId;
    setSelectedCampaignId(campaignId);
    setSelectedLeadIds([]);
    const leadsRes = await apiClient.getAdminLeads({ campaignId });
    if (leadsRes.ok && leadsRes.data) {
      setLeads(leadsRes.data.leads);
    }
  };

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.campaignId === selectedCampaignId) ?? null,
    [campaigns, selectedCampaignId]
  );

  const qaReadyLeads = useMemo(
    () => leads.filter((l) => l.status === 'QA_PENDING'),
    [leads]
  );

  const rawLeadsCount = useMemo(() => leads.filter((l) => l.status === 'RAW').length, [leads]);

  const handleCampaignStatusChange = async (status: CampaignStatus) => {
    if (!selectedCampaign) return;
    const res = await apiClient.updateCampaignStatus({
      campaignId: selectedCampaign.campaignId,
      status,
    });
    if (res.ok && res.data) {
      showToast('success', 'Campaign updated', `Status set to ${status}.`);
      setCampaigns((prev) =>
        prev.map((c) => (c.campaignId === selectedCampaign.campaignId ? res.data!.campaign : c))
      );
    } else {
      showToast('error', 'Update failed', res.error ?? 'Could not update status.');
    }
  };

  const handleIngestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign) return;
    const rows = parseBulkProspectText(bulkCsvText);
    if (rows.length === 0) {
      showToast('error', 'No valid rows', 'Paste at least one prospect row.');
      return;
    }

    setIngesting(true);
    const res = await apiClient.ingestProspects({
      campaignId: selectedCampaign.campaignId,
      prospects: rows,
      isReplacement: isReplacementBatch,
    });
    setIngesting(false);

    if (res.ok && res.data) {
      showToast(
        'success',
        'Prospects ingested',
        `Added ${res.data.insertedCount} queued lead(s); skipped ${res.data.skippedDuplicates} duplicate/excluded.`
      );
      setBulkCsvText('');
      setIsReplacementBatch(false);
      setIngestOpen(false);
      await loadCampaignLeads(selectedCampaign.campaignId);
    } else {
      showToast('error', 'Ingestion failed', res.error ?? 'Error ingesting prospects.');
    }
  };

  const handleRunVerification = async () => {
    if (!selectedCampaign) return;
    setVerifying(true);
    const res = await apiClient.runVerificationBatch({
      campaignId: selectedCampaign.campaignId,
      maxBatch: 10,
    });
    setVerifying(false);

    if (res.ok && res.data) {
      showToast(
        'success',
        'Verification batch complete',
        `Processed ${res.data.processedCount} lead(s) (Gemini: ${res.data.geminiUsed}, Fallback: ${res.data.fallbackUsed}).`
      );
      await loadCampaignLeads(selectedCampaign.campaignId);
    } else {
      showToast('error', 'Verification failed', res.error ?? 'Batch run failed.');
    }
  };

  const toggleSelectLead = (leadId: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleDeliverBatch = async () => {
    if (!selectedCampaign || selectedLeadIds.length === 0) return;
    const confirmed = await confirmAction({
      title: 'Approve QA & Deliver Leads to Client',
      message: `Deliver ${selectedLeadIds.length} verified lead(s) to ${
        selectedCampaign.customerCompany || selectedCampaign.customerId
      }? This starts the 72-hour acceptance window and sends a batch digest email.`,
      confirmLabel: 'Approve & Deliver',
    });
    if (!confirmed) return;

    setDelivering(true);
    const res = await apiClient.deliverVerifiedLeads({
      campaignId: selectedCampaign.campaignId,
      leadIds: selectedLeadIds,
    });
    setDelivering(false);

    if (res.ok && res.data) {
      showToast(
        'success',
        'Leads delivered',
        `Released ${res.data.deliveredCount} lead(s). Email sent: ${
          res.data.emailSent ? 'Yes' : 'Skipped/Quota'
        }.`
      );
      setSelectedLeadIds([]);
      await loadAll();
    } else {
      showToast('error', 'Delivery failed', res.error ?? 'Could not deliver leads.');
    }
  };

  const handleResolveDispute = async (decision: 'APPROVED_REPLACE' | 'REJECTED') => {
    if (!resolvingDispute) return;
    setResolvingBusy(true);
    const res = await apiClient.resolveDispute({
      disputeId: resolvingDispute.disputeId,
      decision,
      adminNotes: adminNotes.trim() || `Resolved as ${decision}`,
    });
    setResolvingBusy(false);

    if (res.ok) {
      showToast('success', 'Dispute resolved', `Marked ${decision}.`);
      setResolvingDispute(null);
      setAdminNotes('');
      await loadAll();
    } else {
      showToast('error', 'Error', res.error ?? 'Could not resolve dispute.');
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiPrompt.trim().length < 5) return;
    setAiLoading(true);
    const res = await apiClient.askAiAssistant({
      prompt: aiPrompt.trim(),
      campaignId: selectedCampaignId || undefined,
    });
    setAiLoading(false);
    if (res.ok && res.data) {
      setAiReply(res.data.reply);
      setAiModel(res.data.modelUsed);
    } else {
      showToast('error', 'AI Assistant error', res.error ?? 'Request failed.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Lead Operations & QA Pipeline..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadAll} />
      </div>
    );
  }

  const openDisputesCount = disputes.filter((d) => d.status === 'OPEN').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Lead Operations, QA &amp; Disputes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ingest prospects, execute automated HTTP/MX/Gemini qualification, QA-deliver batches,
            and resolve client disputes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === 'PIPELINE' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab('PIPELINE')}
          >
            Lead Pipeline
          </Button>
          <Button
            variant={tab === 'DISPUTES' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab('DISPUTES')}
          >
            Disputes ({openDisputesCount} open)
          </Button>
          <Button
            variant={tab === 'AI_ASSISTANT' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setTab('AI_ASSISTANT')}
            leftIcon={<Bot className="h-4 w-4" />}
          >
            AI Assistant
          </Button>
        </div>
      </div>

      {/* TAB 1: PIPELINE */}
      {tab === 'PIPELINE' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Campaign Selector */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-sm font-bold tracking-wider text-slate-500 uppercase">
              Client Campaigns ({campaigns.length})
            </h2>
            {campaigns.length === 0 ? (
              <Card padding="md" className="text-sm text-slate-500">
                No campaigns submitted by clients yet.
              </Card>
            ) : (
              campaigns.map((camp) => {
                const meta = CAMPAIGN_STATUS_META[camp.status] ?? {
                  label: camp.status,
                  tone: 'neutral' as const,
                };
                const active = camp.campaignId === selectedCampaignId;
                return (
                  <Card
                    key={camp.campaignId}
                    padding="sm"
                    className={`cursor-pointer transition-all ${
                      active
                        ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                        : 'hover:border-slate-300'
                    }`}
                  >
                    <div onClick={() => void loadCampaignLeads(camp.campaignId)}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{camp.title}</p>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {camp.customerCompany || camp.customerId} • {camp.serviceArea}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {camp.deliveredCount}/{camp.requestedLeads} del • {camp.acceptedCount} acc
                        </span>
                        {camp.replacementNeeded > 0 && (
                          <span className="font-bold text-amber-700">
                            +{camp.replacementNeeded} repl needed
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>

          {/* Right Campaign Workbench */}
          <div className="space-y-4 lg:col-span-8">
            {!selectedCampaign ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6" />}
                title="Select a campaign"
                description="Choose a client campaign on the left to ingest prospects and run verification."
              />
            ) : (
              <>
                <Card padding="md">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{selectedCampaign.title}</h2>
                      <p className="text-xs text-slate-600">
                        Industry: <strong>{selectedCampaign.industry}</strong> • Area:{' '}
                        <strong>{selectedCampaign.serviceArea}</strong> ({selectedCampaign.radiusKm}{' '}
                        km) • Due: {formatDate(selectedCampaign.targetDeliveryDate)}
                      </p>
                      <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                        <strong>ICP Criteria:</strong> {selectedCampaign.icpCriteria}
                      </p>
                      {selectedCampaign.exclusionList && (
                        <p className="mt-1.5 text-xs text-rose-700">
                          <strong>Exclusions:</strong> {selectedCampaign.exclusionList}
                        </p>
                      )}
                    </div>

                    <div className="w-full shrink-0 sm:w-44">
                      <Select
                        label="Campaign Status"
                        value={selectedCampaign.status}
                        onChange={(e) =>
                          void handleCampaignStatusChange(e.target.value as CampaignStatus)
                        }
                        options={[
                          { value: 'PENDING_REVIEW', label: 'Pending Review' },
                          { value: 'ACTIVE', label: 'Active' },
                          { value: 'DELIVERING', label: 'Delivering' },
                          { value: 'COMPLETED', label: 'Completed' },
                          { value: 'PAUSED', label: 'Paused' },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Action Toolbar */}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIngestOpen(true)}
                      leftIcon={<Upload className="h-3.5 w-3.5" />}
                    >
                      Ingest Prospects
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      isLoading={verifying}
                      disabled={rawLeadsCount === 0}
                      onClick={handleRunVerification}
                      leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                    >
                      Run Verification Batch ({rawLeadsCount} raw)
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={delivering}
                      disabled={selectedLeadIds.length === 0}
                      onClick={handleDeliverBatch}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                    >
                      Deliver Selected QA Leads ({selectedLeadIds.length})
                    </Button>
                    {qaReadyLeads.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setSelectedLeadIds(
                            selectedLeadIds.length === qaReadyLeads.length
                              ? []
                              : qaReadyLeads.map((l) => l.leadId)
                          )
                        }
                        leftIcon={<CheckSquare className="h-3.5 w-3.5" />}
                      >
                        {selectedLeadIds.length === qaReadyLeads.length
                          ? 'Unselect All QA'
                          : `Select All QA (${qaReadyLeads.length})`}
                      </Button>
                    )}
                  </div>
                </Card>

                {/* Leads List */}
                <div className="space-y-3">
                  {leads.length === 0 ? (
                    <Card padding="md" className="text-center text-sm text-slate-500">
                      No prospects ingested for this campaign yet. Click &ldquo;Ingest
                      Prospects&rdquo; to add candidates.
                    </Card>
                  ) : (
                    leads.map((lead) => {
                      const meta = LEAD_STATUS_META[lead.status] ?? {
                        label: lead.status,
                        tone: 'neutral' as const,
                      };
                      const isQaSelectable = lead.status === 'QA_PENDING';
                      const checked = selectedLeadIds.includes(lead.leadId);
                      return (
                        <Card key={lead.leadId} padding="sm" className="space-y-2">
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-2.5">
                              {isQaSelectable && (
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${lead.businessName} for delivery`}
                                  checked={checked}
                                  onChange={() => toggleSelectLead(lead.leadId)}
                                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700"
                                />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">
                                    {lead.businessName}
                                  </span>
                                  <Badge tone={meta.tone}>{meta.label}</Badge>
                                  {lead.isReplacement && <Badge tone="info">Replacement</Badge>}
                                </div>
                                <p className="text-xs text-slate-500">
                                  {lead.contactName} ({lead.contactRole || 'Contact'}) •{' '}
                                  {lead.email || 'No email'} • {lead.website || 'No website'} •{' '}
                                  {lead.location}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <Badge tone={lead.httpValid ? 'success' : 'warning'}>
                                <Globe className="h-3 w-3" />
                                {lead.httpValid ? 'HTTP OK' : 'No HTTP'}
                              </Badge>
                              <Badge tone={lead.mxValid ? 'success' : 'warning'}>
                                <Mail className="h-3 w-3" />
                                {lead.mxValid ? 'MX OK' : 'No MX'}
                              </Badge>
                              <Badge tone={lead.aiScore >= 70 ? 'success' : 'neutral'}>
                                Score: {lead.aiScore}
                              </Badge>
                            </div>
                          </div>

                          {lead.aiRationale && (
                            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                              <strong>AI ({lead.verificationMethod}):</strong> {lead.aiRationale}
                            </p>
                          )}
                        </Card>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DISPUTES */}
      {tab === 'DISPUTES' && (
        <div className="space-y-4">
          {disputes.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="No disputes logged"
              description="Client lead disputes will appear here for QA review and replacement approval."
            />
          ) : (
            disputes.map((d) => (
              <Card key={d.disputeId} padding="md">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {d.leadBusinessName || d.leadId}
                      </span>
                      <Badge
                        tone={
                          d.status === 'OPEN'
                            ? 'warning'
                            : d.status === 'APPROVED_REPLACE'
                            ? 'success'
                            : 'danger'
                        }
                      >
                        {d.status}
                      </Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {DISPUTE_REASON_LABELS[d.reasonCode] ?? d.reasonCode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Client: {d.customerCompany || d.customerId} • Submitted{' '}
                      {formatDateTime(d.createdAt)}
                    </p>
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                      {d.details}
                    </p>
                    {d.adminNotes && (
                      <p className="mt-1.5 text-xs text-blue-800">
                        <strong>Admin Note:</strong> {d.adminNotes}
                      </p>
                    )}
                  </div>

                  {d.status === 'OPEN' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setResolvingDispute(d);
                        setAdminNotes('');
                      }}
                      leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
                    >
                      Review &amp; Resolve
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 3: ADMIN AI ASSISTANT */}
      {tab === 'AI_ASSISTANT' && (
        <Card padding="lg" className="space-y-4">
          <div>
            <Badge tone="info">Gemini Free Tier (Zero-PII Mode)</Badge>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Admin Operations AI Assistant
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Ask Gemini to refine a campaign&apos;s ICP search keywords, suggest public business
              directories for a territory, or draft client update notes. Client PII is automatically
              excluded.
            </p>
          </div>

          <form onSubmit={handleAskAi} className="space-y-3">
            <Select
              label="Optional Campaign Context"
              value={selectedCampaignId}
              onChange={(e) => {
                selectedCampaignIdRef.current = e.target.value;
                setSelectedCampaignId(e.target.value);
              }}
              options={[
                { value: '', label: 'General Operations (No specific campaign)' },
                ...campaigns.map((c) => ({
                  value: c.campaignId,
                  label: `${c.title} (${c.industry} — ${c.serviceArea})`,
                })),
              ]}
            />
            <Textarea
              label="Ask AI Assistant"
              placeholder="e.g., Suggest 8 qualification criteria and public trade directory categories for commercial HVAC prospects in Austin..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              rows={3}
              required
            />
            <Button
              type="submit"
              isLoading={aiLoading}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              Run AI Assistant
            </Button>
          </form>

          {aiReply && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <p className="text-xs font-bold text-blue-900 uppercase">
                AI Response ({aiModel})
              </p>
              <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {aiReply}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Ingest Prospects Modal */}
      <Modal
        isOpen={ingestOpen}
        onClose={() => setIngestOpen(false)}
        title="Ingest Candidate Prospects"
        subtitle={selectedCampaign ? `Campaign: ${selectedCampaign.title}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleIngestSubmit} className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Paste comma- or tab-separated rows in order:{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
              businessName, contactName, contactRole, email, phone, website, location, sourceNote
            </code>
          </p>
          <Textarea
            label="Prospect Rows (CSV or TSV)"
            rows={7}
            placeholder="Lone Star Mechanical, Jordan Lee, Owner, jordan@lonestarmech.example, 512-555-0140, https://lonestarmech.example, Austin TX, Chamber directory"
            value={bulkCsvText}
            onChange={(e) => setBulkCsvText(e.target.value)}
            required
          />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isReplacementBatch}
              onChange={(e) => setIsReplacementBatch(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Tag these leads as free replacements for approved disputes
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIngestOpen(false)}
              disabled={ingesting}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={ingesting}>
              Queue Prospects for Verification
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dispute Resolution Modal */}
      <Modal
        isOpen={Boolean(resolvingDispute)}
        onClose={() => setResolvingDispute(null)}
        title="Resolve Lead Dispute"
        subtitle={
          resolvingDispute
            ? `Lead: ${resolvingDispute.leadBusinessName || resolvingDispute.leadId}`
            : undefined
        }
      >
        <div className="space-y-4">
          <Input
            label="Admin Resolution Notes"
            placeholder="e.g., Confirmed bounced MX domain; credited and queued replacement."
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              disabled={resolvingBusy}
              onClick={() => void handleResolveDispute('REJECTED')}
              leftIcon={<XCircle className="h-4 w-4 text-rose-600" />}
            >
              Reject Dispute
            </Button>
            <Button
              variant="primary"
              isLoading={resolvingBusy}
              onClick={() => void handleResolveDispute('APPROVED_REPLACE')}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Approve &amp; Queue Replacement
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
