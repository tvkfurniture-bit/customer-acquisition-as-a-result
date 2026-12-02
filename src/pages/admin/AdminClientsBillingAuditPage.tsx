import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  DollarSign,
  ExternalLink,
  FilePlus2,
  LifeBuoy,
  Play,
  Receipt,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  INVOICE_STATUS_META,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../config/appConfig';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import type {
  AuditLog,
  Campaign,
  Expense,
  ExpenseCategory,
  Invoice,
  Subscription,
  SupportTicket,
  SystemHealthData,
  SystemSetting,
  TicketStatus,
  User,
} from '../../types';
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

function safeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

// ---------------- ADMIN CLIENTS, BILLING & EXPENSES PAGE ----------------
export const AdminClientsAndBillingPage: React.FC = () => {
  const { showToast, confirmAction } = useToast();

  const [tab, setTab] = useState<'CLIENTS' | 'INVOICES' | 'SUBSCRIPTIONS' | 'EXPENSES'>('INVOICES');
  const [users, setUsers] = useState<User[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Generate Invoice Modal
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [referralDiscount, setReferralDiscount] = useState<number>(0);
  const [generatingInvoice, setGeneratingInvoice] = useState(false);

  // Record Expense Modal
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('DATA_RESEARCH');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState<number>(0);
  const [expDate, setExpDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [savingExpense, setSavingExpense] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const [billingRes, campRes] = await Promise.all([
      apiClient.getAdminClientsAndBilling(),
      apiClient.getAdminCampaigns(),
    ]);

    if (!billingRes.ok || !billingRes.data) {
      setError(billingRes.error ?? 'Failed to load clients and billing.');
      setLoading(false);
      return;
    }

    setUsers(billingRes.data.users);
    setInvoices(billingRes.data.invoices);
    setSubscriptions(billingRes.data.subscriptions);
    setExpenses(billingRes.data.expenses);

    const campList = campRes.ok && campRes.data ? campRes.data.campaigns : [];
    setCampaigns(campList);
    setSelectedCampaignId((prev) =>
      prev && campList.some((c) => c.campaignId === prev)
        ? prev
        : campList[0]?.campaignId ?? ''
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleUserStatus = async (target: User) => {
    const nextStatus = target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const ok = await confirmAction({
      title: `${nextStatus === 'SUSPENDED' ? 'Suspend' : 'Reactivate'} Client Account`,
      message: `Change ${target.companyName} (${target.email}) status to ${nextStatus}?`,
      confirmLabel: nextStatus === 'SUSPENDED' ? 'Suspend Account' : 'Reactivate',
      tone: nextStatus === 'SUSPENDED' ? 'danger' : 'primary',
    });
    if (!ok) return;

    const res = await apiClient.updateClientStatus({
      targetUserId: target.userId,
      status: nextStatus,
    });
    if (res.ok) {
      showToast('success', 'Account updated', `${target.companyName} is now ${nextStatus}.`);
      await loadData();
    } else {
      showToast('error', 'Failed', res.error ?? 'Could not update client.');
    }
  };

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaignId) return;
    setGeneratingInvoice(true);
    const res = await apiClient.generateInvoice({
      campaignId: selectedCampaignId,
      referralDiscount: Math.max(0, Number(referralDiscount) || 0),
    });
    setGeneratingInvoice(false);

    if (res.ok && res.data) {
      showToast(
        'success',
        'Invoice generated',
        `Issued ${res.data.invoice.invoiceNumber} for ${formatCurrency(
          res.data.invoice.totalAmount,
          res.data.invoice.currency
        )}.`
      );
      setInvoiceModalOpen(false);
      setReferralDiscount(0);
      await loadData();
    } else {
      showToast('error', 'Invoice failed', res.error ?? 'Could not generate invoice.');
    }
  };

  const handleVerifyPayment = async (inv: Invoice, action: 'PAID' | 'VOID') => {
    const ok = await confirmAction({
      title: action === 'PAID' ? 'Confirm Payment Received' : 'Void Invoice',
      message: `Mark invoice ${inv.invoiceNumber} (${formatCurrency(
        inv.totalAmount,
        inv.currency
      )}) as ${action}?`,
      confirmLabel: action === 'PAID' ? 'Confirm Paid' : 'Void Invoice',
      tone: action === 'VOID' ? 'danger' : 'primary',
    });
    if (!ok) return;

    const res = await apiClient.verifyPayment({ invoiceId: inv.invoiceId, action });
    if (res.ok) {
      showToast('success', 'Invoice updated', `${inv.invoiceNumber} marked ${action}.`);
      await loadData();
    } else {
      showToast('error', 'Error', res.error ?? 'Could not update invoice.');
    }
  };

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (expDesc.trim().length < 3 || Number(expAmount) <= 0) {
      showToast('error', 'Invalid expense', 'Provide a description and positive amount.');
      return;
    }
    setSavingExpense(true);
    const res = await apiClient.recordExpense({
      category: expCategory,
      description: expDesc.trim(),
      amount: Number(expAmount),
      expenseDate: expDate,
    });
    setSavingExpense(false);

    if (res.ok) {
      showToast('success', 'Expense recorded', 'Added to deterministic P&L ledger.');
      setExpenseModalOpen(false);
      setExpDesc('');
      setExpAmount(0);
      await loadData();
    } else {
      showToast('error', 'Error', res.error ?? 'Could not record expense.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading clients, invoices, and expenses..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Clients, Billing &amp; Expense Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage client accounts, issue deterministic Drive PDF invoices, verify payments, and
            log operating expenses.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpenseModalOpen(true)}
            leftIcon={<Receipt className="h-4 w-4" />}
          >
            Record Expense
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={campaigns.length === 0}
            onClick={() => setInvoiceModalOpen(true)}
            leftIcon={<FilePlus2 className="h-4 w-4" />}
          >
            Generate Invoice
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'INVOICES', label: `Invoices (${invoices.length})` },
            { id: 'CLIENTS', label: `Clients (${users.filter((u) => u.role === 'CUSTOMER').length})` },
            { id: 'SUBSCRIPTIONS', label: `Monthly Subs (${subscriptions.length})` },
            { id: 'EXPENSES', label: `Expenses (${expenses.length})` },
          ] as const
        ).map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={tab === t.id ? 'primary' : 'outline'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {/* INVOICES */}
      {tab === 'INVOICES' && (
        <div className="space-y-3">
          {invoices.length === 0 ? (
            <EmptyState
              icon={<DollarSign className="h-6 w-6" />}
              title="No invoices generated"
              description="Generate a deterministic invoice from any campaign with accepted leads or a monthly package."
            />
          ) : (
            invoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] ?? {
                label: inv.status,
                tone: 'neutral' as const,
              };
              const pdfHref = safeExternalUrl(inv.driveFileUrl);
              return (
                <Card key={inv.invoiceId} padding="md">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <span className="text-xs font-semibold text-slate-700">
                          {inv.customerCompany || inv.customerId}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {inv.billableLeadsCount} unit(s) × {formatCurrency(inv.unitRate, inv.currency)}{' '}
                        • Credits: {formatCurrency(inv.creditsApplied, inv.currency)} • Ref Disc:{' '}
                        {formatCurrency(inv.referralDiscount, inv.currency)} • Due:{' '}
                        {formatDate(inv.dueDate)}
                      </p>
                      {inv.paymentReference && (
                        <p className="mt-1 text-xs font-semibold text-blue-800">
                          Client Payment Ref: {inv.paymentReference}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-2 text-lg font-extrabold text-slate-900 tabular-nums">
                        {formatCurrency(inv.totalAmount, inv.currency)}
                      </span>
                      {pdfHref && (
                        <a
                          href={pdfHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Drive PDF
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {(inv.status === 'ISSUED' || inv.status === 'PAYMENT_SUBMITTED') && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => void handleVerifyPayment(inv, 'PAID')}
                            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          >
                            Mark Paid
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleVerifyPayment(inv, 'VOID')}
                            leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          >
                            Void
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* CLIENTS */}
      {tab === 'CLIENTS' && (
        <div className="space-y-3">
          {users.filter((u) => u.role === 'CUSTOMER').length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No registered clients yet"
              description="Clients appear here as soon as businesses register on the platform."
            />
          ) : (
            users
              .filter((u) => u.role === 'CUSTOMER')
              .map((client) => (
                <Card key={client.userId} padding="md">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {client.companyName}
                        </span>
                        <Badge tone={client.status === 'ACTIVE' ? 'success' : 'danger'}>
                          {client.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {client.fullName} • {client.email} • {client.phone} • Area:{' '}
                        {client.serviceAreaDefault}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Ref Code: {client.referralCode} • Joined {formatDate(client.createdAt)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={client.status === 'ACTIVE' ? 'outline' : 'primary'}
                      onClick={() => void handleToggleUserStatus(client)}
                    >
                      {client.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </Button>
                  </div>
                </Card>
              ))
          )}
        </div>
      )}

      {/* SUBSCRIPTIONS */}
      {tab === 'SUBSCRIPTIONS' && (
        <div className="space-y-3">
          {subscriptions.length === 0 ? (
            <Card padding="md" className="text-center text-sm text-slate-500">
              No monthly package subscriptions active yet.
            </Card>
          ) : (
            subscriptions.map((sub) => (
              <Card key={sub.subscriptionId} padding="md">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {sub.customerCompany || sub.customerId}
                      </span>
                      <Badge tone={sub.status === 'ACTIVE' ? 'success' : 'warning'}>
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {sub.packageName || sub.packageId} • Cycle:{' '}
                      {formatDate(sub.cycleStartDate)} – {formatDate(sub.cycleEndDate)}
                    </p>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">
                    {sub.leadsDeliveredThisCycle} / {sub.monthlyQuota} delivered (
                    {sub.leadsAcceptedThisCycle} accepted)
                  </p>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* EXPENSES */}
      {tab === 'EXPENSES' && (
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <Card padding="md" className="text-center text-sm text-slate-500">
              No operating expenses logged yet.
            </Card>
          ) : (
            expenses.map((exp) => (
              <Card key={exp.expenseId} padding="sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{exp.category}</Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        {exp.description}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Date: {formatDate(exp.expenseDate)}
                    </p>
                  </div>
                  <span className="text-base font-bold text-rose-700 tabular-nums">
                    -{formatCurrency(exp.amount, exp.currency)}
                  </span>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Generate Invoice Modal */}
      <Modal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        title="Generate Deterministic Invoice"
        subtitle="Calculates unbilled accepted leads or monthly package fee minus approved credits."
      >
        <form onSubmit={handleGenerateInvoice} className="space-y-4">
          <Select
            label="Select Campaign"
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            options={campaigns.map((c) => ({
              value: c.campaignId,
              label: `${c.title} (${c.customerCompany || c.customerId}) — ${c.acceptedCount} accepted`,
            }))}
            required
          />
          <Input
            label="Referral / Promotional Discount (USD)"
            type="number"
            min={0}
            step={1}
            value={referralDiscount}
            onChange={(e) => setReferralDiscount(Number(e.target.value))}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setInvoiceModalOpen(false)}
              disabled={generatingInvoice}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={generatingInvoice}>
              Issue Invoice &amp; PDF
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Expense Modal */}
      <Modal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        title="Record Business Expense"
      >
        <form onSubmit={handleRecordExpense} className="space-y-4">
          <Select
            label="Expense Category"
            value={expCategory}
            onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
            options={[
              { value: 'DATA_RESEARCH', label: 'Data Research' },
              { value: 'OPERATIONS', label: 'Operations' },
              { value: 'MARKETING', label: 'Marketing' },
              { value: 'REFERRAL_PAYOUT', label: 'Referral Payout' },
              { value: 'OTHER', label: 'Other' },
            ]}
          />
          <Input
            label="Description"
            placeholder="e.g., Contractor QA review hours"
            value={expDesc}
            onChange={(e) => setExpDesc(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Amount (USD)"
              type="number"
              min={0.01}
              step={0.01}
              value={expAmount}
              onChange={(e) => setExpAmount(Number(e.target.value))}
              required
            />
            <Input
              label="Date"
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              required
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setExpenseModalOpen(false)}
              disabled={savingExpense}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={savingExpense}>
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ---------------- ADMIN SYSTEM, TRIGGERS, TICKETS & AUDIT PAGE ----------------
export const AdminSystemAndAuditPage: React.FC = () => {
  const { showToast, confirmAction } = useToast();

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [health, setHealth] = useState<SystemHealthData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const [backingUp, setBackingUp] = useState(false);
  const [settingTriggers, setSettingTriggers] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [replyTarget, setReplyTarget] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<TicketStatus>('RESOLVED');
  const [sendingReply, setSendingReply] = useState(false);

  const loadSystem = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiClient.getAdminSystemAndAudit();
    if (res.ok && res.data) {
      setAuditLogs(res.data.auditLogs);
      setTickets(res.data.tickets);
      setSettings(res.data.settings);
      setHealth(res.data.health);
    } else {
      setError(res.error ?? 'Failed to load system status.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadSystem();
  }, [loadSystem]);

  const handleManualBackup = async () => {
    const ok = await confirmAction({
      title: 'Run Google Drive Spreadsheet Backup',
      message:
        'Create an immediate snapshot of the authoritative database in your Drive Backups folder?',
      confirmLabel: 'Run Backup Now',
    });
    if (!ok) return;
    setBackingUp(true);
    const res = await apiClient.triggerManualBackup();
    setBackingUp(false);
    if (res.ok && res.data) {
      showToast('success', 'Backup completed', `Saved ${res.data.backupFileName}`);
      await loadSystem();
    } else {
      showToast('error', 'Backup failed', res.error ?? 'Could not run backup.');
    }
  };

  const handleSetupTriggers = async () => {
    setSettingTriggers(true);
    const res = await apiClient.setupAutomationTriggers();
    setSettingTriggers(false);
    if (res.ok && res.data) {
      showToast('success', 'Triggers configured', res.data.message);
      await loadSystem();
    } else {
      showToast('error', 'Trigger setup failed', res.error ?? 'Could not configure triggers.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const res = await apiClient.updateSystemSettings({
      settings: settings.map((s) => ({
        settingKey: s.settingKey,
        settingValue: s.settingValue,
      })),
    });
    setSavingSettings(false);
    if (res.ok) {
      showToast('success', 'Settings saved', 'System configuration updated.');
      await loadSystem();
    } else {
      showToast('error', 'Error', res.error ?? 'Failed to update settings.');
    }
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget) return;
    setSendingReply(true);
    const res = await apiClient.replySupportTicket({
      ticketId: replyTarget.ticketId,
      status: replyStatus,
      adminReply: replyText.trim(),
    });
    setSendingReply(false);
    if (res.ok) {
      showToast('success', 'Ticket updated', `Marked ${replyStatus}.`);
      setReplyTarget(null);
      setReplyText('');
      await loadSystem();
    } else {
      showToast('error', 'Error', res.error ?? 'Could not update ticket.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading system health, triggers, and audit logs..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadSystem} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Automation Centre, Support &amp; Security Audit
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor free Google service quotas, manage scheduled Apps Script triggers, answer tickets,
          and inspect immutable audit logs.
        </p>
      </div>

      {/* System Health & Automation Controls */}
      {health && (
        <Card padding="lg">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Gmail Daily Quota Left</p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {health.remainingEmailQuota}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Gemini API Key</p>
                <div className="mt-1">
                  <Badge tone={health.geminiConfigured ? 'success' : 'warning'}>
                    {health.geminiConfigured ? 'Configured' : 'Fallback Mode'}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Scheduled Triggers</p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {health.activeTriggersCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Drive Backup</p>
                <p className="mt-1 text-xs font-semibold text-slate-800">
                  {health.lastBackupAt ? formatDateTime(health.lastBackupAt) : 'Not run yet'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                isLoading={settingTriggers}
                onClick={handleSetupTriggers}
                leftIcon={<Play className="h-3.5 w-3.5" />}
              >
                Install / Verify Triggers
              </Button>
              <Button
                variant="primary"
                size="sm"
                isLoading={backingUp}
                onClick={handleManualBackup}
                leftIcon={<DatabaseBackup className="h-3.5 w-3.5" />}
              >
                Backup Database Now
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Support Tickets & Settings Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card padding="lg" className="lg:col-span-7">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <LifeBuoy className="h-5 w-5 text-blue-700" />
            Support &amp; Contact Tickets ({tickets.length})
          </h2>
          <div className="mt-4 space-y-3">
            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500">No support tickets logged.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.ticketId} className="rounded-xl border border-slate-200 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {t.subject} — {t.name} ({t.email})
                    </span>
                    <Badge tone={t.status === 'RESOLVED' ? 'success' : 'warning'}>{t.status}</Badge>
                  </div>
                  <p className="mt-1.5 text-slate-600">{t.message}</p>
                  {t.adminReply && (
                    <p className="mt-1.5 rounded bg-slate-50 p-2 text-slate-700">
                      <strong>Reply:</strong> {t.adminReply}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(t.createdAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReplyTarget(t);
                        setReplyText(t.adminReply || '');
                        setReplyStatus(t.status);
                      }}
                    >
                      Reply / Update
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card padding="lg" className="lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Settings className="h-5 w-5 text-slate-700" />
            System Settings
          </h2>
          <form onSubmit={handleSaveSettings} className="mt-4 space-y-3">
            {settings.map((setting, idx) => (
              <Input
                key={setting.settingKey}
                label={setting.settingKey}
                helperText={setting.description}
                value={setting.settingValue}
                onChange={(e) => {
                  const val = e.target.value;
                  setSettings((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, settingValue: val } : item))
                  );
                }}
              />
            ))}
            <Button
              type="submit"
              size="sm"
              isLoading={savingSettings}
              leftIcon={<Save className="h-3.5 w-3.5" />}
            >
              Save Settings
            </Button>
          </form>
        </Card>
      </div>

      {/* Immutable Audit Log */}
      <Card padding="lg">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-blue-700" />
          Security &amp; Operations Audit Trail ({auditLogs.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.slice(0, 50).map((log) => (
                <tr key={log.logId} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    {log.actorRole} ({log.actorUserId})
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">{log.action}</td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    {log.targetType} {log.targetId}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge
                      tone={
                        log.status === 'SUCCESS'
                          ? 'success'
                          : log.status === 'DENIED'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {log.status === 'DENIED' && <ShieldAlert className="h-3 w-3" />}
                      {log.status}
                    </Badge>
                  </td>
                  <td className="max-w-xs truncate py-2.5 font-mono text-[11px] text-slate-500">
                    {log.metadataJson}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Support Reply Modal */}
      <Modal
        isOpen={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title="Reply to Support Ticket"
        subtitle={replyTarget ? `${replyTarget.ticketId} — ${replyTarget.subject}` : undefined}
      >
        <form onSubmit={handleReplyTicket} className="space-y-4">
          <Select
            label="Ticket Status"
            value={replyStatus}
            onChange={(e) => setReplyStatus(e.target.value as TicketStatus)}
            options={[
              { value: 'OPEN', label: 'Open' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'RESOLVED', label: 'Resolved' },
            ]}
          />
          <Textarea
            label="Admin Reply"
            rows={4}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            required
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReplyTarget(null)}
              disabled={sendingReply}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={sendingReply}>
              Save Reply
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
