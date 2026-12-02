import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  LifeBuoy,
  PauseCircle,
  PlayCircle,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import {
  INVOICE_STATUS_META,
  buildSocialShareUrl,
  formatCurrency,
  formatDate,
} from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import type { Invoice, Referral, Subscription, SupportTicket } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  LoadingSpinner,
  Modal,
  Textarea,
} from '../../components/ui/CommonUI';

function safeDriveLink(raw: string): string | null {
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

// ---------------- BILLING & SUBSCRIPTION PAGE ----------------
export const BillingAndSubscriptionPage: React.FC = () => {
  const { showToast, confirmAction } = useToast();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [submittingPayment, setSubmittingPayment] = useState<boolean>(false);
  const [updatingSub, setUpdatingSub] = useState<boolean>(false);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiClient.getCustomerInvoices();
    if (res.ok && res.data) {
      setInvoices(res.data.invoices);
      setSubscription(res.data.subscription);
    } else {
      setError(res.error ?? 'Failed to load billing records.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const handleSubAction = async (action: 'PAUSE' | 'RESUME' | 'CANCEL') => {
    if (!subscription) return;
    const confirmed = await confirmAction({
      title: `${action === 'PAUSE' ? 'Pause' : action === 'RESUME' ? 'Resume' : 'Cancel'} Monthly Package`,
      message:
        action === 'CANCEL'
          ? 'Cancelling stops future automatic cycle renewals while preserving access to already delivered leads.'
          : action === 'PAUSE'
          ? 'Pausing suspends new monthly lead deliveries until you resume.'
          : 'Resuming reactivates your monthly lead delivery quota.',
      confirmLabel: `Confirm ${action.toLowerCase()}`,
      tone: action === 'CANCEL' ? 'danger' : 'primary',
    });
    if (!confirmed) return;

    setUpdatingSub(true);
    const res = await apiClient.updateSubscriptionStatus({
      subscriptionId: subscription.subscriptionId,
      action,
    });
    setUpdatingSub(false);
    if (res.ok && res.data) {
      setSubscription(res.data.subscription);
      showToast('success', 'Subscription updated', `Status: ${res.data.subscription.status}`);
    } else {
      showToast('error', 'Update failed', res.error ?? 'Unable to update subscription.');
    }
  };

  const handleSubmitPaymentRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    if (paymentReference.trim().length < 4) {
      showToast('error', 'Invalid reference', 'Enter your transfer or payment transaction ID.');
      return;
    }
    setSubmittingPayment(true);
    const res = await apiClient.submitPaymentReference({
      invoiceId: paymentModalInvoice.invoiceId,
      paymentReference: paymentReference.trim(),
    });
    setSubmittingPayment(false);

    if (res.ok) {
      showToast(
        'success',
        'Payment reference recorded',
        'Admin will verify and mark the invoice Paid shortly.'
      );
      setPaymentModalInvoice(null);
      setPaymentReference('');
      await loadBilling();
    } else {
      showToast('error', 'Failed', res.error ?? 'Could not record payment reference.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading invoices and subscription status..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadBilling} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Billing &amp; Monthly Subscriptions
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Deterministic invoices calculated from accepted leads, credits, and referral discounts.
        </p>
      </div>

      {/* Subscription Management Card */}
      <Card padding="lg">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Monthly Package Subscription
            </p>
            {subscription ? (
              <>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    {subscription.packageName || subscription.packageId}
                  </h2>
                  <Badge
                    tone={
                      subscription.status === 'ACTIVE'
                        ? 'success'
                        : subscription.status === 'PAUSED'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {subscription.status}
                  </Badge>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">
                  Cycle: {formatDate(subscription.cycleStartDate)} –{' '}
                  {formatDate(subscription.cycleEndDate)} • Delivered:{' '}
                  <strong>{subscription.leadsDeliveredThisCycle}</strong> /{' '}
                  {subscription.monthlyQuota} leads ({subscription.leadsAcceptedThisCycle} accepted)
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                You are currently operating on Pay-Per-Accepted-Lead billing (no active monthly
                retainer).
              </p>
            )}
          </div>

          {subscription && (
            <div className="flex flex-wrap gap-2">
              {subscription.status === 'ACTIVE' && (
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={updatingSub}
                  onClick={() => handleSubAction('PAUSE')}
                  leftIcon={<PauseCircle className="h-4 w-4" />}
                >
                  Pause
                </Button>
              )}
              {subscription.status === 'PAUSED' && (
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={updatingSub}
                  onClick={() => handleSubAction('RESUME')}
                  leftIcon={<PlayCircle className="h-4 w-4" />}
                >
                  Resume
                </Button>
              )}
              {subscription.status !== 'CANCELLED' && (
                <Button
                  variant="danger"
                  size="sm"
                  isLoading={updatingSub}
                  onClick={() => handleSubAction('CANCEL')}
                  leftIcon={<XCircle className="h-4 w-4" />}
                >
                  Cancel
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Invoices List */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Invoices &amp; Statements</h2>
        {invoices.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No invoices generated yet"
            description="Invoices appear here after accepted leads or monthly package cycles are billed."
          />
        ) : (
          <div className="space-y-3">
            {invoices.map((inv) => {
              const meta = INVOICE_STATUS_META[inv.status] ?? {
                label: inv.status,
                tone: 'neutral' as const,
              };
              const pdfHref = safeDriveLink(inv.driveFileUrl);
              return (
                <Card key={inv.invoiceId} padding="md">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <span className="text-xs text-slate-500">
                          Due {formatDate(inv.dueDate)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {inv.billableLeadsCount} billable unit(s) ×{' '}
                        {formatCurrency(inv.unitRate, inv.currency)} • Subtotal:{' '}
                        {formatCurrency(inv.subtotal, inv.currency)} • Credits:{' '}
                        {formatCurrency(inv.creditsApplied, inv.currency)} • Referral Discount:{' '}
                        {formatCurrency(inv.referralDiscount, inv.currency)}
                      </p>
                      {inv.paymentReference && (
                        <p className="mt-1 text-xs font-medium text-blue-800">
                          Submitted Payment Ref: {inv.paymentReference}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                        {formatCurrency(inv.totalAmount, inv.currency)}
                      </span>
                      {pdfHref && (
                        <a
                          href={pdfHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          PDF
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {inv.status === 'ISSUED' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setPaymentModalInvoice(inv);
                            setPaymentReference(inv.paymentReference || '');
                          }}
                          leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                        >
                          Submit Payment Ref
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(paymentModalInvoice)}
        onClose={() => setPaymentModalInvoice(null)}
        title="Submit Payment Reference"
        subtitle={
          paymentModalInvoice
            ? `Invoice ${paymentModalInvoice.invoiceNumber} — ${formatCurrency(
                paymentModalInvoice.totalAmount,
                paymentModalInvoice.currency
              )}`
            : undefined
        }
      >
        <form onSubmit={handleSubmitPaymentRef} className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Enter your bank wire, ACH, or external payment transaction reference so our billing team
            can confirm and mark your invoice Paid.
          </p>
          <Input
            label="Payment / Transfer Reference ID"
            placeholder="e.g., ACH-9482018 or WIRE-2025-04"
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            required
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaymentModalInvoice(null)}
              disabled={submittingPayment}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submittingPayment}>
              Record Payment Reference
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ---------------- REFERRAL, PROFILE & SUPPORT PAGE ----------------
export const ReferralAndProfilePage: React.FC = () => {
  const { user, updateLocalUser } = useAuth();
  const { showToast } = useToast();

  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [rewardAmount, setRewardAmount] = useState<number>(50);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Profile form
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [companyName, setCompanyName] = useState(user?.companyName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [serviceAreaDefault, setServiceAreaDefault] = useState(user?.serviceAreaDefault ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Support ticket form
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [sendingTicket, setSendingTicket] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiClient.getProfileAndReferrals();
    if (res.ok && res.data) {
      setReferrals(res.data.referrals);
      setTickets(res.data.tickets);
      setRewardAmount(res.data.referralRewardAmount);
      const u = res.data.user;
      setFullName(u.fullName);
      setCompanyName(u.companyName);
      setPhone(u.phone);
      setServiceAreaDefault(u.serviceAreaDefault);
      updateLocalUser(u);
    } else {
      setError(res.error ?? 'Failed to load profile.');
    }
    setLoading(false);
  }, [updateLocalUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const referralLink =
    typeof window !== 'undefined' && user?.referralCode
      ? `${window.location.origin}${window.location.pathname}#/register?ref=${user.referralCode}`
      : '';

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      showToast('success', 'Referral link copied', 'Share it with fellow business owners.');
    } catch {
      showToast('info', 'Referral Link', referralLink);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await apiClient.updateProfile({
      fullName: fullName.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      serviceAreaDefault: serviceAreaDefault.trim(),
    });
    setSavingProfile(false);
    if (res.ok && res.data) {
      updateLocalUser(res.data.user);
      showToast('success', 'Profile saved', 'Your account details are up to date.');
    } else {
      showToast('error', 'Save failed', res.error ?? 'Could not save profile.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketMessage.trim().length < 10) {
      showToast('error', 'Validation', 'Enter a subject and message (min 10 chars).');
      return;
    }
    setSendingTicket(true);
    const res = await apiClient.createSupportTicket({
      subject: ticketSubject.trim(),
      message: ticketMessage.trim(),
    });
    setSendingTicket(false);
    if (res.ok) {
      setTicketSubject('');
      setTicketMessage('');
      showToast('success', 'Ticket created', 'Support will reply shortly.');
      await loadData();
    } else {
      showToast('error', 'Failed', res.error ?? 'Could not submit support ticket.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading referrals and account profile..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ErrorBanner message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
        Referrals, Profile &amp; Support
      </h1>

      {/* Referral Program Card */}
      <Card padding="lg" className="border-blue-200 bg-gradient-to-r from-blue-50/70 to-white">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <Badge tone="info">
              <Gift className="h-3.5 w-3.5" />
              Partner Referral Program
            </Badge>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Earn {formatCurrency(rewardAmount)} Invoice Credit Per Qualified Referral
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Invite other businesses to try a 20-lead verified batch. When they accept their first
              batch, you earn a deterministic credit applied to your next invoice.
            </p>
          </div>
          <div className="w-full max-w-md space-y-2">
            <p className="text-xs font-bold text-slate-700 uppercase">
              Your Referral Code: <span className="font-mono">{user?.referralCode}</span>
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={referralLink}
                aria-label="Your unique referral link"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-700"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={handleCopyReferral}
                leftIcon={<Copy className="h-3.5 w-3.5" />}
              >
                Copy
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {(['whatsapp', 'linkedin', 'x', 'facebook'] as const).map((platform) => (
                <a
                  key={platform}
                  href={buildSocialShareUrl(
                    platform,
                    referralLink,
                    'Request 20 verified local prospective customers:'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 capitalize hover:bg-slate-50"
                >
                  Share on {platform === 'x' ? 'X' : platform}
                </a>
              ))}
            </div>
          </div>
        </div>

        {referrals.length > 0 && (
          <div className="mt-6 border-t border-blue-100 pt-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase">
              Your Referrals ({referrals.length})
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {referrals.map((r) => (
                <div
                  key={r.referralId}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {r.referredCompany || r.referredUserId}
                    </p>
                    <p className="text-slate-500">{formatDate(r.createdAt)}</p>
                  </div>
                  <Badge tone={r.status === 'CREDITED' ? 'success' : 'info'}>{r.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Profile & Support Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg">
          <h2 className="text-lg font-bold text-slate-900">Account Profile</h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label="Company Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
            <Input
              label="Business Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <Input
              label="Default Service Area"
              value={serviceAreaDefault}
              onChange={(e) => setServiceAreaDefault(e.target.value)}
              required
            />
            <Button
              type="submit"
              isLoading={savingProfile}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Changes
            </Button>
          </form>
        </Card>

        <Card padding="lg" className="space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <LifeBuoy className="h-5 w-5 text-blue-700" />
              Customer Support Tickets
            </h2>
            <form onSubmit={handleCreateTicket} className="mt-4 space-y-3">
              <Input
                label="Subject"
                placeholder="e.g., Update exclusion list or billing question"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                required
              />
              <Textarea
                label="Message"
                rows={3}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                required
              />
              <Button
                type="submit"
                size="sm"
                isLoading={sendingTicket}
                leftIcon={<Send className="h-3.5 w-3.5" />}
              >
                Open Support Ticket
              </Button>
            </form>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase">Your Recent Tickets</h3>
            <div className="mt-3 space-y-2.5">
              {tickets.length === 0 ? (
                <p className="text-xs text-slate-500">No support tickets submitted.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.ticketId} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{t.subject}</span>
                      <Badge tone={t.status === 'RESOLVED' ? 'success' : 'warning'}>
                        {t.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-slate-600">{t.message}</p>
                    {t.adminReply && (
                      <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-50 p-2 text-emerald-900">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          <strong>Admin Reply:</strong> {t.adminReply}
                        </span>
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
