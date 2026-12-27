import { supabase } from './supabaseClient';
import type {
  AuditLogItem,
  BranchItem,
  ChatConversation,
  ChatMessage,
  CircularReader,
  CircularRecord,
  NotificationRecord,
  RecipientUser,
  ServiceRequest,
  StudentProfile,
  VerifiedCertificate,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

async function apiFetch<T>(
  url: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = true, headers, body, ...rest } = options;
  const mergedHeaders = new Headers(headers || {});

  if (requireAuth) {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Authentication session expired. Please sign in again.');
    }
    mergedHeaders.set('Authorization', `Bearer ${token}`);
  }

  if (body && !(body instanceof FormData) && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(resolveApiUrl(url), {
    ...rest,
    headers: mergedHeaders,
    body,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json().catch(() => ({}))
    : {};

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export function triggerPortalRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nsrit_portal_refresh'));
  }
}

export interface BootstrapResponse {
  branches: BranchItem[];
  services: Array<{
    code: string;
    name: string;
    category: string;
    fee: number;
    active: boolean;
    description: string;
  }>;
  applications: ServiceRequest[];
  certificates: VerifiedCertificate[];
  students: StudentProfile[];
  auditLogs: AuditLogItem[];
}

export const apiClient = {
  async fetchBootstrap(): Promise<BootstrapResponse> {
    return apiFetch<BootstrapResponse>('/api/portal/bootstrap');
  },

  async createApplication(payload: {
    serviceCode: string;
    deliveryMode: 'collection' | 'post';
    deliveryAddress?: string;
    purpose: string;
    details?: Record<string, any>;
  }): Promise<{ application: ServiceRequest }> {
    const res = await apiFetch<{ application: ServiceRequest }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    triggerPortalRefresh();
    return res;
  },

  async uploadApplicationDocument(
    applicationId: string,
    file: File,
    label: string,
    docKey?: string
  ): Promise<{ application: ServiceRequest }> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('label', label);
    if (docKey) fd.append('docKey', docKey);

    const res = await apiFetch<{ application: ServiceRequest }>(
      `/api/applications/${encodeURIComponent(applicationId)}/documents`,
      {
        method: 'POST',
        body: fd,
      }
    );
    triggerPortalRefresh();
    return res;
  },

  async getDocumentSignedUrl(
    applicationId: string,
    versionId: string,
    download = false
  ): Promise<{ signedUrl: string; fileName: string }> {
    return apiFetch<{ signedUrl: string; fileName: string }>(
      `/api/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(versionId)}/url${
        download ? '?download=1' : ''
      }`
    );
  },

  async reviewApplicationDocument(
    applicationId: string,
    versionId: string,
    reviewStatus: 'approved' | 'changes_requested',
    reviewNote: string
  ): Promise<{ application: ServiceRequest }> {
    const res = await apiFetch<{ application: ServiceRequest }>(
      `/api/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(versionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reviewStatus, reviewNote }),
      }
    );
    triggerPortalRefresh();
    return res;
  },

  async updateApplicationStatus(
    applicationId: string,
    status: string,
    remarks: string
  ): Promise<{ application: ServiceRequest }> {
    const res = await apiFetch<{ application: ServiceRequest }>(
      `/api/applications/${encodeURIComponent(applicationId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      }
    );
    triggerPortalRefresh();
    return res;
  },

  // Circulars
  async fetchCirculars(): Promise<{ circulars: CircularRecord[] }> {
    return apiFetch<{ circulars: CircularRecord[] }>('/api/circulars');
  },

  async createCircular(formData: FormData): Promise<{ circular: CircularRecord; notificationSummary: any }> {
    const res = await apiFetch<{ circular: CircularRecord; notificationSummary: any }>('/api/circulars', {
      method: 'POST',
      body: formData,
    });
    triggerPortalRefresh();
    return res;
  },

  async updateCircular(
    id: string,
    payload: FormData | Record<string, any>
  ): Promise<{ circular: CircularRecord }> {
    const res = await apiFetch<{ circular: CircularRecord }>(
      `/api/circulars/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: payload instanceof FormData ? payload : JSON.stringify(payload),
      }
    );
    triggerPortalRefresh();
    return res;
  },

  async deleteCircular(id: string): Promise<void> {
    await apiFetch(`/api/circulars/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    triggerPortalRefresh();
  },

  async markCircularRead(id: string): Promise<void> {
    await apiFetch(`/api/circulars/${encodeURIComponent(id)}/read`, { method: 'POST' });
    triggerPortalRefresh();
  },

  async getCircularReaders(id: string): Promise<{ readers: CircularReader[] }> {
    return apiFetch<{ readers: CircularReader[] }>(
      `/api/circulars/${encodeURIComponent(id)}/readers`
    );
  },

  async getCircularAttachmentUrl(
    id: string,
    download = false
  ): Promise<{ signedUrl: string; fileName: string }> {
    return apiFetch<{ signedUrl: string; fileName: string }>(
      `/api/circulars/${encodeURIComponent(id)}/attachment${download ? '?download=1' : ''}`
    );
  },

  // Notifications & Push
  async fetchNotifications(): Promise<{ notifications: NotificationRecord[]; unreadCount: number }> {
    return apiFetch<{ notifications: NotificationRecord[]; unreadCount: number }>(
      '/api/notifications'
    );
  },

  async markNotificationRead(id: string): Promise<void> {
    await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
    triggerPortalRefresh();
  },

  async markAllNotificationsRead(): Promise<void> {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    triggerPortalRefresh();
  },

  async sendNotification(payload: {
    title: string;
    message: string;
    audienceType: 'all_students' | 'all_staff' | 'all' | 'department' | 'users';
    branchCode?: string | null;
    userIds?: string[];
    type?: 'info' | 'success' | 'warning' | 'danger';
    category?: string;
    scheduledFor?: string | null;
    sendPush?: boolean;
    sendEmail?: boolean;
  }): Promise<{ summary: any }> {
    const res = await apiFetch<{ summary: any }>('/api/notifications/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    triggerPortalRefresh();
    return res;
  },

  async fetchSentNotifications(): Promise<{ items: any[] }> {
    return apiFetch<{ items: any[] }>('/api/notifications/sent');
  },

  async fetchNotificationRecipients(): Promise<{ users: RecipientUser[] }> {
    return apiFetch<{ users: RecipientUser[] }>('/api/notifications/recipients');
  },

  async processScheduledNotifications(): Promise<{ processed: number; pushSent: number; emailSent: number }> {
    const res = await apiFetch<{ processed: number; pushSent: number; emailSent: number }>(
      '/api/notifications/process-scheduled',
      { method: 'POST' }
    );
    triggerPortalRefresh();
    return res;
  },

  async getVapidPublicKey(): Promise<{ configured: boolean; publicKey: string | null }> {
    return apiFetch<{ configured: boolean; publicKey: string | null }>(
      '/api/notifications/push/vapid-public-key'
    );
  },

  async savePushSubscription(subscription: PushSubscriptionJSON): Promise<void> {
    await apiFetch('/api/notifications/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({ subscription }),
    });
  },

  async deletePushSubscription(endpoint: string): Promise<void> {
    await apiFetch('/api/notifications/push/unsubscribe', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint }),
    });
  },

  // Certificates & Services
  async verifyCertificatePublic(certNo: string): Promise<VerifiedCertificate | null> {
    try {
      const res = await apiFetch<{ certificate: VerifiedCertificate }>(
        `/api/certificates/verify?cert=${encodeURIComponent(certNo.trim())}`,
        { requireAuth: false }
      );
      return res.certificate || null;
    } catch {
      return null;
    }
  },

  async updateCertificateStatus(certNo: string, status: 'valid' | 'revoked'): Promise<void> {
    await apiFetch(`/api/certificates/${encodeURIComponent(certNo)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    triggerPortalRefresh();
  },

  async updateServiceConfig(
    code: string,
    updates: { fee?: number; active?: boolean; description?: string }
  ): Promise<void> {
    await apiFetch(`/api/services/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    triggerPortalRefresh();
  },

  // Persistent Chat History (authenticated per-user via server)
  async fetchChatConversations(): Promise<{ conversations: ChatConversation[] }> {
    return apiFetch<{ conversations: ChatConversation[] }>('/api/chat/conversations');
  },

  async fetchChatConversationMessages(
    conversationId: string
  ): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
    return apiFetch<{ conversation: ChatConversation; messages: ChatMessage[] }>(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/messages`
    );
  },
};
