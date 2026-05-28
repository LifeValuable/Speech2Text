import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Quote } from 'lucide-react';
import { getRandomReviews } from '../../api';

const ReviewCard = ({ review, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    className="bg-bg-secondary border border-border-secondary rounded-2xl p-6 flex flex-col gap-4"
  >
    <Quote size={20} className="text-accent opacity-60 shrink-0" />
    <p className="text-sm text-text-secondary leading-relaxed flex-1">{review.body}</p>
    <div className="flex items-center gap-2 pt-2 border-t border-border-secondary">
      <div className="w-8 h-8 rounded-full bg-accent-soft flex items-center justify-center text-accent text-xs font-bold">
        {review.authorName.charAt(0).toUpperCase()}
      </div>
      <div>
        <p className="text-xs font-semibold text-text-primary">{review.authorName}</p>
        <p className="text-xs text-text-tertiary">{review.authorEmailDisplay}</p>
      </div>
    </div>
  </motion.div>
);

const ReviewsSection = () => {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    getRandomReviews(3).then((res) => setReviews(res.data)).catch(() => {});
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <h2 className="text-2xl sm:text-3xl font-bold text-text-primary mb-2">Что говорят пользователи</h2>
          <p className="text-text-secondary text-sm">
            Реальные отзывы реальных пользователей.{' '}
            <Link to="/reviews" className="text-accent hover:underline">Все отзывы</Link>
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((r, i) => (
            <ReviewCard key={r.id} review={r} delay={i * 0.1} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;
