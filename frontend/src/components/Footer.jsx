import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';

const Footer = () => (
  <footer className="border-t border-border-secondary bg-bg-secondary mt-auto">
    <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
      <Link to="/" className="flex items-center gap-2 text-text-tertiary hover:text-text-secondary transition-colors">
        <div className="w-5 h-5 rounded bg-accent flex items-center justify-center">
          <Mic size={11} className="text-white" />
        </div>
        <span className="text-sm font-medium">Transcriber Pro</span>
      </Link>

      <div className="flex items-center gap-6 text-sm text-text-tertiary">
        <span>© 2026</span>
        <Link to="/privacy" className="hover:text-text-secondary transition-colors">Privacy</Link>
        <Link to="/terms" className="hover:text-text-secondary transition-colors">Terms</Link>
      </div>
    </div>
  </footer>
);

export default Footer;
