import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { FileAudio, Trash2, ExternalLink, Loader2, Pencil, Check, X } from 'lucide-react';
import Button from './ui/Button';
import Badge from './ui/Badge';
import Card from './ui/Card';

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (sec) => {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m === 0 ? `${s}с` : `${m}мин ${s}с`;
};

const truncate = (str, max = 42) =>
  str.length > max ? str.slice(0, max) + '…' : str;

const statusVariant = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') return { variant: 'success', label: 'Готово' };
  if (s === 'PROCESSING') return { variant: 'warning', label: 'Обработка' };
  return { variant: 'error', label: 'Ошибка' };
};

export const SkeletonCard = () => (
  <div className="bg-bg-secondary rounded-xl border border-border-secondary p-5 animate-pulse">
    <div className="flex items-start justify-between mb-3">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-bg-tertiary rounded-lg" />
        <div className="space-y-1.5">
          <div className="h-4 w-40 bg-bg-tertiary rounded" />
          <div className="h-3 w-24 bg-bg-tertiary rounded" />
        </div>
      </div>
      <div className="h-5 w-16 bg-bg-tertiary rounded-full" />
    </div>
    <div className="flex gap-2">
      <div className="h-8 w-16 bg-bg-tertiary rounded-lg" />
      <div className="h-8 w-16 bg-bg-tertiary rounded-lg" />
    </div>
  </div>
);

const TaskCard = ({ task, deletingId, onDelete, onRename, selected, onSelect }) => {
  const navigate = useNavigate();
  const { variant, label } = statusVariant(task.status);
  const isProcessing = (task.status || '').toUpperCase() === 'PROCESSING';
  const isCompleted = (task.status || '').toUpperCase() === 'COMPLETED';
  const isDeleting = deletingId === task.id;
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  const displayName = task.displayName || task.originalFilename || 'Неизвестный файл';

  const startEdit = () => {
    setEditValue(task.displayName || task.originalFilename || '');
    setEditing(true);
  };

  const confirmEdit = async () => {
    setEditing(false);
    if (onRename && editValue.trim() !== displayName) {
      await onRename(task.id, editValue.trim() || null);
    }
  };

  const cancelEdit = () => {
    setEditing(false);
    setEditValue('');
  };

  return (
    <motion.div
      key={task.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <Card className={`flex items-start justify-between gap-4 ${selected ? 'ring-2 ring-accent ring-offset-1' : ''}`}>
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {onSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onSelect(task.id)}
              className="w-4 h-4 rounded accent-accent shrink-0"
              onClick={(e) => e.stopPropagation()}
            />
          )}
          <div className="w-9 h-9 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
            <FileAudio size={17} className="text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') confirmEdit(); if (e.key === 'Escape') cancelEdit(); }}
                  onBlur={confirmEdit}
                  className="flex-1 bg-bg-tertiary border border-accent rounded px-2 py-0.5 text-sm text-text-primary focus:outline-none min-w-0"
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={confirmEdit}
                  className="p-1 text-success hover:bg-success-soft rounded"
                >
                  <Check size={13} />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={cancelEdit}
                  className="p-1 text-text-tertiary hover:bg-bg-tertiary rounded"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 group">
                <p
                  className="font-medium text-text-primary text-sm truncate cursor-text"
                  title={displayName}
                  onDoubleClick={startEdit}
                >
                  {truncate(displayName)}
                </p>
                <button
                  onClick={startEdit}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-text-tertiary hover:text-accent transition-all"
                  title="Переименовать"
                >
                  <Pencil size={12} />
                </button>
              </div>
            )}
            <p className="text-xs text-text-tertiary mt-0.5">
              {formatDate(task.createdAt)}
              {task.duration != null && <span> · {formatDuration(task.duration)}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={variant} dot>
            {isProcessing && <Loader2 size={10} className="animate-spin mr-1" />}
            {label}
          </Badge>
          {isCompleted ? (
            <Button size="sm" icon={ExternalLink} onClick={() => navigate(`/editor/${task.id}`)}>
              Открыть
            </Button>
          ) : (
            <Button size="sm" variant="secondary" icon={ExternalLink} disabled>
              Открыть
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            icon={Trash2}
            loading={isDeleting}
            disabled={isDeleting}
            onClick={() => onDelete(task.id)}
            className="text-text-tertiary hover:text-error hover:bg-error-soft"
            aria-label="Delete"
          />
        </div>
      </Card>
    </motion.div>
  );
};

export default TaskCard;
