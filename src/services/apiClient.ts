import { APP_CONFIG, isBackendConfigured } from '../config/appConfig';
import type {
  AdminDashboardData,
  ApiResponse,
  AuditLog,
  AuthSessionResponse,
  BillingModel,
  Campaign,
  CampaignStatus,
  CustomerDashboardData,
  Dispute,
  DisputeReasonCode,
  Expense,
  ExpenseCategory,
  Invoice,
  Lead,
  LeadStatus,
  Referral,
  ServicePackage,
  Subscription,
  SupportTicket,
  SystemHealthData,
  SystemSetting,
  TicketStatus,
  User,
  UserStatus,
} from '../types';

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

export function getStoredSessionToken(): string {
  try {
    return sessionStorage.getItem(APP_CONFIG.sessionStorageKey) ?? '';
  } catch {
    return '';
  }
}

async function apiCall<T>(
  action: string,
  payload: Record<string, unknown> = {},
  options: { requiresAuth?: boolean; timeoutMs?: number } = {}
): Promise<ApiResponse<T>> {
  if (!isBackendConfigured()) {
    return {
      ok: false,
      code: 'CONFIG_ERROR',
      error:
        'Google Apps Script Web App URL (VITE_GAS_API_URL) is not configured. Deploy the Apps Script backend and set VITE_GAS_API_URL before connecting.',
    };
  }

  const sessionToken = getStoredSessionToken();
  if (options.requiresAuth && !sessionToken) {
    return {
      ok: false,
      code: 'AUTH_REQUIRED',
      error: 'Please sign in to continue.',
    };
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 35000;
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    // text/plain prevents browser CORS preflight OPTIONS requests against Google Apps Script Web Apps
    const response = await fetch(APP_CONFIG.gasApiUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        sessionToken,
        payload,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: `Backend responded with HTTP ${response.status}.`,
      };
    }

    const parsed = (await response.json()) as ApiResponse<T>;
    if (!parsed.ok && parsed.code === 'AUTH_REQUIRED' && unauthorizedListener) {
      unauthorizedListener();
    }
    return parsed;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'The request timed out. Please check your connection or batch size and retry.',
      };
    }
    const message = err instanceof Error ? err.message : 'Network communication error.';
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: message,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ProspectInputRow {
  businessName: string;
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  website: string;
  location: string;
  sourceNote: string;
}

export const apiClient = {
  // ---------------- PUBLIC & AUTH ----------------
  getPublicCatalog: () =>
    apiCall<{ packages: ServicePackage[]; referralRewardAmount: number }>('getPublicCatalog'),

  register: (payload: {
    fullName: string;
    companyName: string;
    email: string;
    phone: string;
    password: string;
    serviceAreaDefault: string;
    referredByCode?: string;
  }) => apiCall<AuthSessionResponse>('register', payload),

  login: (payload: { email: string; password: string }) =>
    apiCall<AuthSessionResponse>('login', payload),

  logout: () => apiCall<{ loggedOut: boolean }>('logout', {}, { requiresAuth: true }),

  requestPasswordReset: (payload: { email: string }) =>
    apiCall<{ message: string }>('requestPasswordReset', payload),

  confirmPasswordReset: (payload: { email: string; resetToken: string; newPassword: string }) =>
    apiCall<{ message: string }>('confirmPasswordReset', payload),

  submitPublicContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    apiCall<{ ticketId: string; message: string }>('submitPublicContact', payload),

  // ---------------- CUSTOMER ----------------
  validateSession: () => apiCall<{ user: User }>('validateSession', {}, { requiresAuth: true }),

  getCustomerDashboard: () =>
    apiCall<CustomerDashboardData>('getCustomerDashboard', {}, { requiresAuth: true }),

  createCampaign: (payload: {
    packageId: string;
    title: string;
    industry: string;
    serviceArea: string;
    radiusKm: number;
    requestedLeads: number;
    icpCriteria: string;
    exclusionList: string;
    billingModel: BillingModel;
  }) =>
    apiCall<{ campaign: Campaign; subscription: Subscription | null }>(
      'createCampaign',
      payload,
      { requiresAuth: true }
    ),

  getCustomerCampaigns: () =>
    apiCall<{ campaigns: Campaign[] }>('getCustomerCampaigns', {}, { requiresAuth: true }),

  getCustomerLeads: (campaignId?: string) =>
    apiCall<{ leads: Lead[] }>(
      'getCustomerLeads',
      campaignId ? { campaignId } : {},
      { requiresAuth: true }
    ),

  acceptLead: (leadId: string) =>
    apiCall<{ lead: Lead }>('acceptLead', { leadId }, { requiresAuth: true }),

  disputeLead: (payload: { leadId: string; reasonCode: DisputeReasonCode; details: string }) =>
    apiCall<{ dispute: Dispute; lead: Lead }>('disputeLead', payload, { requiresAuth: true }),

  getCustomerInvoices: () =>
    apiCall<{
      invoices: Invoice[];
      subscription: Subscription | null;
      packages: ServicePackage[];
    }>('getCustomerInvoices', {}, { requiresAuth: true }),

  submitPaymentReference: (payload: { invoiceId: string; paymentReference: string }) =>
    apiCall<{ invoice: Invoice }>('submitPaymentReference', payload, { requiresAuth: true }),

  updateSubscriptionStatus: (payload: {
    subscriptionId: string;
    action: 'PAUSE' | 'RESUME' | 'CANCEL' | 'CHANGE_PACKAGE';
    newPackageId?: string;
  }) =>
    apiCall<{ subscription: Subscription }>('updateSubscriptionStatus', payload, {
      requiresAuth: true,
    }),

  getProfileAndReferrals: () =>
    apiCall<{
      user: User;
      referrals: Referral[];
      tickets: SupportTicket[];
      referralRewardAmount: number;
    }>('getProfileAndReferrals', {}, { requiresAuth: true }),

  updateProfile: (payload: {
    fullName: string;
    companyName: string;
    phone: string;
    serviceAreaDefault: string;
  }) => apiCall<{ user: User }>('updateProfile', payload, { requiresAuth: true }),

  createSupportTicket: (payload: { subject: string; message: string }) =>
    apiCall<{ ticket: SupportTicket }>('createSupportTicket', payload, { requiresAuth: true }),

  markNotificationRead: (payload: { notificationId?: string; markAll?: boolean }) =>
    apiCall<{ updated: number }>('markNotificationRead', payload, { requiresAuth: true }),

  // ---------------- ADMIN ----------------
  getAdminDashboard: () =>
    apiCall<AdminDashboardData>('getAdminDashboard', {}, { requiresAuth: true }),

  getAdminCampaigns: () =>
    apiCall<{ campaigns: Campaign[] }>('getAdminCampaigns', {}, { requiresAuth: true }),

  updateCampaignStatus: (payload: { campaignId: string; status: CampaignStatus }) =>
    apiCall<{ campaign: Campaign }>('updateCampaignStatus', payload, { requiresAuth: true }),

  getAdminLeads: (payload: { campaignId?: string; status?: LeadStatus } = {}) =>
    apiCall<{ leads: Lead[] }>('getAdminLeads', payload, { requiresAuth: true }),

  ingestProspects: (payload: {
    campaignId: string;
    prospects: ProspectInputRow[];
    isReplacement?: boolean;
  }) =>
    apiCall<{ insertedCount: number; skippedDuplicates: number; leads: Lead[] }>(
      'ingestProspects',
      payload,
      { requiresAuth: true, timeoutMs: 45000 }
    ),

  runVerificationBatch: (payload: { campaignId: string; maxBatch?: number }) =>
    apiCall<{
      processedCount: number;
      geminiUsed: number;
      fallbackUsed: number;
      leads: Lead[];
    }>('runVerificationBatch', payload, { requiresAuth: true, timeoutMs: 55000 }),

  deliverVerifiedLeads: (payload: { campaignId: string; leadIds: string[] }) =>
    apiCall<{ deliveredCount: number; emailSent: boolean; calendarUpdated: boolean }>(
      'deliverVerifiedLeads',
      payload,
      { requiresAuth: true }
    ),

  askAiAssistant: (payload: { prompt: string; campaignId?: string }) =>
    apiCall<{ reply: string; modelUsed: string }>('askAiAssistant', payload, {
      requiresAuth: true,
      timeoutMs: 40000,
    }),

  getAdminDisputes: () =>
    apiCall<{ disputes: Dispute[] }>('getAdminDisputes', {}, { requiresAuth: true }),

  resolveDispute: (payload: {
    disputeId: string;
    decision: 'APPROVED_REPLACE' | 'REJECTED';
    adminNotes: string;
  }) => apiCall<{ dispute: Dispute }>('resolveDispute', payload, { requiresAuth: true }),

  getAdminClientsAndBilling: () =>
    apiCall<{
      users: User[];
      invoices: Invoice[];
      subscriptions: Subscription[];
      expenses: Expense[];
      packages: ServicePackage[];
    }>('getAdminClientsAndBilling', {}, { requiresAuth: true }),

  updateClientStatus: (payload: { targetUserId: string; status: UserStatus }) =>
    apiCall<{ user: User }>('updateClientStatus', payload, { requiresAuth: true }),

  generateInvoice: (payload: { campaignId: string; referralDiscount?: number }) =>
    apiCall<{ invoice: Invoice }>('generateInvoice', payload, {
      requiresAuth: true,
      timeoutMs: 45000,
    }),

  verifyPayment: (payload: { invoiceId: string; action: 'PAID' | 'VOID' }) =>
    apiCall<{ invoice: Invoice }>('verifyPayment', payload, { requiresAuth: true }),

  recordExpense: (payload: {
    category: ExpenseCategory;
    description: string;
    campaignId?: string;
    amount: number;
    expenseDate: string;
  }) => apiCall<{ expense: Expense }>('recordExpense', payload, { requiresAuth: true }),

  getAdminSystemAndAudit: () =>
    apiCall<{
      auditLogs: AuditLog[];
      tickets: SupportTicket[];
      settings: SystemSetting[];
      health: SystemHealthData;
    }>('getAdminSystemAndAudit', {}, { requiresAuth: true }),

  replySupportTicket: (payload: {
    ticketId: string;
    status: TicketStatus;
    adminReply: string;
  }) => apiCall<{ ticket: SupportTicket }>('replySupportTicket', payload, { requiresAuth: true }),

  updateSystemSettings: (payload: {
    settings: Array<{ settingKey: string; settingValue: string }>;
  }) => apiCall<{ updated: number }>('updateSystemSettings', payload, { requiresAuth: true }),

  triggerManualBackup: () =>
    apiCall<{ backupFileName: string; backupUrl: string; timestamp: string }>(
      'triggerManualBackup',
      {},
      { requiresAuth: true, timeoutMs: 45000 }
    ),

  setupAutomationTriggers: () =>
    apiCall<{ activeTriggersCount: number; message: string }>(
      'setupAutomationTriggers',
      {},
      { requiresAuth: true }
    ),
};

// Neutralize CSV formula injection (=, +, -, @) before downloading
function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function exportLeadsToCsv(leads: Lead[], filenamePrefix = 'verified-leads'): void {
  const headers = [
    'Lead ID',
    'Business Name',
    'Contact Name',
    'Contact Role',
    'Email',
    'Phone',
    'Website',
    'Location',
    'Status',
    'AI Score',
    'HTTP Valid',
    'MX Valid',
    'AI Rationale',
    'Outreach Draft',
    'Delivered At',
    'Review Deadline',
  ];

  const rows = leads.map((lead) =>
    [
      lead.leadId,
      lead.businessName,
      lead.contactName,
      lead.contactRole,
      lead.email,
      lead.phone,
      lead.website,
      lead.location,
      lead.status,
      lead.aiScore,
      lead.httpValid ? 'Yes' : 'No',
      lead.mxValid ? 'Yes' : 'No',
      lead.aiRationale,
      lead.outreachDraft,
      lead.deliveredAt,
      lead.reviewDeadline,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
