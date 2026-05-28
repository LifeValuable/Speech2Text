import { NavLink, Outlet, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { LayoutDashboard, Users, ListChecks, ArrowLeft, Mic, Settings, Trash2, Bug, Star } from 'lucide-react';

const navItems = [
  { to: '/admin', end: true, label: 'Панель', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Пользователи', icon: Users },
  { to: '/admin/tasks', label: 'Задачи', icon: ListChecks },
  { to: '/admin/deleted-users', label: 'Удалённые', icon: Trash2 },
  { to: '/admin/reports', label: 'Отчёты об ошибках', icon: Bug },
  { to: '/admin/reviews', label: 'Отзывы', icon: Star },
  { to: '/admin/plans', label: 'Настройки', icon: Settings },
];

const AdminLayout = () => (
  <div className="min-h-screen bg-bg-primary flex transition-colors duration-300">
    <Helmet>
      <title>Admin — Transcriber Pro</title>
      <meta name="robots" content="noindex" />
    </Helmet>

    {/* Sidebar */}
    <aside className="w-56 shrink-0 border-r border-border-secondary bg-bg-secondary flex flex-col">
      <Link to="/" className="flex items-center gap-2 px-5 h-16 font-bold text-text-primary border-b border-border-secondary">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-sm">
          <Mic size={16} className="text-white" />
        </div>
        Admin
      </Link>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
      <Link
        to="/dashboard"
        className="flex items-center gap-2 px-5 py-4 text-sm text-text-tertiary hover:text-text-primary border-t border-border-secondary transition-colors"
      >
        <ArrowLeft size={15} />
        Назад к приложению
      </Link>
    </aside>

    {/* Content */}
    <main className="flex-1 overflow-x-auto">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <Outlet />
      </div>
    </main>
  </div>
);

export default AdminLayout;
