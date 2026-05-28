import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import Modal from './Modal';
import Button from './ui/Button';
import { submitReview } from '../api';

const ReviewModal = ({ isOpen, onClose }) => {
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const reset = () => { setBody(''); setError(''); setDone(false); setLoading(false); };
  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!body.trim() || body.length < 10) { setError('Напишите не менее 10 символов.'); return; }

    setLoading(true);
    try {
      await submitReview(body.trim());
      setDone(true);
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Вы уже оставили отзыв недавно. Попробуйте завтра.');
      } else {
        setError(err.response?.data?.error || 'Не удалось отправить. Попробуйте позже.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Оставить отзыв" maxWidth="max-w-md">
      {done ? (
        <div className="text-center py-4">
          <div className="w-12 h-12 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-3">
            <CheckCircle size={24} className="text-success" />
          </div>
          <p className="text-text-primary font-semibold mb-1">Спасибо!</p>
          <p className="text-sm text-text-secondary mb-5">Ваш отзыв отправлен и появится после проверки модератором.</p>
          <Button onClick={handleClose} size="sm">Закрыть</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-text-secondary">
            Поделитесь впечатлениями о Transcriber Pro. Отзывы публикуются после модерации.
          </p>

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Ваш отзыв</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Расскажите о своём опыте использования..."
              required
              maxLength={2000}
              rows={5}
              autoFocus
              className="w-full bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent resize-none placeholder:text-text-tertiary"
            />
            <p className="text-xs text-text-tertiary text-right">{body.length}/2000</p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                className="flex items-start gap-2 text-error text-sm bg-error-soft rounded-xl px-3 py-2.5"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" onClick={handleClose} className="flex-1">Отмена</Button>
            <Button type="submit" loading={loading} className="flex-1">Отправить отзыв</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ReviewModal;
