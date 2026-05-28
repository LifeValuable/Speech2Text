import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';
import BugReportModal from './BugReportModal';

const Footer = () => {
  const [showReport, setShowReport] = useState(false);

  return (
    <>
      <footer className="border-t border-border-secondary bg-bg-secondary mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 text-text-tertiary hover:text-text-secondary transition-colors">
            <div className="w-5 h-5 rounded bg-accent flex items-center justify-center">
              <Mic size={11} className="text-white" />
            </div>
            <span className="text-sm font-medium">Transcriber Pro</span>
          </Link>

          <div className="flex items-center gap-6 text-sm text-text-tertiary flex-wrap justify-center">
            <span>© 2026</span>
            <Link to="/reviews" className="hover:text-text-secondary transition-colors">Отзывы</Link>
            <Link to="/privacy" className="hover:text-text-secondary transition-colors">Конфиденциальность</Link>
            <Link to="/offer" className="hover:text-text-secondary transition-colors">Оферта</Link>
            <Link to="/contacts" className="hover:text-text-secondary transition-colors">Контакты</Link>
            <button
              onClick={() => setShowReport(true)}
              className="hover:text-text-secondary transition-colors"
            >
              Сообщить об ошибке
            </button>
            <a
              href="mailto:TranscriberProSupport@gmail.com"
              className="hover:text-text-secondary transition-colors"
            >
              Поддержка
            </a>
          </div>
        </div>
      </footer>
      <BugReportModal isOpen={showReport} onClose={() => setShowReport(false)} />
    </>
  );
};

export default Footer;
