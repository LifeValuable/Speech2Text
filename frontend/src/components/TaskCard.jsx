import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { FileAudio, Trash2, ExternalLink, Loader2 } from 'lucide-react';
import Button from './ui/Button';
import Badge from './ui/Badge';
import Card from './ui/Card';

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (sec) => {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m === 0 ? `${s}s` : `${m}min ${s}s`;
};

const truncate = (str, max = 42) =>
  str.length > max ? str.slice(0, max) + '…' : str;

const statusVariant = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') return { variant: 'success', label: 'Done' };
  if (s === 'PROCESSING') return { variant: 'warning', label: 'Processing' };
  return { variant: 'error', label: 'Error' };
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

const TaskCard = ({ task, deletingId, onDelete }) => {
  const navigate = useNavigate();
  const { variant, label } = statusVariant(task.status);
  const isProcessing = (task.status || '').toUpperCase() === 'PROCESSING';
  const isCompleted = (task.status || '').toUpperCase() === 'COMPLETED';
  const isDeleting = deletingId === task.id;

  return (
    <motion.div
      key={task.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <Card className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
            <FileAudio size={17} className="text-accent" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-text-primary text-sm truncate" title={task.originalFilename}>
              {truncate(task.originalFilename || 'Unknown file')}
            </p>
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
              Open
            </Button>
          ) : (
            <Button size="sm" variant="secondary" icon={ExternalLink} disabled>
              Open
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
