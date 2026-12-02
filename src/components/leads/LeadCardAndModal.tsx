import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import {
  DISPUTE_REASON_LABELS,
  LEAD_STATUS_META,
  formatDateTime,
  getHoursRemaining,
} from '../../config/appConfig';
import { useToast } from '../../context/ToastContext';
import type { DisputeReasonCode, Lead } from '../../types';
import { Badge, Button, Card, Modal, Select, Textarea } from '../ui/CommonUI';

function safeExternalUrl(rawUrl: string): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface LeadCardProps {
  lead: Lead;
  onAccept: (leadId: string) => Promise<void>;
  onOpenDispute: (lead: Lead) => void;
  busyLeadId?: string | null;
}

export const LeadCard: React.FC<LeadCardProps> = ({
  lead,
  onAccept,
  onOpenDispute,
  busyLeadId,
}) => {
  const { showToast, confirmAction } = useToast();
  const statusMeta = LEAD_STATUS_META[lead.status] ?? {
    label: lead.status,
    tone: 'neutral' as const,
  };
  const hoursLeft = lead.status === 'DELIVERED' ? getHoursRemaining(lead.reviewDeadline) : null;
  const websiteHref = safeExternalUrl(lead.website);
  const isBusy = busyLeadId === lead.leadId;

  const scoreTone =
    lead.aiScore >= 80
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : lead.aiScore >= 60
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';

  const handleCopyOutreach = async () => {
    try {
      await navigator.clipboard.writeText(lead.outreachDraft);
      showToast('success', 'Outreach script copied', `Copied message for ${lead.businessName}.`);
    } catch {
      showToast('info', 'Copy manually', 'Select and copy the outreach text from the card.');
    }
  };

  const handleAcceptClick = async () => {
    const ok = await confirmAction({
      title: 'Accept Verified Lead',
      message: `Confirm "${lead.businessName}" meets your target criteria? Accepted leads count toward your delivered quota or per-accepted-lead invoice.`,
      confirmLabel: 'Yes, Accept Lead',
    });
    if (ok) {
      await onAccept(lead.leadId);
    }
  };

  return (
    <Card padding="md" className="flex flex-col gap-4 transition-shadow hover:shadow-sm">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <Building2 className="h-4 w-4 shrink-0 text-blue-700" />
              <span className="truncate">{lead.businessName}</span>
            </h3>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            {lead.isReplacement && <Badge tone="info">Free Replacement</Badge>}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{lead.location || 'Service area verified'}</span>
            {lead.deliveredAt && (
              <>
                <span>•</span>
                <span>Delivered {formatDateTime(lead.deliveredAt)}</span>
              </>
            )}
          </p>
        </div>

        {/* AI Fit Score & Verification Pills */}
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1 text-xs font-bold tabular-nums ${scoreTone}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Fit Score: {lead.aiScore}/100
          </span>
          <Badge tone={lead.httpValid ? 'success' : 'warning'}>
            <Globe className="h-3 w-3" />
            {lead.httpValid ? 'Web Live' : 'Web Unverified'}
          </Badge>
          <Badge tone={lead.mxValid ? 'success' : 'warning'}>
            <Mail className="h-3 w-3" />
            {lead.mxValid ? 'MX Valid' : 'MX Unverified'}
          </Badge>
        </div>
      </div>

      {/* Contact Details Grid */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Decision Maker
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-slate-900">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{lead.contactName || 'Business Contact'}</span>
          </p>
          {lead.contactRole && (
            <p className="truncate text-xs text-slate-500">{lead.contactRole}</p>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Email</p>
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-blue-700 hover:underline"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{lead.email}</span>
            </a>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400">Not listed</p>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Phone</p>
          {lead.phone ? (
            <a
              href={`tel:${lead.phone}`}
              className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-slate-900 hover:text-blue-700"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{lead.phone}</span>
            </a>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400">Not listed</p>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Website
          </p>
          {websiteHref ? (
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-medium text-blue-700 hover:underline"
            >
              <span className="truncate">{lead.website}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400">Not listed</p>
          )}
        </div>
      </div>

      {/* AI Qualification Rationale & Outreach Opener */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-blue-900 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-blue-700" />
            AI Qualification Rationale ({lead.verificationMethod})
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {lead.aiRationale || 'Verified against campaign ICP and service area criteria.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700 uppercase">Suggested Outreach Opener</p>
            {lead.outreachDraft && (
              <button
                type="button"
                onClick={handleCopyOutreach}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {lead.outreachDraft || 'No outreach draft attached.'}
          </p>
        </div>
      </div>

      {/* Action Bar for Delivered Leads */}
      {lead.status === 'DELIVERED' && (
        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
          <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              {hoursLeft !== null
                ? `${hoursLeft}h remaining in acceptance window (auto-accepts if unchallenged)`
                : 'Review within 72 hours or report an invalid prospect'}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => onOpenDispute(lead)}
              leftIcon={<AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
            >
              Dispute / Replace
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isBusy}
              onClick={handleAcceptClick}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Accept Lead
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

// ---------------- DISPUTE MODAL ----------------
export interface DisputeLeadModalProps {
  lead: Lead | null;
  onClose: () => void;
  onSubmitDispute: (payload: {
    leadId: string;
    reasonCode: DisputeReasonCode;
    details: string;
  }) => Promise<boolean>;
}

export const DisputeLeadModal: React.FC<DisputeLeadModalProps> = ({
  lead,
  onClose,
  onSubmitDispute,
}) => {
  const [reasonCode, setReasonCode] = useState<DisputeReasonCode>('INVALID_CONTACT');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reasonOptions = (Object.keys(DISPUTE_REASON_LABELS) as DisputeReasonCode[]).map((key) => ({
    value: key,
    label: DISPUTE_REASON_LABELS[key],
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    if (details.trim().length < 10) {
      setError('Please provide at least 10 characters explaining why this prospect is invalid.');
      return;
    }
    setError('');
    setSubmitting(true);
    const success = await onSubmitDispute({
      leadId: lead.leadId,
      reasonCode,
      details: details.trim(),
    });
    setSubmitting(false);
    if (success) {
      setDetails('');
      onClose();
    }
  };

  return (
    <Modal
      isOpen={Boolean(lead)}
      onClose={onClose}
      title="Dispute Lead & Request Free Replacement"
      subtitle={lead ? `Prospect: ${lead.businessName}` : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-900">
          Approved disputes are never billed and automatically queue a verified replacement prospect
          so you still receive your full requested batch.
        </div>

        <Select
          label="Dispute Reason"
          value={reasonCode}
          onChange={(e) => setReasonCode(e.target.value as DisputeReasonCode)}
          options={reasonOptions}
          required
        />

        <Textarea
          label="Details / Evidence"
          placeholder="e.g., Email bounced with 550 error, or company is located outside our 25 km service zone..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          error={error}
          rows={4}
          required
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={submitting}>
            Submit Dispute
          </Button>
        </div>
      </form>
    </Modal>
  );
};
