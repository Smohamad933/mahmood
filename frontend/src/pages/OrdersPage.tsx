import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive, ChevronLeft, Flame, Gem, List, Plus, Rows3, Search,
} from 'lucide-react';
import type { Order, OrderStatus } from '../lib/types';
import { branchById, queueSort, useStore, visibleOrders } from '../lib/store';
import { EmptyState, PriorityBadge, StatusBadge } from '../components/ui';
import { faNum } from '../lib/fa';
import { fmtJalali, fmtJalaliShort, relTime } from '../lib/jalali';
import { STATUS_META, TYPE_LABEL } from '../lib/statuses';

// =====================================================================
// فهرست سفارش‌ها (بخش ۱۶.۷: orders-page, orders-filter-panel, orders-table)
// ترتیب صف کار طبق بخش ۶.۵: فوری → موعد نزدیک → انتظار بیشتر
// =====================================================================

const ACTIVE_STATUSES: OrderStatus[] = [
  'AWAITING_WORKSHOP_REVIEW', 'WAITING_FOR_STORE_INFO', 'DESIGN_IN_PROGRESS',
  'AWAITING_STORE_DESIGN_APPROVAL', 'DESIGN_REVISION_REQUESTED', 'IN_PRODUCTION',
  'READY_TO_SHIP', 'SHIPPED', 'RECEIVED',
];

export function OrdersPage() {
  const { state, currentUser } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isArchive = params.get('archive') === '1';

  const [query, setQuery] = useState(params.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL' | 'ACTIVE'>('ACTIVE');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CUSTOMER' | 'STORE'>('ALL');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [view, setView] = useState<'queue' | 'table'>('queue');

  const all = useMemo(() => visibleOrders(state, currentUser), [state, currentUser]);

  const filtered = useMemo(() => {
    let list = isArchive
      ? all.filter((o) => ['COMPLETED', 'REJECTED', 'CANCELLED'].includes(o.status))
      : all.filter((o) => !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(o.status));

    if (statusFilter === 'ACTIVE') {
      list = list.filter((o) => ACTIVE_STATUSES.includes(o.status));
    } else if (statusFilter !== 'ALL') {
      list = list.filter((o) => o.status === statusFilter);
    }
    if (typeFilter !== 'ALL') list = list.filter((o) => o.type === typeFilter);
    if (urgentOnly) list = list.filter((o) => o.priority === 'URGENT');
    if (branchFilter !== 'ALL') {
      list = list.filter((o) =>
        o.originBranchId === branchFilter || o.workshopId === branchFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.product?.title?.toLowerCase().includes(q) ||
        (o.customer?.name ?? '').toLowerCase().includes(q));
    }
    return queueSort(list);
  }, [all, isArchive, statusFilter, typeFilter, urgentOnly, branchFilter, query]);

  const canCreate = !currentUser?.isAdmin || currentUser.role === 'ADMIN' ? true : true;
  const activeCount = filtered.filter((o) => ACTIVE_STATUSES.includes(o.status)).length;
  const urgentCount = filtered.filter((o) => o.priority === 'URGENT').length;

  const dueMeta = (o: Order) => {
    if (!o.dueDate) return { cls: '', label: '—' };
    const diffDays = Math.floor((Date.parse(o.dueDate) - Date.now()) / 86400_000);
    if (diffDays < 0) return { cls: 'order-row__due--past', label: `معوق ${faNum(-diffDays)} روز` };
    if (diffDays <= 1) return { cls: 'order-row__due--near', label: `فردا · ${fmtJalaliShort(o.dueDate)}` };
    return { cls: '', label: fmtJalali(o.dueDate) };
  };

  // گروه‌بندی صف کار: فوری / عادی
  const urgentList = filtered.filter((o) => o.priority === 'URGENT' && !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(o.status));
  const normalList = filtered.filter((o) => o.priority !== 'URGENT' && !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(o.status));

  const OrderCardRow = ({ o }: { o: Order }) => {
    const branch = branchById(state, o.originBranchId);
    const workshop = branchById(state, o.workshopId);
    const latestDesign = [...o.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
    return (
      <button
        className={`order-card ${o.priority === 'URGENT' ? 'order-card--urgent' : ''}`}
        onClick={() => navigate(`/orders/${o.publicId}`)}
        data-testid={`order-card-${o.publicId}`}
      >
        {latestDesign?.imageUrl && (
          <img
            src={latestDesign.imageUrl}
            alt=""
            style={{ width: 76, height: 76, borderRadius: 14, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--line)' }}
            loading="lazy"
          />
        )}
        <div className="order-card__main">
          <div className="order-card__top">
            <span className="order-card__number">{o.orderNumber}</span>
            <PriorityBadge priority={o.priority} />
            <StatusBadge status={o.status} size="sm" />
            <span className="chip">{TYPE_LABEL[o.type]}</span>
            {o.product?.productType && <span className="chip chip--gold">{o.product.productType}</span>}
          </div>
          <div className="order-card__title">{o.title}</div>
          <div className="order-card__meta">
            <span className="order-card__meta-item"><Gem size={12} /> {o.product?.title}</span>
            <span className="order-card__meta-item">{branch?.name}{workshop ? ` ← ${workshop.name}` : ''}</span>
            {o.customer && <span className="order-card__meta-item">مشتری: {o.customer.name}</span>}
            <span className="order-card__meta-item">ثبت {relTime(o.createdAt)}</span>
            {o.dueDate && <span className="order-card__meta-item">موعد: {fmtJalali(o.dueDate)}</span>}
          </div>
        </div>
        <div className="order-card__side">
          <ChevronLeft size={16} style={{ color: 'var(--ink-3)' }} />
        </div>
      </button>
    );
  };

  return (
    <div className="orders-page">
      <div className="page-heading">
        <h1 className="page-heading__title">
          {isArchive ? 'آرشیو سفارش‌ها' : 'صف کار و فهرست سفارش‌ها'}
        </h1>
        <span className="page-heading__count">
          {faNum(filtered.length)} سفارش{urgentCount > 0 && <> · {faNum(urgentCount)} فوری</>}
        </span>
        <span className="page-heading__spacer" />
        {!isArchive && (
          <button className="btn btn--gold" onClick={() => navigate('/orders/new')} data-testid="order-create-button">
            <Plus size={16} />
            ثبت سفارش جدید
          </button>
        )}
      </div>

      {/* پنل فیلتر */}
      <div className="orders-filter-panel" data-testid="orders-filter-panel">
        <div className="app-header__search" style={{ maxWidth: 300 }}>
          <Search size={14} />
          <input
            placeholder="جست‌وجو در شماره، مشتری، محصول…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="جست‌وجو در سفارش‌ها"
            data-testid="orders-search-input"
          />
        </div>

        <select
          className="form-field__control"
          style={{ width: 210, padding: '9px 12px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL' | 'ACTIVE')}
          aria-label="فیلتر وضعیت"
          data-testid="orders-status-filter"
        >
          <option value="ACTIVE">سفارش‌های فعال</option>
          <option value="ALL">همهٔ وضعیت‌ها</option>
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>{meta.label}</option>
          ))}
        </select>

        <select
          className="form-field__control"
          style={{ width: 150, padding: '9px 12px' }}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'CUSTOMER' | 'STORE')}
          aria-label="فیلتر نوع سفارش"
        >
          <option value="ALL">همهٔ انواع</option>
          <option value="CUSTOMER">سفارش مشتری</option>
          <option value="STORE">سفارش مغازه</option>
        </select>

        {currentUser?.isAdmin && (
          <select
            className="form-field__control"
            style={{ width: 170, padding: '9px 12px' }}
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="فیلتر شعبه"
          >
            <option value="ALL">همهٔ شعبه‌ها</option>
            {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}

        <button
          className={`chip ${urgentOnly ? 'chip--danger' : ''}`}
          onClick={() => setUrgentOnly((v) => !v)}
          style={{ cursor: 'pointer', padding: '8px 14px' }}
          data-testid="orders-urgent-filter"
        >
          <Flame size={12} />
          فقط فوری
        </button>

        <span className="orders-filter-panel__spacer" />

        <div className="view-toggle" role="tablist" aria-label="نمایش">
          <button
            className={`view-toggle__btn ${view === 'queue' ? 'view-toggle__btn--active' : ''}`}
            onClick={() => setView('queue')}
            role="tab"
            aria-selected={view === 'queue'}
          >
            <List size={14} />
            صف کار
          </button>
          <button
            className={`view-toggle__btn ${view === 'table' ? 'view-toggle__btn--active' : ''}`}
            onClick={() => setView('table')}
            role="tab"
            aria-selected={view === 'table'}
          >
            <Rows3 size={14} />
            جدول
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Archive}
            title="سفارشی یافت نشد"
            text={isArchive ? 'هنوز سفارشی تکمیل یا بسته نشده است.' : 'با فیلترهای دیگر امتحان کنید یا سفارش جدید ثبت کنید.'}
          />
        </div>
      ) : view === 'queue' ? (
        <div className="queue-list" data-testid="orders-queue-view">
          {!isArchive && urgentList.length > 0 && (
            <>
              <div className="queue-section-label"><Flame size={13} /> فوری — بالاتر از بقیه در صف کار</div>
              {urgentList.map((o) => <OrderCardRow key={o.publicId} o={o} />)}
              {normalList.length > 0 && <div className="queue-section-label">غیرفوری</div>}
            </>
          )}
          {(isArchive ? filtered : normalList).map((o) => <OrderCardRow key={o.publicId} o={o} />)}
        </div>
      ) : (
        <div className="card" data-testid="orders-table-view">
          <div style={{ overflowX: 'auto' }}>
            <table className="orders-table" data-testid="orders-table">
              <thead>
                <tr className="orders-table__head">
                  <th>شماره</th>
                  <th>سفارش</th>
                  <th>وضعیت</th>
                  <th>فوریت</th>
                  <th>موعد تحویل</th>
                  <th>آخرین تغییر</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const due = dueMeta(o);
                  const branch = branchById(state, o.originBranchId);
                  return (
                    <tr
                      key={o.publicId}
                      id={`order-row-${o.publicId}`}
                      className={`orders-table__row ${o.priority === 'URGENT' ? 'orders-table__row--urgent order-row--urgent' : ''}`}
                      onClick={() => navigate(`/orders/${o.publicId}`)}
                      data-testid={`order-row-${o.publicId}`}
                    >
                      <td className="order-row__number">{o.orderNumber}</td>
                      <td className="order-row__title-cell">
                        <div className="order-row__title">{o.title}</div>
                        <div className="order-row__sub">
                          {o.customer ? `مشتری: ${o.customer.name}` : 'سفارش مغازه'} · {branch?.name}
                        </div>
                      </td>
                      <td className="order-row__status">
                        <StatusBadge status={o.status} size="sm" />
                      </td>
                      <td className="order-row__priority"><PriorityBadge priority={o.priority} /></td>
                      <td className={`order-row__due ${due.cls}`}>{due.label}</td>
                      <td className="order-row__due">{relTime(o.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
