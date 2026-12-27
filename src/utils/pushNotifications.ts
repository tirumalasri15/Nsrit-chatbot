import { apiClient } from '../services/apiClient';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getCurrentPushStatus(): Promise<{
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  serverConfigured: boolean;
}> {
  if (!isWebPushSupported()) {
    return {
      supported: false,
      permission: 'unsupported',
      subscribed: false,
      serverConfigured: false,
    };
  }

  let serverConfigured = false;
  try {
    const cfg = await apiClient.getVapidPublicKey();
    serverConfigured = Boolean(cfg.configured && cfg.publicKey);
  } catch {
    serverConfigured = false;
  }

  let subscribed = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (reg) {
      const sub = await reg.pushManager.getSubscription();
      subscribed = Boolean(sub);
    }
  } catch {
    subscribed = false;
  }

  return {
    supported: true,
    permission: Notification.permission,
    subscribed,
    serverConfigured,
  };
}

export async function enableBrowserPushNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isWebPushSupported()) {
    return { ok: false, message: 'Browser push notifications are not supported on this device.' };
  }

  const { configured, publicKey } = await apiClient.getVapidPublicKey();
  if (!configured || !publicKey) {
    return {
      ok: false,
      message: 'Web Push VAPID keys are not configured on the server yet.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, message: 'Browser notification permission was not granted.' };
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const keyBytes = urlBase64ToUint8Array(publicKey);
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes.buffer as ArrayBuffer,
    });
  }

  await apiClient.savePushSubscription(subscription.toJSON());
  return { ok: true, message: 'Browser push notifications enabled.' };
}

export async function disableBrowserPushNotifications(): Promise<void> {
  if (!isWebPushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!reg) return;
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    await apiClient.deletePushSubscription(sub.endpoint).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}
