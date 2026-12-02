export type UserRole = 'CUSTOMER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export interface User {
  userId: string;
  role: UserRole;
  status: UserStatus;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  serviceAreaDefault: string;
  referralCode: string;
  referredByCode: string;
  createdAt: string;
  lastLoginAt: string;
}

export type BillingModel = 'PER_LEAD' | 'MONTHLY';

export interface ServicePackage {
  packageId: string;
  name: string;
  billingType: BillingModel;
  leadQuota: number;
  unitPrice: number;
  monthlyPrice: number;
  currency: string;
  reviewWindowHours: number;
  features: string[];
  active: boolean;
}

export type CampaignStatus =
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'DELIVERING'
  | 'COMPLETED'
  | 'PAUSED';

export interface Campaign {
  campaignId: string;
  customerId: string;
  customerCompany?: string;
  packageId: string;
  title: string;
  industry: string;
  serviceArea: string;
  radiusKm: number;
  requestedLeads: number;
  icpCriteria: string;
  exclusionList: string;
  billingModel: BillingModel;
  agreedUnitRate: number;
  status: CampaignStatus;
  deliveredCount: number;
  acceptedCount: number;
  replacementNeeded: number;
  targetDeliveryDate: string;
  calendarEventId: string;
  createdAt: string;
}

export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED' | 'PAST_DUE';

export interface Subscription {
  subscriptionId: string;
  customerId: string;
  customerCompany?: string;
  customerEmail?: string;
  packageId: string;
  packageName?: string;
  status: SubscriptionStatus;
  monthlyQuota: number;
  leadsDeliveredThisCycle: number;
  leadsAcceptedThisCycle: number;
  cycleStartDate: string;
  cycleEndDate: string;
  autoRenew: boolean;
  renewalReminderSent: boolean;
  createdAt: string;
}

export type LeadStatus =
  | 'RAW'
  | 'QA_PENDING'
  | 'DELIVERED'
  | 'ACCEPTED'
  | 'DISPUTED'
  | 'REPLACED_CREDITED';

export type VerificationMethod = 'GEMINI' | 'FALLBACK' | 'PENDING';

export interface Lead {
  leadId: string;
  campaignId: string;
  customerId: string;
  businessName: string;
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  website: string;
  location: string;
  sourceNote: string;
  httpValid: boolean;
  mxValid: boolean;
  aiScore: number;
  aiRationale: string;
  outreachDraft: string;
  verificationMethod: VerificationMethod;
  status: LeadStatus;
  deliveredAt: string;
  reviewDeadline: string;
  decidedAt: string;
  isReplacement: boolean;
  createdAt: string;
}

export type DisputeReasonCode =
  | 'OUTSIDE_AREA'
  | 'INVALID_CONTACT'
  | 'DUPLICATE'
  | 'WRONG_INDUSTRY'
  | 'UNRESPONSIVE_BUSINESS';

export type DisputeStatus = 'OPEN' | 'APPROVED_REPLACE' | 'REJECTED';

export interface Dispute {
  disputeId: string;
  leadId: string;
  leadBusinessName?: string;
  campaignId: string;
  customerId: string;
  customerCompany?: string;
  reasonCode: DisputeReasonCode;
  details: string;
  status: DisputeStatus;
  adminNotes: string;
  resolvedBy: string;
  createdAt: string;
  resolvedAt: string;
}

export type InvoiceStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'PAYMENT_SUBMITTED'
  | 'PAID'
  | 'VOID';

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerCompany?: string;
  customerEmail?: string;
  campaignId: string;
  billingType: BillingModel;
  billableLeadsCount: number;
  unitRate: number;
  subtotal: number;
  creditsApplied: number;
  referralDiscount: number;
  totalAmount: number;
  currency: string;
  status: InvoiceStatus;
  paymentReference: string;
  driveFileUrl: string;
  dueDate: string;
  paidAt: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'DATA_RESEARCH'
  | 'OPERATIONS'
  | 'MARKETING'
  | 'REFERRAL_PAYOUT'
  | 'OTHER';

export interface Expense {
  expenseId: string;
  category: ExpenseCategory;
  description: string;
  campaignId: string;
  amount: number;
  currency: string;
  expenseDate: string;
  recordedBy: string;
  createdAt: string;
}

export type ReferralStatus = 'SIGNED_UP' | 'QUALIFIED' | 'CREDITED';

export interface Referral {
  referralId: string;
  referrerUserId: string;
  referredUserId: string;
  referredCompany?: string;
  referralCode: string;
  status: ReferralStatus;
  rewardAmount: number;
  createdAt: string;
  creditedAt: string;
}

export type NotificationType = 'INFO' | 'ACTION_REQUIRED' | 'SUCCESS' | 'WARNING';

export interface NotificationItem {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  linkPath: string;
  createdAt: string;
}

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface SupportTicket {
  ticketId: string;
  userId: string;
  email: string;
  name: string;
  subject: string;
  message: string;
  status: TicketStatus;
  adminReply: string;
  createdAt: string;
  updatedAt: string;
}

export type AuditStatus = 'SUCCESS' | 'DENIED' | 'ERROR';

export interface AuditLog {
  logId: string;
  timestamp: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  status: AuditStatus;
  metadataJson: string;
}

export interface SystemSetting {
  settingKey: string;
  settingValue: string;
  description: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  sessionToken: string;
  expiresAt: string;
  user: User;
}

export interface CustomerDashboardData {
  kpis: {
    activeCampaigns: number;
    requestedLeadsTotal: number;
    deliveredLeadsTotal: number;
    acceptedLeadsTotal: number;
    pendingReviewCount: number;
    disputedLeadsTotal: number;
    replacementQueueTotal: number;
    outstandingBalance: number;
  };
  campaigns: Campaign[];
  recentLeads: Lead[];
  activeSubscription: Subscription | null;
  notifications: NotificationItem[];
}

export interface AdminDashboardData {
  kpis: {
    totalCustomers: number;
    activeCampaigns: number;
    pendingQaLeads: number;
    openDisputes: number;
    deliveredLeadsTotal: number;
    acceptedLeadsTotal: number;
    acceptanceRatePct: number;
    disputeRatePct: number;
    grossRevenuePaid: number;
    pendingInvoicesAmount: number;
    totalExpenses: number;
    netOperatingMargin: number;
    referralConversions: number;
    openSupportTickets: number;
  };
  recentCampaigns: Campaign[];
  recentAuditLogs: AuditLog[];
  growthMetrics: {
    totalRegisteredClients: number;
    clientsWithCampaigns: number;
    repeatOrMonthlyClients: number;
    qualifiedReferrals: number;
  };
}

export interface SystemHealthData {
  remainingEmailQuota: number;
  geminiConfigured: boolean;
  lastBackupAt: string;
  activeTriggersCount: number;
  spreadsheetUrl: string;
}

export type ApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'CONFIG_ERROR'
  | 'SERVER_ERROR';

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: ApiErrorCode;
}
