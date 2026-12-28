"use client";

import { useCallback, useEffect, useState } from "react";
import { postJson } from "@/lib/battle/client";
import { urlBase64ToUint8Array } from "@/lib/push/client";

export type PushStatus = "checking" | "unsupported" | "off" | "on" | "blocked";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export const pushConfigured = KEY !== "";

export function usePush() {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const supported =
        pushConfigured &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      if (!supported) {
        if (live) setStatus("unsupported");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      if (!live) return;
      if (existing && Notification.permission === "granted") setStatus("on");
      else setStatus(Notification.permission === "denied" ? "blocked" : "off");
    })();
    return () => {
      live = false;
    };
  }, []);

  const turnOn = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(KEY),
        }));
      const json = subscription.toJSON();
      const reply = await postJson("/api/push", {
        op: "subscribe",
        endpoint: json.endpoint,
        keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
      });
      if (reply.ok) {
        setStatus("on");
      } else {
        await subscription.unsubscribe();
        setError(reply.error);
      }
    } catch {
      setError("Could not turn on alerts on this device.");
    } finally {
      setBusy(false);
    }
  }, []);

  const turnOff = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await postJson("/api/push", { op: "unsubscribe", endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      setStatus("off");
    } catch {
      setError("Could not turn off alerts on this device.");
    } finally {
      setBusy(false);
    }
  }, []);

  return { status, busy, error, turnOn, turnOff };
}
