import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle, Paperclip, X } from 'lucide-react';
import Modal from './Modal';
import Input from './ui/Input';
import Button from './ui/Button';
import { submitBugReport } from '../api';

const BugReportModal = ({ isOpen, onClose }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const fileRef = useRef(null);

  const reset = () => {
    setSubject(''); setBody(''); setContactEmail('');
    setScreenshot(null); setError(''); setDone(false); setLoading(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) { setError('Допустимы только изображения JPEG, PNG, GIF или WEBP.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Изображение должно быть не более 10 МБ.'); return; }
    setScreenshot(file);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!subject.trim()) { setError('Введите тему обращения.'); return; }
    if (!body.trim()) { setError('Опишите проблему.'); return; }

    const formData = new FormData();
    formData.append('subject', subject.trim());
    formData.append('body', body.trim());
    if (contactEmail.trim()) formData.append('contactEmail', contactEmail.trim());
    if (screenshot) formData.append('screenshot', screenshot);

    setLoading(true);
    try {
      await submitBugReport(formData);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось отправить. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Сообщить об ошибке" maxWidth="max-w-lg">
      {done ? (
        <div className="text-center py-4">
          <div className="w-12 h-12 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-3">
            <CheckCircle size={24} className="text-success" />
          </div>
          <p className="text-text-primary font-semibold mb-1">Отчёт отправлен!</p>
          <p className="text-sm text-text-secondary mb-5">Спасибо — мы разберёмся в ближайшее время.</p>
          <Button onClick={handleClose} size="sm">Закрыть</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Тема"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Краткое описание проблемы"
            required
            maxLength={255}
          />

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Описание</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Что произошло? Что ожидалось? Шаги для воспроизведения..."
              required
              maxLength={5000}
              rows={5}
              className="w-full bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent resize-none placeholder:text-text-tertiary"
            />
            <p className="text-xs text-text-tertiary text-right">{body.length}/5000</p>
          </div>

          <Input
            label="Email для связи (необязательно)"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="вы@example.com"
          />

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">Скриншот (необязательно)</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="hidden"
              onChange={handleFile}
            />
            {screenshot ? (
              <div className="flex items-center gap-2 p-2 bg-bg-tertiary rounded-lg border border-border-primary">
                <Paperclip size={14} className="text-text-tertiary shrink-0" />
                <span className="text-xs text-text-secondary flex-1 truncate">{screenshot.name}</span>
                <button
                  type="button"
                  onClick={() => { setScreenshot(null); if (fileRef.current) fileRef.current.value = ''; }}
                  className="text-text-tertiary hover:text-text-primary"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 text-xs text-text-tertiary hover:text-text-primary border border-dashed border-border-primary rounded-lg px-3 py-2 w-full transition-colors"
              >
                <Paperclip size={14} />
                Прикрепить скриншот (JPEG, PNG, до 10 МБ)
              </button>
            )}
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
            <Button type="submit" loading={loading} className="flex-1">Отправить</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default BugReportModal;
