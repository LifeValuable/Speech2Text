import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { Loader2, Quote } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Button from '../components/ui/Button';
import ReviewModal from '../components/ReviewModal';
import { getApprovedReviews } from '../api';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 12;

const ReviewCard = ({ review }) => (
  <div className="bg-bg-secondary border border-border-secondary rounded-2xl p-5 flex flex-col gap-3">
    <Quote size={18} className="text-accent opacity-50 shrink-0" />
    <p className="text-sm text-text-secondary leading-relaxed flex-1">{review.body}</p>
    <div className="flex items-center gap-2 pt-2 border-t border-border-secondary">
      <div className="w-7 h-7 rounded-full bg-accent-soft flex items-center justify-center text-accent text-xs font-bold shrink-0">
        {review.authorName.charAt(0).toUpperCase()}
      </div>
      <div>
        <p className="text-xs font-semibold text-text-primary">{review.authorName}</p>
        <p className="text-xs text-text-tertiary">{review.authorEmailDisplay}</p>
      </div>
    </div>
  </div>
);

const Reviews = () => {
  const { isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = (p) => {
    setLoading(true);
    getApprovedReviews(p, PAGE_SIZE)
      .then((res) => {
        setReviews(res.data.content);
        setTotalPages(res.data.totalPages);
        setPage(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(0); }, []);

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Отзывы — Transcriber Pro</title>
        <meta name="description" content="Читайте отзывы пользователей Transcriber Pro." />
      </Helmet>
      <Nav />

      <main className="flex-1 max-w-5xl mx-auto px-4 py-12 w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10 flex items-end justify-between gap-4 flex-wrap"
        >
          <div>
            <h1 className="text-3xl font-bold text-text-primary mb-1">Отзывы пользователей</h1>
            <p className="text-text-secondary text-sm">Реальные отзывы реальных пользователей</p>
          </div>
          {isAuthenticated && (
            <Button onClick={() => setShowModal(true)} size="sm">
              Оставить отзыв
            </Button>
          )}
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="text-text-tertiary animate-spin" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-16 text-text-secondary">
            <Quote size={40} className="mx-auto mb-4 opacity-30" />
            <p>Пока нет отзывов. Поделитесь своим опытом первым!</p>
            {isAuthenticated && (
              <Button onClick={() => setShowModal(true)} size="sm" className="mt-4">
                Оставить отзыв
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => load(page - 1)}
                >
                  Назад
                </Button>
                <span className="text-sm text-text-tertiary">
                  Страница {page + 1} из {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => load(page + 1)}
                >
                  Вперёд
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      <ReviewModal isOpen={showModal} onClose={() => setShowModal(false)} />
      <Footer />
    </div>
  );
};

export default Reviews;
