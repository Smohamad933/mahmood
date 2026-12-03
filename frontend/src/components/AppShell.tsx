import React, { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive02Icon as Archive,
  Notification03Icon as Bell,
  ArrowLeft02Icon as ChevronLeft,
  GemIcon as Gem,
  DashboardBrowsingIcon as LayoutDashboard,
  TaskDone01Icon as ListOrdered,
  Logout01Icon as LogOut,
  Menu01Icon as Menu,
  Add01Icon as Plus,
  RefreshIcon as RefreshCw,
  Settings02Icon as Settings2,
  Shield02Icon as ShieldCheck,
  SparklesIcon as Sparkles,
  StampIcon as Stamp,
  Undo02Icon as Undo2,
  UserIcon as UserRound,
  UserMultipleIcon as Users,
  Cancel01Icon as X,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { Avatar } from './ui';
import { faNum } from '../lib/fa';
import { fmtJalali, greeting } from '../lib/jalali';
import { STATUS_META } from '../lib/statuses';
import { APP_VERSION } from '../lib/root';

// =====================================================================
// پوستهٔ کلی برنامه — نوار کناری، سرصفحه، اعلان‌ها و منوی کاربر (بخش ۱۶.۷)
// =====================================================================

function NotificationIcon({ eventKey }: { eventKey: string }) {
  if (eventKey === 'DESIGN_SUBMITTED_NOTIFY_STORE') return <Stamp size={16} />;
  if (eventKey === 'DESIGN_APPROVAL_ESCALATED') return <ShieldCheck size={16} />;
  if (eventKey === 'DESIGN_REVISION_NOTIFY_WORKSHOP') return <Undo2 size={16} />;
  if (eventKey === 'ORDER_CREATED_NOTIFY_WORKSHOP') return <Sparkles size={16} />;
  if (eventKey === 'CUSTOMER_ORDER_READY_SMS') return <Bell size={16} />;
  return <Bell size={16} />;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, currentUser, actions } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const myNotifications = useMemo(
    () => state.notifications
      .filter((n) => n.userId === currentUser?.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [state.notifications, currentUser],
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  // تعداد اقدام‌های لازم برای نشان نوار کناری
  const actionCount = useMemo(() => {
    if (!currentUser) return 0;
    const orders = currentUser.isAdmin
      ? state.orders
      : state.orders.filter((o) =>
          currentUser.role === 'WORKSHOP'
            ? o.workshopId === currentUser.branchId
            : o.originBranchId === currentUser.branchId);
    return orders.filter((o) => {
      if (currentUser.role === 'WORKSHOP') {
        return ['AWAITING_WORKSHOP_REVIEW', 'DESIGN_REVISION_REQUESTED', 'WAITING_FOR_STORE_INFO'].includes(o.status)
          || (o.status === 'SHIPPED' && false);
      }
      return ['AWAITING_STORE_DESIGN_APPROVAL', 'SHIPPED', 'RECEIVED', 'WAITING_FOR_STORE_INFO'].includes(o.status);
    }).length;
  }, [state.orders, currentUser]);

  const onSearch = () => {
    if (!query.trim()) return;
    navigate(`/orders?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
      {/* نوار کناری */}
      <aside className={`app-sidebar ${sidebarOpen ? 'app-sidebar--open' : ''}`} data-testid="app-sidebar">
        <div className="app-sidebar__brand">
          <span className="app-sidebar__gem"><Gem size={20} /></span>
          <div>
            <div className="app-sidebar__title">گالری میناکاری</div>
            <div className="app-sidebar__subtitle">سامانهٔ مدیریت سفارش</div>
          </div>
          <button
            className="app-sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="بستن منو"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="app-sidebar__nav" data-testid="app-nav">
          <Link className="nav-item" to="/" onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard size={17} />
            داشبورد
          </Link>
          <div className="app-sidebar__section">سفارش‌ها</div>
          <Link className="nav-item" to="/orders" onClick={() => setSidebarOpen(false)} data-testid="nav-orders">
            <ListOrdered size={17} />
            صف کار و فهرست
            {actionCount > 0 && <span className="nav-item__badge">{faNum(actionCount)}</span>}
          </Link>
          <Link className="nav-item" to="/orders/new" onClick={() => setSidebarOpen(false)} data-testid="nav-order-create">
            <Plus size={17} />
            ثبت سفارش جدید
          </Link>
          <div className="app-sidebar__section">آرشیو</div>
          <Link className="nav-item" to="/orders?archive=1" onClick={() => setSidebarOpen(false)}>
            <Archive size={17} />
            سفارش‌های تکمیل‌شده
          </Link>
          {currentUser?.isAdmin && (
            <>
              <div className="app-sidebar__section">مدیریت</div>
              <Link className="nav-item" to="/admin" onClick={() => setSidebarOpen(false)} data-testid="nav-admin">
                <Users size={17} />
                کاربران و شعبه‌ها
              </Link>
            </>
          )}
          {currentUser?.role === 'ROOT' && (
            <>
              <div className="app-sidebar__section">اپراتور</div>
              <Link className="nav-item" to="/system" onClick={() => setSidebarOpen(false)} data-testid="nav-system">
                <Settings2 size={17} />
                تنظیمات سامانه
              </Link>
            </>
          )}
        </nav>

        <div className="app-sidebar__footer">
          <div className="app-sidebar__footer-title">گالری میناکاری</div>
          <div className="app-sidebar__footer-text">معماری یکپارچهٔ ماژولار؛ دادهٔ نمایشی در مرورگر شما ذخیره می‌شود.</div>
          <span className="app-sidebar__footer-version">نسخهٔ رسمی {APP_VERSION.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</span>
          <button
            className="app-sidebar__footer-btn"
            onClick={() => { actions.resetDemo(); }}
            title="بازنشانی دادهٔ نمایشی"
          >
            <RefreshCw size={13} />
            بازنشانی دادهٔ دمو
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 35, background: 'rgba(24,18,10,.4)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="app-main">
        {/* سرصفحه */}
        <header className="app-header" data-testid="app-header">
          <button
            className="app-header__icon-btn app-header__icon-btn--mobile"
            onClick={() => setSidebarOpen(true)}
            aria-label="بازکردن منو"
          >
            <Menu size={17} />
          </button>

          <div className="app-header__search" data-testid="header-search">
            <ListOrdered size={15} />
            <input
              type="search"
              placeholder="جست‌وجوی شمارهٔ سفارش، نام مشتری یا محصول…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }}
              aria-label="جست‌وجو در سفارش‌ها"
            />
          </div>

          <div className="app-header__spacer" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink-2)', fontSize: 12.5, fontWeight: 600 }} className="app-header__date">
            {fmtJalali(new Date())}
          </div>

          <button
            className="app-header__icon-btn"
            onClick={() => { setNotifOpen(true); }}
            aria-label={`اعلان‌ها (${unreadCount} خوانده‌نشده)`}
            data-testid="notifications-button"
          >
            <Bell size={17} />
            {unreadCount > 0 && <span className="app-header__bell-dot" />}
          </button>

          <div ref={userMenuRef} style={{ position: 'relative' }}>
            <button
              className="user-chip"
              onClick={() => setUserMenuOpen((v) => !v)}
              data-testid="user-menu-button"
              aria-haspopup="menu"
              aria-expanded={userMenuOpen}
            >
              {currentUser && <Avatar user={currentUser} size="sm" />}
              <span className="user-chip__text" style={{ textAlign: 'start' }}>
                <span className="user-chip__name">{currentUser?.name}</span>
                <br />
                <span className="user-chip__role">{currentUser?.jobTitle}</span>
              </span>
              <ChevronLeft size={14} />
            </button>

            <AnimatePresence>
              {userMenuOpen && (
                <motion.div
                  className="user-menu"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  role="menu"
                >
                  <div className="user-menu__header">
                    <div className="user-menu__name">{currentUser?.name}</div>
                    <div className="user-menu__meta">{currentUser?.jobTitle}</div>
                  </div>
                  <div className="user-menu__label">ورود نمایشی با کاربر دیگر</div>
                  {state.users.filter((u) => u.role !== 'ROOT').map((u) => (
                    <button
                      key={u.id}
                      className="user-menu__item"
                      onClick={() => { actions.login(u.id); setUserMenuOpen(false); navigate('/'); }}
                    >
                      <Avatar user={u} size="sm" />
                      {u.name}
                      <span className="text-muted" style={{ marginInlineStart: 'auto' }}>{u.jobTitle}</span>
                    </button>
                  ))}
                  <hr className="hairline" style={{ margin: '6px 0' }} />
                  <button className="user-menu__item user-menu__item--danger" onClick={() => { actions.logout(); navigate('/login'); }}>
                    <LogOut size={15} />
                    خروج از حساب
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <main className="app-main">
          {children}
        </main>
      </div>

      {/* کشوی اعلان‌ها */}
      <AnimatePresence>
        {notifOpen && (
          <motion.div
            className="notification-drawer"
            data-testid="notification-drawer"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          >
            <div className="notification-drawer__header">
              <Bell size={18} />
              <span className="notification-drawer__title">اعلان‌ها</span>
              <span className="chip chip--gold">{faNum(unreadCount)} خوانده‌نشده</span>
              <span style={{ flex: 1 }} />
              <button className="btn btn--ghost btn--sm" onClick={() => actions.markAllNotificationsRead()}>
                همه خوانده شد
              </button>
              <button className="app-header__icon-btn" style={{ width: 34, height: 34 }} onClick={() => setNotifOpen(false)} aria-label="بستن">
                <X size={15} />
              </button>
            </div>
            <div className="notification-drawer__list">
              {myNotifications.length === 0 && (
                <div className="empty-state">
                  <span className="empty-state__icon"><Bell size={24} /></span>
                  <span className="empty-state__title">اعلانی ندارید</span>
                  <span className="empty-state__text">رویدادهای مربوط به سفارش‌های شما اینجا نمایش داده می‌شود.</span>
                </div>
              )}
              {myNotifications.map((n) => {
                const order = state.orders.find((o) => o.publicId === n.orderPublicId);
                const meta = order ? STATUS_META[order.status] : null;
                return (
                  <button
                    key={n.id}
                    className={`notification-item ${n.read ? '' : 'notification-item--unread'}`}
                    onClick={() => {
                      actions.markNotificationRead(n.id);
                      setNotifOpen(false);
                      if (order) navigate(`/orders/${order.publicId}`);
                    }}
                    data-testid={`notification-item-${n.id}`}
                  >
                    <span
                      className="notification-item__icon"
                      style={{
                        background: meta?.bg ?? 'var(--gold-soft)',
                        color: meta?.fg ?? 'var(--gold-strong)',
                      }}
                    >
                      <NotificationIcon eventKey={n.eventKey} />
                    </span>
                    <span style={{ flex: 1 }}>
                      <span className="notification-item__title">{n.title}</span>
                      {n.body && <span className="notification-item__body" style={{ display: 'block' }}>{n.body}</span>}
                      <span className="notification-item__time" style={{ display: 'block' }}>
                        {n.orderNumber && <span style={{ direction: 'ltr', display: 'inline-block' }}>{n.orderNumber}</span>}
                      </span>
                    </span>
                    {!n.read && <span className="notification-item__unread-dot" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* نوار ناوبری موبایل — مینیمال */}
      <nav className="bottom-nav" aria-label="ناوبری موبایل" data-testid="bottom-nav">
        <div className="bottom-nav__inner">
          <Link className={`bottom-nav__item ${location.pathname === '/' ? 'bottom-nav__item--active' : ''}`} to="/" onClick={() => setSidebarOpen(false)} aria-label="خانه">
            <LayoutDashboard size={21} />
          </Link>
          <Link className={`bottom-nav__item ${location.pathname.startsWith('/orders') && location.pathname !== '/orders/new' ? 'bottom-nav__item--active' : ''}`} to="/orders" onClick={() => setSidebarOpen(false)} aria-label="سفارش‌ها">
            <ListOrdered size={21} />
            {actionCount > 0 && <span className="bottom-nav__badge">{faNum(actionCount)}</span>}
          </Link>
          <Link className="bottom-nav__item bottom-nav__item--fab" to="/orders/new" onClick={() => setSidebarOpen(false)} aria-label="ثبت سفارش جدید">
            <Plus size={24} strokeWidth={2.4} />
          </Link>
          <button
            className="bottom-nav__item"
            onClick={() => setNotifOpen(true)}
            data-testid="bottom-nav-notifications"
            aria-label={`اعلان‌ها (${unreadCount} خوانده‌نشده)`}
          >
            <Bell size={21} />
            {unreadCount > 0 && <span className="bottom-nav__badge bottom-nav__badge--dot" />}
          </button>
          <button className="bottom-nav__item" onClick={() => setSidebarOpen(true)} data-testid="bottom-nav-menu" aria-label="بازکردن منو">
            <Menu size={21} />
          </button>
        </div>
      </nav>
    </div>
  );
}
