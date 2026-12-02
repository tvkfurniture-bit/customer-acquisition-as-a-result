import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Filter,
  Plus,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  APP_CONFIG,
  CAMPAIGN_STATUS_META,
  DEFAULT_PUBLIC_CATALOG,
  formatCurrency,
  formatDate,
  isBackendConfigured,
} from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiClient, exportLeadsToCsv } from '../../services/apiClient';
import type { Campaign, DisputeReasonCode, Lead, ServicePackage } from '../../types';
import { DisputeLeadModal, LeadCard } from '../../components/leads/LeadCardAndModal';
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

export const CampaignAndLeadVaultPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [packages, setPackages] = useState<ServicePackage[]>(DEFAULT_PUBLIC_CATALOG);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Filters
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modals & Busy States
  const [wizardOpen, setWizardOpen] = useState<boolean>(false);
  const [busyLeadId, setBusyLeadId] = useState<string | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<Lead | null>(null);

  // Campaign Intake Wizard Form
  const [packageId, setPackageId] = useState<string>(DEFAULT_PUBLIC_CATALOG[0].packageId);
  const [title, setTitle] = useState<string>('');
  const [industry, setIndustry] = useState<string>('');
  const [serviceArea, setServiceArea] = useState<string>(user?.serviceAreaDefault ?? '');
  const [radiusKm, setRadiusKm] = useState<number>(30);
  const [requestedLeads, setRequestedLeads] = useState<number>(APP_CONFIG.defaultLeadBatchSize);
  const [icpCriteria, setIcpCriteria] = useState<string>('');
  const [exclusionList, setExclusionList] = useState<string>('');
  const [creating, setCreating] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const [catRes, campRes, leadsRes] = await Promise.all([
      isBackendConfigured() ? apiClient.getPublicCatalog() : Promise.resolve(null),
      apiClient.getCustomerCampaigns(),
      apiClient.getCustomerLeads(),
    ]);

    if (catRes && catRes.ok && catRes.data?.packages?.length) {
      const activePkgs = catRes.data.packages.filter((p) => p.active);
      setPackages(activePkgs);
      if (activePkgs.length > 0) {
        setPackageId((prev) =>
          activePkgs.some((p) => p.packageId === prev) ? prev : activePkgs[0].packageId
        );
      }
    }

    if (!campRes.ok) {
      setError(campRes.error ?? 'Failed to load campaigns.');
      setLoading(false);
      return;
    }
    if (!leadsRes.ok) {
      setError(leadsRes.error ?? 'Failed to load leads.');
      setLoading(false);
      return;
    }

    setCampaigns(campRes.data?.campaigns ?? []);
    setLeads(leadsRes.data?.leads ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (user?.serviceAreaDefault && !serviceArea) {
      setServiceArea(user.serviceAreaDefault);
    }
  }, [user?.serviceAreaDefault, serviceArea]);

  const selectedPackage = useMemo(
    () => packages.find((p) => p.packageId === packageId) ?? packages[0],
    [packages, packageId]
  );

  const handlePackageChange = (nextPkgId: string) => {
    setPackageId(nextPkgId);
    const found = packages.find((p) => p.packageId === nextPkgId);
    if (found) {
      setRequestedLeads(found.leadQuota);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPackage) return;
    if (title.trim().length < 3 || industry.trim().length < 2 || serviceArea.trim().length < 2) {
      showToast('error', 'Missing details', 'Please provide campaign title, industry, and area.');
      return;
    }
    if (icpCriteria.trim().length < 10) {
      showToast(
        'error',
        'ICP criteria too short',
        'Describe your ideal prospect in at least 10 characters.'
      );
      return;
    }

    setCreating(true);
    const res = await apiClient.createCampaign({
      packageId: selectedPackage.packageId,
      title: title.trim(),
      industry: industry.trim(),
      serviceArea: serviceArea.trim(),
      radiusKm: Math.max(1, Number(radiusKm) || 25),
      requestedLeads: Math.max(1, Math.min(200, Number(requestedLeads) || 20)),
      icpCriteria: icpCriteria.trim(),
      exclusionList: exclusionList.trim(),
      billingModel: selectedPackage.billingType,
    });
    setCreating(false);

    if (res.ok && res.data) {
      showToast(
        'success',
        'Campaign submitted',
        `Requested ${res.data.campaign.requestedLeads} verified prospects in ${res.data.campaign.serviceArea}.`
      );
      setWizardOpen(false);
      setTitle('');
      setIndustry('');
      setIcpCriteria('');
      setExclusionList('');
      await loadData();
    } else {
      showToast('error', 'Submission failed', res.error ?? 'Could not create campaign.');
    }
  };

  const handleAcceptLead = async (leadId: string) => {
    setBusyLeadId(leadId);
    const res = await apiClient.acceptLead(leadId);
    setBusyLeadId(null);
    if (res.ok) {
      showToast('success', 'Lead accepted', 'Added to your accepted leads.');
      await loadData();
    } else {
      showToast('error', 'Error', res.error ?? 'Could not accept lead.');
    }
  };

  const handleSubmitDispute = async (payload: {
    leadId: string;
    reasonCode: DisputeReasonCode;
    details: string;
  }): Promise<boolean> => {
    const res = await apiClient.disputeLead(payload);
    if (res.ok) {
      showToast(
        'success',
        'Dispute submitted',
        'Your dispute is queued for QA verification and replacement.'
      );
      await loadData();
      return true;
    }
    showToast('error', 'Error', res.error ?? 'Failed to submit dispute.');
    return false;
  };

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leads.filter((lead) => {
      if (selectedCampaignId !== 'ALL' && lead.campaignId !== selectedCampaignId) return false;
      if (statusFilter !== 'ALL' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.businessName.toLowerCase().includes(q) ||
        lead.contactName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.location.toLowerCase().includes(q)
      );
    });
  }, [leads, selectedCampaignId, statusFilter, searchTerm]);

  if (loading) return <LoadingSpinner label="Loading campaigns and verified Lead Vault..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Campaigns &amp; Lead Vault
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Request 20 verified local prospects, review AI qualification notes, and export accepted
            leads.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            disabled={filteredLeads.length === 0}
            onClick={() => exportLeadsToCsv(filteredLeads, 'caaar-verified-leads')}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export CSV ({filteredLeads.length})
          </Button>
          <Button
            variant="primary"
            onClick={() => setWizardOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            New 20-Lead Request
          </Button>
        </div>
      </div>

      {/* Campaigns Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Your Lead Campaigns ({campaigns.length})</h2>
        {campaigns.length === 0 ? (
          <EmptyState
            icon={<Target className="h-6 w-6" />}
            title="No campaigns created yet"
            description="Launch your first campaign to request 20 AI-researched and verified prospective customers in your service area."
            action={
              <Button onClick={() => setWizardOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
                Request 20 Verified Leads
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((camp) => {
              const meta = CAMPAIGN_STATUS_META[camp.status] ?? {
                label: camp.status,
                tone: 'neutral' as const,
              };
              const isSelected = selectedCampaignId === camp.campaignId;
              return (
                <Card
                  key={camp.campaignId}
                  padding="md"
                  className={`cursor-pointer transition-all ${
                    isSelected ? 'border-blue-600 ring-1 ring-blue-600' : 'hover:border-slate-300'
                  }`}
                >
                  <div
                    onClick={() =>
                      setSelectedCampaignId(isSelected ? 'ALL' : camp.campaignId)
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">{camp.title}</h3>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {camp.industry} • {camp.serviceArea} ({camp.radiusKm} km)
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs font-medium text-slate-700">
                      <span>
                        Delivered: <strong>{camp.deliveredCount}</strong> / {camp.requestedLeads}
                      </span>
                      <span>
                        Accepted: <strong className="text-emerald-700">{camp.acceptedCount}</strong>
                      </span>
                    </div>
                    {camp.replacementNeeded > 0 && (
                      <p className="mt-1 text-xs font-semibold text-amber-700">
                        {camp.replacementNeeded} free replacement(s) queued
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-slate-400">
                      Target delivery: {formatDate(camp.targetDeliveryDate)} • Click to filter leads
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Lead Vault Section */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search business, contact, email, or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="hidden h-4 w-4 text-slate-400 sm:block" />
            <select
              aria-label="Filter by campaign"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="ALL">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.campaignId} value={c.campaignId}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by lead status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="ALL">All Delivered Statuses</option>
              <option value="DELIVERED">Awaiting Review</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="DISPUTED">Disputed</option>
              <option value="REPLACED_CREDITED">Credited / Replaced</option>
            </select>
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="No delivered leads match your filters"
            description="Once our AI & QA team releases verified prospects for your campaign, they will appear here."
          />
        ) : (
          <div className="space-y-4">
            {filteredLeads.map((lead) => (
              <LeadCard
                key={lead.leadId}
                lead={lead}
                onAccept={handleAcceptLead}
                onOpenDispute={setDisputeTarget}
                busyLeadId={busyLeadId}
              />
            ))}
          </div>
        )}
      </section>

      {/* Campaign Request Wizard Modal */}
      <Modal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Request Verified Prospective Customers"
        subtitle="Specify your service area, Ideal Customer Profile, and billing preference."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateCampaign} className="space-y-4">
          <Select
            label="Select Package / Billing Model"
            value={packageId}
            onChange={(e) => handlePackageChange(e.target.value)}
            options={packages.map((p) => ({
              value: p.packageId,
              label:
                p.billingType === 'PER_LEAD'
                  ? `${p.name} — ${formatCurrency(p.unitPrice, p.currency)} / accepted lead`
                  : `${p.name} — ${formatCurrency(p.monthlyPrice, p.currency)} / month`,
            }))}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Campaign Name"
              placeholder="e.g., Austin Commercial Property Managers"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              label="Target Industry / Niche"
              placeholder="e.g., Dental Clinics, Commercial Roofing"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Target Service Area (City / State / ZIP)"
                placeholder="e.g., Greater Austin, TX"
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                required
              />
            </div>
            <Input
              label="Radius (km)"
              type="number"
              min={1}
              max={500}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              required
            />
          </div>

          <Input
            label="Number of Prospective Customers Requested"
            type="number"
            min={1}
            max={200}
            value={requestedLeads}
            onChange={(e) => setRequestedLeads(Number(e.target.value))}
            helperText="Standard validation batch is 20 prospective customers."
            required
          />

          <Textarea
            label="Ideal Customer Profile (ICP) & Qualification Rules"
            placeholder="Describe who makes a genuine prospect (e.g., independent businesses with 5+ staff, active website, decision maker email or phone, excluding franchises)..."
            value={icpCriteria}
            onChange={(e) => setIcpCriteria(e.target.value)}
            rows={3}
            required
          />

          <Textarea
            label="Exclusion List (Optional)"
            placeholder="Comma-separated company names or domains to exclude (existing clients, competitors)..."
            value={exclusionList}
            onChange={(e) => setExclusionList(e.target.value)}
            rows={2}
          />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setWizardOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Submit Lead Request
            </Button>
          </div>
        </form>
      </Modal>

      <DisputeLeadModal
        lead={disputeTarget}
        onClose={() => setDisputeTarget(null)}
        onSubmitDispute={handleSubmitDispute}
      />
    </div>
  );
};
