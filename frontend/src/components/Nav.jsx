import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mic, Moon, Sun, Plus, LogOut, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Button from './ui/Button';

const Nav = ({ onUpload }) => {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav
      className={`sticky top-0 z-50 glass border-b border-border-secondary transition-shadow duration-300 ${
        scrolled ? 'shadow-md' : 'shadow-none'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-bold text-lg text-text-primary hover:opacity-80 transition-opacity"
        >
          <motion.div
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.15 }}
            className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-sm"
          >
            <Mic size={16} className="text-white" />
          </motion.div>
          Transcriber Pro
        </Link>

        <div className="flex items-center gap-1">
          <Link
            to="/pricing"
            className="px-3 py-2 text-sm text-text-secondary hover:text-text-primary font-medium rounded-lg hover:bg-bg-tertiary transition-colors"
          >
            Тарифы
          </Link>

          <Link
            to="/help"
            className="px-3 py-2 text-sm text-text-secondary hover:text-text-primary font-medium rounded-lg hover:bg-bg-tertiary transition-colors"
          >
            Помощь
          </Link>

          {isAuthenticated ? (
            <>
              {onUpload ? (
                <Button size="sm" icon={Plus} onClick={onUpload} className="ml-2">
                  Загрузить
                </Button>
              ) : (
                <Link
                  to="/dashboard"
                  className="px-3 py-2 text-sm text-text-secondary hover:text-text-primary font-medium rounded-lg hover:bg-bg-tertiary transition-colors flex items-center gap-1.5"
                >
                  <LayoutDashboard size={15} />
                  Мои файлы
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="px-3 py-2 text-sm text-text-secondary hover:text-text-primary font-medium rounded-lg hover:bg-bg-tertiary transition-colors flex items-center gap-1.5"
                >
                  <ShieldCheck size={15} />
                  Админ
                </Link>
              )}
              <Link
                to="/settings"
                className="px-3 py-2 text-sm text-text-secondary hover:text-text-primary font-medium rounded-lg hover:bg-bg-tertiary transition-colors flex items-center gap-1.5"
              >
                <Settings size={15} />
                Настройки
              </Link>
              <button
                onClick={handleLogout}
                className="px-3 py-2 text-sm text-text-tertiary hover:text-text-secondary rounded-lg hover:bg-bg-tertiary transition-colors flex items-center gap-1.5"
                aria-label="Выйти"
              >
                <LogOut size={15} />
                Выйти
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="px-3 py-2 text-sm font-semibold text-accent hover:text-accent-hover transition-colors rounded-lg hover:bg-accent-soft"
            >
              Войти
            </Link>
          )}

          <button
            onClick={toggleTheme}
            aria-label="Переключить тему"
            className="ml-1 w-9 h-9 flex items-center justify-center rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Nav;
