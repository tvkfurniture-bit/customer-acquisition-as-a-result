import type {
  CampaignStatus,
  DisputeReasonCode,
  InvoiceStatus,
  LeadStatus,
  ServicePackage,
} from '../types';

export const APP_CONFIG = {
  brandName: 'Customer Acquisition as a Result',
  shortBrand: 'CAaaR',
  tagline: '20 Verified Local Prospects. Qualified by AI. Delivered to Your Pipeline.',
  defaultLeadBatchSize: 20,
  defaultReviewWindowHours: 72,
  defaultCurrency: 'USD',
  supportEmail: 'support@customeracquisitionresult.example',
  businessLocation: 'Configurable Service Regions (Global / Local B2B)',
  gasApiUrl: (import.meta.env.VITE_GAS_API_URL ?? '').trim(),
  sessionStorageKey: 'caaar_session_token_v1',
  userStorageKey: 'caaar_session_user_v1',
  referralStorageKey: 'caaar_pending_referral_v1',
} as const;

export function isBackendConfigured(): boolean {
  return (
    APP_CONFIG.gasApiUrl.startsWith('https://script.google.com/') ||
    APP_CONFIG.gasApiUrl.startsWith('https://script.googleusercontent.com/')
  );
}

export interface SocialDestination {
  id: 'linkedin' | 'x' | 'facebook' | 'whatsapp';
  label: string;
  url: string;
}

// Configurable footer social media links (update destinations before production launch)
export const FOOTER_SOCIAL_LINKS: SocialDestination[] = [
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com' },
  { id: 'x', label: 'X (Twitter)', url: 'https://x.com' },
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com' },
  { id: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/' },
];

export function buildSocialShareUrl(
  platform: 'linkedin' | 'x' | 'facebook' | 'whatsapp',
  shareUrl: string,
  shareText: string
): string {
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  switch (platform) {
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
    case 'x':
      return `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    case 'whatsapp':
      return `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
  }
}

export const DISPUTE_REASON_LABELS: Record<DisputeReasonCode, string> = {
  OUTSIDE_AREA: 'Outside Requested Service Area',
  INVALID_CONTACT: 'Invalid / Unreachable Email or Website',
  DUPLICATE: 'Duplicate or Existing Customer',
  WRONG_INDUSTRY: 'Does Not Match Target Industry / ICP',
  UNRESPONSIVE_BUSINESS: 'Business Permanently Closed / Inactive',
};

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  RAW: { label: 'Queued for Verification', tone: 'neutral' },
  QA_PENDING: { label: 'In QA Review', tone: 'warning' },
  DELIVERED: { label: 'Awaiting Your Review', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'success' },
  DISPUTED: { label: 'Disputed', tone: 'danger' },
  REPLACED_CREDITED: { label: 'Credited / Replacement Queued', tone: 'neutral' },
};

export const CAMPAIGN_STATUS_META: Record<
  CampaignStatus,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  PENDING_REVIEW: { label: 'Pending Intake Review', tone: 'warning' },
  ACTIVE: { label: 'Researching & Qualifying', tone: 'info' },
  DELIVERING: { label: 'Delivering Leads', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  PAUSED: { label: 'Paused', tone: 'neutral' },
};

export const INVOICE_STATUS_META: Record<
  InvoiceStatus,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  ISSUED: { label: 'Payment Due', tone: 'warning' },
  PAYMENT_SUBMITTED: { label: 'Verification Pending', tone: 'info' },
  PAID: { label: 'Paid', tone: 'success' },
  VOID: { label: 'Void', tone: 'neutral' },
};

export function formatCurrency(amount: number, currency: string = APP_CONFIG.defaultCurrency): string {
  const safeValue = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `${currency} ${safeValue.toFixed(2)}`;
  }
}

export function formatDate(isoString: string | undefined | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(isoString: string | undefined | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getHoursRemaining(deadlineIso: string | undefined | null): number | null {
  if (!deadlineIso) return null;
  const deadlineMs = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadlineMs)) return null;
  return Math.max(0, Math.round((deadlineMs - Date.now()) / (1000 * 60 * 60)));
}

// Public catalog reference values shown when backend catalog is fetched or awaiting initial connection.
// Authoritative pricing always lives in Google Sheets `Packages` tab and is editable by Admin.
export const DEFAULT_PUBLIC_CATALOG: ServicePackage[] = [
  {
    packageId: 'PKG_PER_LEAD_20',
    name: 'Pay-Per-Accepted-Lead (20-Lead Batch)',
    billingType: 'PER_LEAD',
    leadQuota: 20,
    unitPrice: 25,
    monthlyPrice: 0,
    currency: 'USD',
    reviewWindowHours: 72,
    features: [
      'Request 20 genuine prospects in your service area',
      'Live website HTTP & email MX DNS verification',
      'AI ICP fit scoring & personalized outreach opener',
      '72-hour acceptance window with free replacement for valid disputes',
      'Pay strictly for accepted leads',
    ],
    active: true,
  },
  {
    packageId: 'PKG_MONTHLY_GROWTH_40',
    name: 'Monthly Growth Package (40 Verified Leads/Mo)',
    billingType: 'MONTHLY',
    leadQuota: 40,
    unitPrice: 20,
    monthlyPrice: 750,
    currency: 'USD',
    reviewWindowHours: 72,
    features: [
      '40 verified prospective customers delivered monthly (two 20-lead waves)',
      'Priority AI qualification & human QA turnaround',
      'Dedicated exclusion list protection against existing clients',
      'Automatic replacement credits for approved disputes',
      'Monthly cycle tracking, pause/resume control & renewal reminders',
    ],
    active: true,
  },
  {
    packageId: 'PKG_MONTHLY_SCALE_80',
    name: 'Monthly Scale Package (80 Verified Leads/Mo)',
    billingType: 'MONTHLY',
    leadQuota: 80,
    unitPrice: 17.5,
    monthlyPrice: 1350,
    currency: 'USD',
    reviewWindowHours: 72,
    features: [
      '80 verified prospective customers across multi-zone service areas',
      'Custom ICP scoring weights & outreach angle tailoring',
      'Dedicated monthly billing & Google Drive PDF statements',
      'Automatic replacement guarantee & priority support',
    ],
    active: true,
  },
];
