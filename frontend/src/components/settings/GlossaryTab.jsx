import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '../Toast';
import { getGlossary, saveGlossary } from '../../api/user';

const DEFAULT_FILLERS = [
  'um', 'uh', 'like', 'you know', 'i mean', 'kind of', 'sort of',
  'basically', 'literally', 'actually', 'right', 'okay', 'so',
];

const GlossaryTab = () => {
  const addToast = useToast();
  const [entries, setEntries] = useState([{ wrong: '', correct: '' }]);
  const [fillers, setFillers] = useState([]);
  const [newFiller, setNewFiller] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getGlossary()
      .then(res => {
        if (res.data.entries?.length) setEntries(res.data.entries.map(e => ({ wrong: e.wrong, correct: e.correct })));
        if (res.data.fillers?.length) setFillers(res.data.fillers);
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const validEntries = entries.filter(e => e.wrong.trim() && e.correct.trim());
      await saveGlossary({ entries: validEntries, fillers });
      addToast('Глоссарий сохранён', 'success');
    } catch {
      addToast('Не удалось сохранить глоссарий', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateEntry = (i, field, value) => {
    setEntries(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: value } : e));
  };

  const removeEntry = (i) => {
    setEntries(prev => prev.filter((_, idx) => idx !== i));
  };

  const addEntry = () => {
    setEntries(prev => [...prev, { wrong: '', correct: '' }]);
  };

  const addFiller = () => {
    const val = newFiller.trim().toLowerCase();
    if (val && !fillers.includes(val)) {
      setFillers(prev => [...prev, val]);
      setNewFiller('');
    }
  };

  const removeFiller = (f) => setFillers(prev => prev.filter(x => x !== f));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-text-primary mb-1">Глоссарий</h2>
        <p className="text-sm text-text-secondary mb-4">
          Автоматически исправляйте повторяющиеся ошибки при загрузке транскрипций.
        </p>

        <div className="space-y-2 mb-3">
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs text-text-tertiary font-medium px-1">
            <span>Неверно</span>
            <span>Верно</span>
            <span />
          </div>
          {entries.map((entry, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <input
                type="text"
                value={entry.wrong}
                onChange={e => updateEntry(i, 'wrong', e.target.value)}
                placeholder="Байдин"
                className="bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
              />
              <input
                type="text"
                value={entry.correct}
                onChange={e => updateEntry(i, 'correct', e.target.value)}
                placeholder="Байден"
                className="bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
              />
              <button
                onClick={() => removeEntry(i)}
                className="p-2 text-text-tertiary hover:text-error hover:bg-error-soft rounded-lg transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addEntry}
          className="flex items-center gap-1.5 text-sm text-accent hover:text-accent-hover transition-colors"
        >
          <Plus size={14} /> Добавить
        </button>
      </div>

      <div className="border-t border-border-secondary pt-6">
        <h3 className="text-sm font-semibold text-text-primary mb-1">Свои слова-паразиты</h3>
        <p className="text-xs text-text-secondary mb-3">
          Добавляются к стандартному списку в инструменте «Очистить паразиты».
        </p>

        <div className="flex flex-wrap gap-2 mb-3">
          {fillers.map(f => (
            <span
              key={f}
              className="flex items-center gap-1 px-2.5 py-1 bg-bg-tertiary border border-border-secondary rounded-full text-xs text-text-primary"
            >
              {f}
              <button onClick={() => removeFiller(f)} className="text-text-tertiary hover:text-error transition-colors">
                <Trash2 size={10} />
              </button>
            </span>
          ))}
          {fillers.length === 0 && (
            <span className="text-xs text-text-tertiary">Пока нет пользовательских паразитов.</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newFiller}
            onChange={e => setNewFiller(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addFiller()}
            placeholder="напр. эм"
            className="flex-1 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition max-w-xs"
          />
          <button
            onClick={addFiller}
            className="px-3 py-2 text-sm bg-bg-tertiary border border-border-secondary rounded-lg hover:border-accent/40 hover:text-accent transition-colors"
          >
            Добавить
          </button>
        </div>

        <div className="mt-3">
          <p className="text-xs text-text-tertiary mb-2">Стандартные паразиты (всегда активны):</p>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_FILLERS.map(f => (
              <span key={f} className="px-2 py-0.5 bg-bg-tertiary text-xs text-text-tertiary rounded-full border border-border-secondary">
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="px-6 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-hover disabled:opacity-50 transition-colors text-sm font-semibold"
      >
        {saving ? 'Сохраняем…' : 'Сохранить глоссарий'}
      </button>
    </div>
  );
};

export default GlossaryTab;
