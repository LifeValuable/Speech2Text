import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { Home } from 'lucide-react';
import Button from '../components/ui/Button';

const NotFound = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4 text-center transition-colors duration-300">
    <Helmet>
      <title>Страница не найдена — Transcriber Pro</title>
      <meta name="robots" content="noindex" />
    </Helmet>
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="text-7xl font-bold text-accent mb-2">404</p>
      <h1 className="text-2xl font-bold text-text-primary mb-2">Страница не найдена</h1>
      <p className="text-sm text-text-secondary mb-8 max-w-sm">
        Страница, которую вы ищете, не существует или была перемещена.
      </p>
      <Link to="/">
        <Button icon={Home}>На главную</Button>
      </Link>
    </motion.div>
  </div>
);

export default NotFound;
