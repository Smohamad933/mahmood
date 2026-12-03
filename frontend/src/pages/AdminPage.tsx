import { useMemo, useState } from 'react';
import {
  Building02Icon as Building2,
  Clock03Icon as Clock3,
  GemIcon as Gem,
  Shield02Icon as ShieldCheck,
  UserIcon as UserRound,
  UserMultipleIcon as Users,
} from 'hugeicons-react';
import { branchById, useStore, visibleOrders, userById } from '../lib/store';
import { Avatar, EmptyState } from '../components/ui';
import { faNum, maskPhone } from '../lib/fa';
import { fmtJalaliTime } from '../lib/jalali';
import { EVENT_LABEL, TYPE_LABEL } from '../lib/statuses';

// =====================================================================
// پنل مدیریت — فقط مدیر مرکزی (بخش ۴.۳ و ۱۶.۷: admin-page)
// =====================================================================

export function AdminPage() {
  const { state, currentUser } = useStore();

  const recentEvents = useMemo(() => {
    return state.orders
      .flatMap((o) => o.events.map((e) => ({ o, e })))
      .sort((a, b) => Date.parse(b.e.at) - Date.parse(a.e.at))
      .slice(0, 12);
  }, [state]);

  if (!currentUser?.isAdmin) {
    return (
      <div className="admin-page">
        <div className="card">
          <EmptyState
            icon={ShieldCheck}
            title="این بخش مخصوص مدیر مرکزی است"
            text="دسترسی‌ها در سمت سرور نیز کنترل می‌شوند؛ پنهان‌کردن در رابط کاربری کافی نیست."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="page-heading">
        <h1 className="page-heading__title">پنل مدیریت مرکزی</h1>
        <span className="page-heading__count">
          {faNum(state.users.filter((u) => u.role !== 'ROOT').length)} کاربر · {faNum(state.branches.length)} شعبه · {faNum(state.orders.length)} سفارش
        </span>
        <span className="page-heading__spacer" />
      </div>

      <div className="dashboard-grid">
        <div className="stack">
          <div className="card" data-testid="admin-users-table">
            <div className="card__header">
              <Users size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">کاربران</span>
              <span className="card__spacer" />
              <span className="card__hint">حساب‌ها توسط مدیر مرکزی ایجاد می‌شود؛ رمزها هش‌شده ذخیره می‌شوند</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>کاربر</th>
                    <th>موبایل</th>
                    <th>شعبه و نقش</th>
                    <th>وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {state.users.filter((u) => u.role !== 'ROOT').map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Avatar user={u} size="sm" />
                          <div>
                            <div style={{ fontWeight: 700 }}>{u.name}</div>
                            <div className="text-muted">{u.jobTitle}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ direction: 'ltr', textAlign: 'end' }}>{maskPhone(u.phone)}</td>
                      <td>
                        <span className="chip">
                          {u.isAdmin ? 'مدیر مرکزی' : u.role === 'WORKSHOP' ? 'کارگاه' : 'مغازه'}
                        </span>
                        <div className="text-muted" style={{ marginTop: 4 }}>
                          {u.isAdmin ? 'همهٔ شعبه‌ها' : branchById(state, u.branchId)?.name}
                          {u.isBranchManager ? ' · مدیر شعبه' : ''}
                        </div>
                      </td>
                      <td><span className="chip chip--success">فعال</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" data-testid="admin-branches-table">
            <div className="card__header">
              <Building2 size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">شعبه‌ها و کارگاه</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>نام</th>
                    <th>نوع</th>
                    <th>کد شعبه</th>
                    <th>نشانی</th>
                  </tr>
                </thead>
                <tbody>
                  {state.branches.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700 }}>{b.name}</td>
                      <td>
                        <span className={`chip ${b.kind === 'WORKSHOP' ? 'chip--gold' : ''}`}>
                          {b.kind === 'WORKSHOP' ? 'کارگاه' : 'مغازه'}
                        </span>
                      </td>
                      <td style={{ direction: 'ltr', textAlign: 'end' }}>{b.code}</td>
                      <td className="text-muted">{b.address}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card" data-testid="admin-audit-log">
            <div className="card__header">
              <Clock3 size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">سابقهٔ رویدادها (Audit)</span>
            </div>
            <div className="card__body card__body--flush" style={{ padding: 14 }}>
              <div className="stack stack--tight">
                {recentEvents.map(({ o, e }) => {
                  const actor = userById(state, e.actorId ?? undefined);
                  return (
                    <div key={o.publicId + e.id} style={{ fontSize: 12, display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span className="chip" style={{ fontSize: 10 }}>{TYPE_LABEL[o.type]}</span>
                      <span style={{ flex: 1 }}>
                        <strong>{EVENT_LABEL[e.key] ?? e.key}</strong>
                        <span className="text-muted"> — {o.orderNumber}</span>
                      </span>
                      <span className="text-muted">{actor?.name ?? 'سامانه'} · {fmtJalaliTime(e.at)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__body" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2.3 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Gem size={15} /> وضعیت یکپارچه‌سازی‌ها
              </strong>
              • پنل پیامکی: <span className="chip">غیرفعال — تا انتخاب پنل</span>
              <br />
              • ربات بله: <span className="chip chip--gold">آمادهٔ اتصال</span>
              <br />
              • ربات تلگرام: <span className="chip chip--gold">از طریق V2Ray محلی</span>
              <br />
              • API تقویم و زمان: <span className="chip chip--info">در حال انتخاب ارائه‌دهنده</span>
              <br />
              <span className="text-muted" style={{ display: 'block', marginTop: 8 }}>
                تا پیش از اتصال پنل پیامک، اعلان‌های داخل سامانه فعال‌اند و پیامک‌ها در صف می‌مانند؛
                فعال‌شدن پنل پیامک‌های قدیمی را ناخواسته ارسال نمی‌کند.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
