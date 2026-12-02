import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  DollarSign,
  LifeBuoy,
  RefreshCw,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CAMPAIGN_STATUS_META,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../config/appConfig';
import { apiClient } from '../../services/apiClient';
import type { AdminDashboardData } from '../../types';
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  LoadingSpinner,
  StatCard,
} from '../../components/ui/CommonUI';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiClient.getAdminDashboard();
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error ?? 'Failed to load admin overview.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading Admin Command Centre..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadDashboard} />
      </div>
    );
  }
  if (!data) return null;

  const { kpis, recentCampaigns, recentAuditLogs, growthMetrics } = data;

  const activationPct =
    growthMetrics.totalRegisteredClients > 0
      ? Math.round(
          (growthMetrics.clientsWithCampaigns / growthMetrics.totalRegisteredClients) * 100
        )
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge tone="info">Administrator Command Centre</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Business Operations &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live metrics computed deterministically from Google Sheets operational tables.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
          <Link to="/admin/operations">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Lead Ops &amp; QA Queue
            </Button>
          </Link>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Clients"
          value={kpis.totalCustomers}
          sublabel={`${kpis.activeCampaigns} active campaign(s)`}
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="QA & Disputes Queue"
          value={kpis.pendingQaLeads}
          sublabel={`${kpis.openDisputes} open dispute(s)`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={kpis.openDisputes > 0 || kpis.pendingQaLeads > 0 ? 'amber' : 'default'}
        />
        <StatCard
          label="Lead Acceptance Rate"
          value={`${kpis.acceptanceRatePct.toFixed(1)}%`}
          sublabel={`${kpis.acceptedLeadsTotal} accepted / ${kpis.deliveredLeadsTotal} delivered`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Net Operating Margin"
          value={formatCurrency(kpis.netOperatingMargin)}
          sublabel={`Paid: ${formatCurrency(kpis.grossRevenuePaid)} | Exp: ${formatCurrency(kpis.totalExpenses)}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone={kpis.netOperatingMargin >= 0 ? 'emerald' : 'rose'}
        />
      </div>

      {/* Deterministic P&L + Growth Experiments */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card padding="lg" className="lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <BarChart3 className="h-5 w-5 text-blue-700" />
              Deterministic Revenue &amp; Expense Summary
            </h2>
            <Link to="/admin/clients" className="text-xs font-semibold text-blue-700 hover:underline">
              Manage Billing
            </Link>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <dt className="text-xs text-slate-500">Paid Revenue</dt>
              <dd className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(kpis.grossRevenuePaid)}
              </dd>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-3.5">
              <dt className="text-xs text-amber-800">Unpaid / Pending Invoices</dt>
              <dd className="mt-1 text-xl font-bold text-amber-900 tabular-nums">
                {formatCurrency(kpis.pendingInvoicesAmount)}
              </dd>
            </div>
            <div className="rounded-xl bg-rose-50/60 p-3.5">
              <dt className="text-xs text-rose-800">Recorded Expenses</dt>
              <dd className="mt-1 text-xl font-bold text-rose-900 tabular-nums">
                {formatCurrency(kpis.totalExpenses)}
              </dd>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3.5">
              <dt className="text-xs text-emerald-800">Dispute Rate</dt>
              <dd className="mt-1 text-xl font-bold text-emerald-900 tabular-nums">
                {kpis.disputeRatePct.toFixed(1)}%
              </dd>
            </div>
          </dl>
        </Card>

        <Card padding="lg" className="lg:col-span-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            60–90 Day Growth Experiment Tracker
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Empirical conversion and retention checkpoints (zero fabricated projections).
          </p>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">1. Client Activation Rate</p>
                <p className="text-xs text-slate-500">
                  {growthMetrics.clientsWithCampaigns} of {growthMetrics.totalRegisteredClients}{' '}
                  registered clients requested a batch
                </p>
              </div>
              <Badge tone={activationPct >= 50 ? 'success' : 'info'}>{activationPct}%</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">2. Quality Benchmark (&ge;85% Target)</p>
                <p className="text-xs text-slate-500">Accepted vs. delivered leads ratio</p>
              </div>
              <Badge tone={kpis.acceptanceRatePct >= 85 ? 'success' : 'warning'}>
                {kpis.acceptanceRatePct.toFixed(1)}%
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">
                  3. Repeat / Monthly Retention &amp; Referrals
                </p>
                <p className="text-xs text-slate-500">
                  {growthMetrics.repeatOrMonthlyClients} repeat/monthly clients •{' '}
                  {growthMetrics.qualifiedReferrals} qualified referrals
                </p>
              </div>
              <Badge tone="neutral">{kpis.openSupportTickets} open tickets</Badge>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Campaigns & Audit Trail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card padding="md" className="lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Activity className="h-4 w-4 text-blue-700" />
              Recent Client Campaigns
            </h2>
            <Link
              to="/admin/operations"
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Open Queue
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {recentCampaigns.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No campaigns submitted yet.</p>
            ) : (
              recentCampaigns.slice(0, 6).map((c) => {
                const meta = CAMPAIGN_STATUS_META[c.status] ?? {
                  label: c.status,
                  tone: 'neutral' as const,
                };
                return (
                  <div
                    key={c.campaignId}
                    className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{c.title}</span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {c.customerCompany || c.customerId} • {c.serviceArea} • Requested:{' '}
                        {c.requestedLeads}
                      </p>
                    </div>
                    <div className="text-xs text-slate-600 sm:text-right">
                      <p className="font-semibold">
                        {c.deliveredCount} del / {c.acceptedCount} acc
                      </p>
                      <p className="text-slate-400">Due {formatDate(c.targetDeliveryDate)}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Shield className="h-4 w-4 text-slate-700" />
              Latest Audit Events
            </h2>
            <Link
              to="/admin/system"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Full System &amp; Audit
            </Link>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {recentAuditLogs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No audit events recorded.</p>
            ) : (
              recentAuditLogs.slice(0, 7).map((log) => (
                <div key={log.logId} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-800">{log.action}</span>
                    <Badge
                      tone={
                        log.status === 'SUCCESS'
                          ? 'success'
                          : log.status === 'DENIED'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {log.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-slate-500">
                    {log.actorRole} ({log.actorUserId}) • {log.targetType} {log.targetId}
                  </p>
                  <p className="text-[10px] text-slate-400">{formatDateTime(log.timestamp)}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
