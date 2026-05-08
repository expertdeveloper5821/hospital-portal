"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import {
  Bell, Calendar, FlaskConical, Pill, Receipt,
  AlertCircle, Clock, CheckCheck, X,
} from "lucide-react";

interface Notification {
  _id: string; type: string; message: string;
  isRead: boolean; link: string | null; createdAt: string;
}

const TYPE_META: Record<string, { Icon: React.ComponentType<{ className?: string }>; color: string }> = {
  APPOINTMENT_BOOKED:    { Icon: Calendar,      color: "text-blue-500" },
  LAB_RESULT_READY:      { Icon: FlaskConical,  color: "text-purple-500" },
  PRESCRIPTION_READY:    { Icon: Pill,          color: "text-green-500" },
  BILL_GENERATED:        { Icon: Receipt,       color: "text-amber-500" },
  CRITICAL_VITALS:       { Icon: AlertCircle,   color: "text-red-500" },
  APPOINTMENT_REMINDER:  { Icon: Clock,         color: "text-orange-500" },
};

const DEFAULT_META = { Icon: Bell, color: "text-gray-400" };

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [open, setOpen]                   = useState(false);
  const [marking, setMarking]             = useState(false);
  const panelRef                          = useRef<HTMLDivElement>(null);
  const btnRef                            = useRef<HTMLButtonElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // ignore network errors during background poll
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30_000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close panel on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function markAllRead() {
    setMarking(true);
    await fetch("/api/notifications/read-all", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    setMarking(false);
  }

  return (
    <div className="relative">
      <button
        ref={btnRef}
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-100 rounded-2xl shadow-lg z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-50 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">Notifications</p>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  disabled={marking}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1 rounded-lg hover:bg-blue-50"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="py-10 text-center">
                <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => {
                const { Icon, color } = TYPE_META[n.type] ?? DEFAULT_META;
                const content = (
                  <div
                    key={n._id}
                    className={`flex gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                      !n.isRead ? "bg-blue-50/40" : ""
                    }`}
                    onClick={() => {
                      if (!n.isRead) markRead(n._id);
                      if (n.link) window.location.href = n.link;
                      setOpen(false);
                    }}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-gray-100`}>
                      <Icon className={`w-4 h-4 ${color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-snug ${!n.isRead ? "font-semibold text-gray-900" : "text-gray-700"}`}>
                        {n.message}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {formatDistanceToNow(parseISO(n.createdAt as unknown as string), { addSuffix: true })}
                      </p>
                    </div>
                    {!n.isRead && (
                      <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1" />
                    )}
                  </div>
                );
                return content;
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
