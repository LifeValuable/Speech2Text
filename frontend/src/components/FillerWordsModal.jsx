import React, { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';

const FillerWordsModal = ({ isOpen, onClose, onApply, findFillers, customFillers = [] }) => {
  const [found, setFound] = useState({});
  const [checked, setChecked] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    const result = findFillers(customFillers);
    setFound(result);
    const initial = {};
    Object.keys(result).forEach(k => { initial[k] = true; });
    setChecked(initial);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const totalWords = Object.values(found).reduce((sum, arr) => sum + arr.length, 0);
  const checkedKeys = Object.entries(checked).filter(([, v]) => v).map(([k]) => k);
  const checkedCount = checkedKeys.reduce((sum, k) => sum + (found[k]?.length || 0), 0);

  const handleApply = () => {
    onApply(checkedKeys);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={e => e.stopPropagation()}
        className="bg-bg-secondary rounded-2xl border border-border-secondary p-6 w-full max-w-lg shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-text-primary">Удаление слов-паразитов</h3>
            <p className="text-xs text-text-tertiary mt-0.5">
              {totalWords === 0
                ? 'Слова-паразиты не найдены в транскрипции'
                : `Найдено ${totalWords} ${totalWords === 1 ? 'вхождение' : totalWords < 5 ? 'вхождения' : 'вхождений'} ${Object.keys(found).length} ${Object.keys(found).length === 1 ? 'слова-паразита' : 'слов-паразитов'}`}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-bg-tertiary text-text-tertiary">
            <X size={16} />
          </button>
        </div>

        {totalWords === 0 ? (
          <p className="text-sm text-text-secondary text-center py-8">Слова-паразиты не обнаружены. Транскрипция выглядит чистой!</p>
        ) : (
          <>
            <div className="max-h-64 overflow-y-auto space-y-1.5 mb-4 pr-1">
              {Object.entries(found).map(([key, occurrences]) => (
                <label
                  key={key}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-bg-tertiary cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked[key] ?? false}
                    onChange={e => setChecked(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="accent-accent"
                  />
                  <span className="flex-1 text-sm text-text-primary font-medium">"{key}"</span>
                  <span className="text-xs text-text-tertiary tabular-nums">
                    {occurrences.length} {occurrences.length === 1 ? 'вхождение' : occurrences.length < 5 ? 'вхождения' : 'вхождений'}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border-secondary">
              <span className="text-xs text-text-tertiary">
                {checkedCount} {checkedCount === 1 ? 'вхождение будет скрыто' : checkedCount < 5 ? 'вхождения будут скрыты' : 'вхождений будут скрыты'} (восстановить через Отмену)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-text-secondary hover:bg-bg-tertiary rounded-lg transition-colors"
                >
                  Отмена
                </button>
                <button
                  onClick={handleApply}
                  disabled={checkedCount === 0}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-error text-white rounded-lg hover:bg-error/90 transition-colors disabled:opacity-40"
                >
                  <Trash2 size={14} />
                  Применить ({checkedCount})
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default FillerWordsModal;
