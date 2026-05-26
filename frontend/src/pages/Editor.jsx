import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getTaskStatus, getTaskStatusAuth, getTranscript, getAudio, shareTask } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import TranscriptEditor from '../components/TranscriptEditor';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, LogIn, Mic, Moon, Sun, Share2, Copy, Check, X } from 'lucide-react';
import Button from '../components/ui/Button';
import { useToast } from '../components/Toast';

const ShareModal = ({ shareToken, onClose }) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/share/${shareToken}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-bg-secondary rounded-2xl border border-border-secondary p-6 w-full max-w-md shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-text-primary">Share transcript</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-bg-tertiary text-text-tertiary">
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-text-secondary mb-4">
          Anyone with this link can view the transcript (read-only, no login required).
        </p>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={shareUrl}
            className="flex-1 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary font-mono truncate focus:outline-none"
          />
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent-hover transition-colors shrink-0"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const Editor = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const addToast = useToast();
  const [data, setData] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [status, setStatus] = useState('processing');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [shareToken, setShareToken] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await (isAuthenticated ? getTaskStatusAuth(taskId) : getTaskStatus(taskId));
        const d = res.data;
        const s = (d.status || '').toLowerCase();
        setStatus(s);
        setProgress(d.progress || 0);

        if (s === 'completed') {
          clearInterval(interval);
          if (!isAuthenticated) {
            setNeedsAuth(true);
            return;
          }
          const transcriptRes = await getTranscript(taskId);
          setData(transcriptRes.data);
        } else if (s === 'pending_auth') {
          clearInterval(interval);
          setNeedsAuth(true);
        } else if (s === 'failed') {
          setError('Transcription failed. Please try again.');
          clearInterval(interval);
        }
      } catch {
        setError('Network error. Please refresh the page.');
        clearInterval(interval);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [taskId, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && needsAuth) {
      setNeedsAuth(false);
      getTranscript(taskId)
        .then((res) => setData(res.data))
        .catch(() => setError('Failed to load transcript.'));
    }
  }, [isAuthenticated, needsAuth, taskId]);

  useEffect(() => {
    if (!data) return;
    let objectUrl;
    getAudio(taskId)
      .then((res) => {
        objectUrl = URL.createObjectURL(res.data);
        setAudioUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data, taskId]);

  useEffect(() => {
    document.title = 'Transcriber Pro — Editor';
    return () => { document.title = 'Transcriber Pro — Speech to Text'; };
  }, []);

  const handleShare = async () => {
    if (shareToken) {
      setShowShareModal(true);
      return;
    }
    setSharing(true);
    try {
      const res = await shareTask(taskId);
      setShareToken(res.data.shareToken);
      setShowShareModal(true);
    } catch {
      addToast('Failed to create share link', 'error');
    } finally {
      setSharing(false);
    }
  };

  // Processing screen
  if (status === 'processing') {
    return (
      <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-20 h-20 rounded-2xl bg-accent-soft flex items-center justify-center mx-auto mb-6"
          >
            <Mic size={36} className="text-accent" />
          </motion.div>
          <h2 className="text-2xl font-bold text-text-primary mb-2">Transcribing your audio</h2>
          <p className="text-text-secondary mb-8 text-sm">This may take a few minutes depending on the file size.</p>
          <div className="h-1.5 bg-bg-tertiary rounded-full overflow-hidden mb-3">
            <motion.div
              className="h-full bg-accent rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
          <p className="text-text-tertiary text-sm tabular-nums">{progress}%</p>
        </motion.div>
      </div>
    );
  }

  // Auth required
  if (needsAuth) {
    const isReady = status === 'completed';
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-bg-secondary rounded-2xl shadow-xl border border-border-secondary p-10 text-center max-w-sm w-full"
        >
          <div className="text-5xl mb-4">{isReady ? '✅' : '📁'}</div>
          <h2 className="text-xl font-bold text-text-primary mb-2">
            {isReady ? 'Transcript ready!' : 'File received!'}
          </h2>
          <p className="text-sm text-text-secondary mb-6">
            {isReady
              ? 'Sign in or create a free account to view and download your transcript.'
              : 'Sign in or create a free account to start transcription.'}
          </p>
          <Link
            to="/login"
            state={{ from: { pathname: `/editor/${taskId}` } }}
            className="block w-full mb-3"
          >
            <Button className="w-full" icon={LogIn}>
              {isReady ? 'Sign in to view' : 'Sign in to transcribe'}
            </Button>
          </Link>
          <Link
            to="/register"
            className="block w-full"
          >
            <Button variant="secondary" className="w-full">
              Create free account
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-5xl mb-4">❌</div>
          <h2 className="text-xl font-bold text-text-primary mb-2">Something went wrong</h2>
          <p className="text-text-secondary mb-6 text-sm">{error}</p>
          <Link to="/">
            <Button variant="danger">Try again</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-bg-primary transition-colors duration-300">
      {/* Toolbar */}
      <header className="sticky top-0 z-30 glass border-b border-border-secondary">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors text-sm font-medium shrink-0"
          >
            <ArrowLeft size={18} />
            Back
          </Link>
          <h1 className="text-sm font-bold text-text-primary truncate">Transcript Editor</h1>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-text-tertiary hidden sm:block">
              Space to play/pause · Click word to seek
            </span>
            {isAuthenticated && (
              <button
                onClick={handleShare}
                disabled={sharing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-border-primary text-text-secondary hover:text-text-primary hover:border-border-secondary transition-colors"
                title="Share transcript"
              >
                <Share2 size={13} />
                {sharing ? 'Sharing...' : 'Share'}
              </button>
            )}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <TranscriptEditor
        transcriptData={data}
        audioSrc={audioUrl}
        onShare={handleShare}
        taskCompleted={status === 'completed'}
      />

      <AnimatePresence>
        {showShareModal && shareToken && (
          <ShareModal shareToken={shareToken} onClose={() => setShowShareModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Editor;
