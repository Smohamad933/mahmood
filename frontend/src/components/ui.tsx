import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Alert02Icon as AlertTriangle,
  CheckmarkBadge02Icon as BadgeCheck,
  CancelCircleIcon as Ban,
  Tick02Icon as CheckCircle2,
  AlertCircleIcon as CircleAlert,
  LegalHammerIcon as Hammer,
  HourglassIcon as Hourglass,
  MessageQuestionIcon as MessageCircleQuestion,
  PackageDeliveredIcon as PackageCheck,
  PackageOpenIcon as PackageOpen,
  PauseIcon as Pause,
  Edit01Icon as PenTool,
  PlayIcon as Play,
  Search01Icon as Search,
  StampIcon as Stamp,
  DeliveryTruck01Icon as Truck,
  Undo02Icon as Undo2,
  Cancel01Icon as X,
  CancelCircleIcon as XCircle,
  Archive02Icon as Archive,
} from 'hugeicons-react';
import type { DemoUser, OrderPriority, OrderStatus } from '../lib/types';
import { PRIORITY_LABEL, STATUS_META } from '../lib/statuses';
import { faNum, faDigits } from '../lib/fa';
import { JALALI_MONTHS, daysInJalaliMonth, fmtJalali, fmtTime, fromJalali, toJalali } from '../lib/jalali';
import { useStore } from '../lib/store';

// =====================================================================
// اجزای مشترک رابط کاربری
// =====================================================================

const STATUS_ICON_MAP: Record<string, React.ComponentType<{ size?: number | string }>> = {
  Search, MessageCircleQuestion, PenTool, Stamp, Undo2, Hammer,
  PackageCheck, Truck, PackageOpen, Archive, XCircle, Ban,
};

export function StatusBadge({ status, size }: { status: OrderStatus; size?: 'sm' }) {
  const meta = STATUS_META[status];
  const Icon = STATUS_ICON_MAP[meta.icon] ?? CircleAlert;
  return (
    <span
      className={`status-badge ${size === 'sm' ? 'status-badge--sm' : ''}`}
      style={{ background: meta.bg, color: meta.fg, borderColor: meta.line }}
      data-testid={`status-badge-${status}`}
    >
      <span className="status-badge__icon" style={{ background: meta.fg }}>
        <Icon size={size === 'sm' ? 10 : 11} />
      </span>
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: OrderPriority }) {
  const urgent = priority === 'URGENT';
  return (
    <span
      className={`priority-badge priority-badge--${urgent ? 'urgent' : 'normal'}`}
      data-testid={`priority-badge-${priority.toLowerCase()}`}
    >
      {urgent ? <AlertTriangle size={12} /> : <BadgeCheck size={12} />}
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function Avatar({ user, size }: { user: DemoUser; size?: 'sm' | 'lg' }) {
  const initials = user.name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt=""
        aria-hidden="true"
        className={`avatar avatar--img ${size ? `avatar--${size}` : ''}`}
      />
    );
  }
  return (
    <span
      className={`avatar ${size ? `avatar--${size}` : ''}`}
      style={{ background: `hsl(${user.hue} 45% 52%)` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** ساعت جاری با تیک دوره‌ای — برای شمارش معکوس‌ها */
export function useNow(intervalMs = 30000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function CountdownRing({ sentAt, escalated, size = 52 }: { sentAt: string; escalated?: boolean; size?: number }) {
  const now = useNow(15000);
  const deadline = Date.parse(sentAt) + 24 * 3600_000;
  const remaining = Math.max(0, deadline - now.getTime());
  const total = 24 * 3600_000;
  const percent = Math.max(0, Math.min(1, remaining / total));

  const r = 22;
  const c = 2 * Math.PI * r;
  const over = remaining <= 0 || escalated;

  return (
    <span className="countdown-ring" style={{ width: size, height: size }} title={`مهلت تأیید: ${fmtJalali(new Date(deadline))}`}>
      <svg className="countdown-ring__svg" width={size} height={size} viewBox="0 0 52 52">
        <circle className="countdown-ring__track" cx="26" cy="26" r={r} fill="none" strokeWidth="5" />
        <circle
          className={`countdown-ring__value ${over ? 'countdown-ring__value--over' : remaining < 6 * 3600_000 ? 'countdown-ring__value--warn' : ''}`}
          cx="26" cy="26" r={r} fill="none" strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent)}
        />
      </svg>
      <span className="countdown-ring__label">{over ? '!' : faNum(Math.ceil(remaining / 3600_000))}</span>
    </span>
  );
}

/** نوار پیشرفت کپسولی بین دو زمان (سبک کارت پرواز در رفرنس‌ها) */
export function PillProgress({ start, end }: { start: string; end: string }) {
  const s = Date.parse(start);
  const e = Date.parse(end);
  const pct = Math.min(1, Math.max(0, (Date.now() - s) / Math.max(1, e - s)));
  const over = Date.now() >= e;
  return (
    <div
      className={`pill-progress ${over ? 'pill-progress--over' : ''}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      aria-label="پیشرفت مهلت"
    >
      <span className="pill-progress__fill" style={{ width: `${pct * 100}%` }} />
      <span className="pill-progress__label pill-progress__label--start">{fmtTime(start)}</span>
      <span className="pill-progress__label pill-progress__label--end">{fmtTime(end)}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: React.ComponentType<{ size?: number | string }>; title: string; text?: string }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon"><Icon size={26} /></span>
      <span className="empty-state__title">{title}</span>
      {text && <span className="empty-state__text">{text}</span>}
    </div>
  );
}

export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            className={`modal-card ${wide ? 'modal-card--wide' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <div className="modal-card__header">
              {title}
              <span style={{ flex: 1 }} />
              <button className="app-header__icon-btn" style={{ width: 34, height: 34 }} onClick={onClose} aria-label="بستن">
                <X size={16} />
              </button>
            </div>
            <div className="modal-card__body">{children}</div>
            {footer && <div className="modal-card__footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Lightbox({ imageUrl, onClose }: { imageUrl: string | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {imageUrl && (
        <motion.div
          className="lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.img
            className="lightbox__img"
            src={imageUrl}
            alt="نمایش تصویر"
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** انتخاب تاریخ شمسی با سه فهرست کشویی */
export function JalaliPicker({
  value, onChange, minDays = 1,
}: {
  value: string | undefined;
  onChange: (iso: string | undefined) => void;
  minDays?: number;
}) {
  const { state } = useStore();
  const parsed = useMemo(() => {
    if (!value) return null;
    return toJalali(new Date(value));
  }, [value]);

  const todayJ = toJalali(new Date());
  const years = [todayJ.jy, todayJ.jy + 1];

  const days = parsed ? Array.from({ length: daysInJalaliMonth(parsed.jy, parsed.jm) }, (_, i) => i + 1) : [];

  const update = (jy?: number, jm?: number, jd?: number) => {
    const y = jy ?? parsed?.jy ?? todayJ.jy;
    const mo = jm ?? parsed?.jm ?? todayJ.jm;
    const d = jd ?? Math.min(parsed?.jd ?? todayJ.jd, daysInJalaliMonth(y, mo));
    const g = fromJalali(y, mo, d);
    onChange(g.toISOString());
  };

  return (
    <div className="jalali-picker" data-testid="order-due-date-picker">
      <select
        className="jalali-picker__select"
        aria-label="سال شمسی"
        value={parsed?.jy ?? ''}
        onChange={(e) => update(Number(e.target.value), undefined, undefined)}
      >
        <option value="" disabled>سال</option>
        {years.map((y) => <option key={y} value={y}>{faDigits(y)}</option>)}
      </select>
      <select
        className="jalali-picker__select"
        aria-label="ماه شمسی"
        value={parsed?.jm ?? ''}
        onChange={(e) => update(undefined, Number(e.target.value), undefined)}
      >
        <option value="" disabled>ماه</option>
        {JALALI_MONTHS.map((mo, i) => <option key={mo} value={i + 1}>{mo}</option>)}
      </select>
      <select
        className="jalali-picker__select"
        aria-label="روز شمسی"
        value={parsed?.jd ?? ''}
        onChange={(e) => update(undefined, undefined, Number(e.target.value))}
        disabled={!parsed}
      >
        <option value="" disabled>روز</option>
        {days.map((d) => <option key={d} value={d}>{faDigits(d)}</option>)}
      </select>
      {value && (
        <button className="btn btn--ghost btn--sm" onClick={() => onChange(undefined)} type="button">
          حذف
        </button>
      )}
    </div>
  );
}

/** پخش‌کنندهٔ پیام صوتی با نوارهای متحرک نمایشی */
export function VoicePlayer({ audioUrl, durationSeconds }: { audioUrl: string; durationSeconds?: number }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const bars = useMemo(() => Array.from({ length: 22 }, () => 0.3 + Math.random() * 0.7), [audioUrl]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      el.play().catch(() => setPlaying(false));
    }
  };

  const activeBars = Math.round(progress * bars.length);

  return (
    <div className="voice-player">
      <audio
        ref={audioRef}
        src={audioUrl}
        onPlay={() => setPlaying(true)}
        onPause={() => { setPlaying(false); setProgress(0); }}
        onEnded={() => { setPlaying(false); setProgress(0); }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setProgress(el.currentTime / el.duration);
        }}
        preload="none"
      />
      <button className="voice-player__btn" onClick={toggle} aria-label={playing ? 'توقف ویس' : 'پخش ویس'}>
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>
      <div className="voice-player__bars">
        {bars.map((h, i) => (
          <span
            key={i}
            className={`voice-player__bar ${playing && i <= activeBars ? 'voice-player__bar--active' : ''}`}
            style={{ height: `${h * 22 + 4}px` }}
          />
        ))}
      </div>
      <span className="voice-player__duration">
        {faDigits(String(Math.floor((durationSeconds ?? 10) / 60)).padStart(1, '0'))}:
        {faDigits(String((durationSeconds ?? 10) % 60).padStart(2, '0'))}
      </span>
    </div>
  );
}

