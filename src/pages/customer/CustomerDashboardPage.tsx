import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Plus,
  RefreshCw,
  Target,
} from 'lucide-react';
import {
  CAMPAIGN_STATUS_META,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import type { CustomerDashboardData, DisputeReasonCode, Lead } from '../../types';
import { DisputeLeadModal, LeadCard } from '../../components/leads/LeadCardAndModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  StatCard,
} from '../../components/ui/CommonUI';

export const CustomerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [busyLeadId, setBusyLeadId] = useState<string | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<Lead | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiClient.getCustomerDashboard();
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error ?? 'Failed to load dashboard.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleAcceptLead = async (leadId: string) => {
    setBusyLeadId(leadId);
    const res = await apiClient.acceptLead(leadId);
    setBusyLeadId(null);
    if (res.ok) {
      showToast('success', 'Lead accepted', 'Marked as accepted in your Lead Vault.');
      await loadDashboard();
    } else {
      showToast('error', 'Action failed', res.error ?? 'Could not accept lead.');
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
        'Our QA team will review your dispute and queue a replacement if approved.'
      );
      await loadDashboard();
      return true;
    }
    showToast('error', 'Dispute failed', res.error ?? 'Unable to submit dispute.');
    return false;
  };

  if (loading) return <LoadingSpinner label="Loading your acquisition dashboard..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadDashboard} />
      </div>
    );
  }
  if (!data) return null;

  const { kpis, campaigns, recentLeads, activeSubscription, notifications } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user?.companyName} • Default Territory: {user?.serviceAreaDefault || 'Not specified'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          <Link to="/campaigns">
            <Button variant="primary" size="md" leftIcon={<Plus className="h-4 w-4" />}>
              Request 20 Leads
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Campaigns"
          value={kpis.activeCampaigns}
          sublabel={`${kpis.requestedLeadsTotal} total leads requested`}
          icon={<Target className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Accepted Leads"
          value={kpis.acceptedLeadsTotal}
          sublabel={`${kpis.deliveredLeadsTotal} delivered so far`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Pending Your Review"
          value={kpis.pendingReviewCount}
          sublabel={`${kpis.replacementQueueTotal} replacement(s) queued`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Balance Due"
          value={formatCurrency(kpis.outstandingBalance)}
          sublabel="Pay-per-accepted / cycle invoices"
          icon={<CreditCard className="h-5 w-5" />}
          tone={kpis.outstandingBalance > 0 ? 'rose' : 'default'}
        />
      </div>

      {/* Active Monthly Subscription Banner */}
      {activeSubscription && (
        <Card padding="md" className="border-blue-200 bg-blue-50/50">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone={activeSubscription.status === 'ACTIVE' ? 'success' : 'warning'}>
                  Monthly Package: {activeSubscription.status}
                </Badge>
                <span className="text-xs font-semibold text-slate-600">
                  Cycle ends {formatDate(activeSubscription.cycleEndDate)}
                </span>
              </div>
              <h2 className="mt-2 text-base font-bold text-slate-900">
                {activeSubscription.packageName || activeSubscription.packageId}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Delivered this cycle: {activeSubscription.leadsDeliveredThisCycle} /{' '}
                {activeSubscription.monthlyQuota} leads ({activeSubscription.leadsAcceptedThisCycle}{' '}
                accepted)
              </p>
            </div>
            <Link to="/billing">
              <Button variant="outline" size="sm">
                Manage Subscription
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Campaigns & Notifications Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Your Campaigns</h2>
            <Link
              to="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Open Campaign &amp; Lead Vault
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {campaigns.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-6 w-6" />}
              title="No lead requests yet"
              description="Submit your first request for 20 genuine prospective customers in your service area."
              action={
                <Link to="/campaigns">
                  <Button leftIcon={<Plus className="h-4 w-4" />}>Create 20-Lead Request</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {campaigns.slice(0, 5).map((camp) => {
                const meta = CAMPAIGN_STATUS_META[camp.status] ?? {
                  label: camp.status,
                  tone: 'neutral' as const,
                };
                const pct = Math.min(
                  100,
                  Math.round((camp.acceptedCount / Math.max(1, camp.requestedLeads)) * 100)
                );
                return (
                  <Card key={camp.campaignId} padding="md">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{camp.title}</h3>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {camp.industry} • {camp.serviceArea} ({camp.radiusKm} km) •{' '}
                          {camp.billingModel === 'PER_LEAD' ? 'Pay-Per-Lead' : 'Monthly'}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                          {camp.acceptedCount} / {camp.requestedLeads} accepted
                        </p>
                        <p className="text-xs text-slate-500">
                          Target: {formatDate(camp.targetDeliveryDate)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-700 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Notifications Feed */}
        <div className="space-y-4 lg:col-span-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Bell className="h-4 w-4 text-blue-700" />
            Recent Updates
          </h2>
          <Card padding="none" className="divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                No updates yet. Notifications appear here when leads are delivered or invoices are
                ready.
              </p>
            ) : (
              notifications.slice(0, 6).map((item) => (
                <div
                  key={item.notificationId}
                  className={`p-4 text-xs ${item.isRead ? 'bg-white' : 'bg-blue-50/40'}`}
                >
                  <p className="font-bold text-slate-900">{item.title}</p>
                  <p className="mt-1 leading-relaxed text-slate-600">{item.message}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      {/* Recent Verified Leads Action Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Delivered Leads</h2>
          <Link to="/campaigns" className="text-xs font-semibold text-blue-700 hover:underline">
            View All &amp; Export CSV
          </Link>
        </div>

        {recentLeads.length === 0 ? (
          <Card padding="md" className="text-center text-sm text-slate-500">
            Delivered leads will appear here for your 72-hour verification and acceptance review.
          </Card>
        ) : (
          <div className="space-y-4">
            {recentLeads.slice(0, 5).map((lead) => (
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
      </div>

      <DisputeLeadModal
        lead={disputeTarget}
        onClose={() => setDisputeTarget(null)}
        onSubmitDispute={handleSubmitDispute}
      />
    </div>
  );
};
