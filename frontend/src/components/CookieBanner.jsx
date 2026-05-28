import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';

const CookieBanner = () => {
  const [visible, setVisible] = useState(() => !localStorage.getItem('cookiesAccepted'));

  if (!visible) return null;

  const accept = () => {
    localStorage.setItem('cookiesAccepted', '1');
    setVisible(false);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div className="max-w-4xl mx-auto bg-bg-secondary border border-border-secondary rounded-2xl shadow-2xl px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <Cookie size={20} className="text-accent shrink-0 mt-0.5 sm:mt-0" />
        <p className="text-sm text-text-secondary flex-1">
          Мы используем технические файлы cookie для обеспечения работы сайта и сохранения вашей сессии.{' '}
          <Link to="/privacy" className="text-accent hover:underline">
            Подробнее в Политике конфиденциальности
          </Link>.
        </p>
        <div className="flex gap-2 shrink-0">
          <Link
            to="/privacy"
            className="px-4 py-2 text-sm text-text-tertiary hover:text-text-primary border border-border-primary rounded-xl transition-colors"
          >
            Подробнее
          </Link>
          <button
            onClick={accept}
            className="px-4 py-2 text-sm font-semibold bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors"
          >
            Принять
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
