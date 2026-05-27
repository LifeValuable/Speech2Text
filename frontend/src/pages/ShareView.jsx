import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Loader2, AlertCircle, FileAudio, Copy, Check, Mic } from 'lucide-react';
import { getSharedTask } from '../api';

const SPEAKER_COLORS = [
  'text-violet-500',
  'text-emerald-500',
  'text-blue-500',
  'text-amber-500',
  'text-rose-500',
  'text-cyan-500',
];

const mergeAdjacent = (paragraphs) => {
  if (!paragraphs || paragraphs.length <= 1) return paragraphs ?? [];
  const merged = [];
  for (const p of paragraphs) {
    const last = merged[merged.length - 1];
    if (last && last.speaker === p.speaker) {
      last.words = [...last.words, ...p.words];
      last.end = p.end;
    } else {
      merged.push({ ...p, words: [...p.words] });
    }
  }
  return merged;
};

const ShareView = () => {
  const { shareToken } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getSharedTask(shareToken)
      .then((res) => setData(res.data))
      .catch(() => setError('This shared transcript is not available or the link has expired.'))
      .finally(() => setLoading(false));
  }, [shareToken]);

  // Poll for updates every 20 seconds so edits from the editor appear automatically
  useEffect(() => {
    const id = setInterval(() => {
      getSharedTask(shareToken)
        .then((res) => setData(res.data))
        .catch(() => {});
    }, 20000);
    return () => clearInterval(id);
  }, [shareToken]);

  const plainText = () => {
    if (!data?.result?.paragraphs) return '';
    return data.result.paragraphs
      .map((p) => p.words?.map((w) => w.word).join(' ') ?? '')
      .join('\n\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const filename = data?.displayName || data?.originalFilename || 'Shared transcript';

  // useMemo must be called unconditionally — before any early returns
  const paragraphs = useMemo(
    () => mergeAdjacent(data?.result?.paragraphs ?? []),
    [data]
  );

  const speakerColorMap = useMemo(() => {
    const map = {};
    let idx = 0;
    paragraphs.forEach(p => {
      if (p.speaker != null && !(p.speaker in map)) {
        map[p.speaker] = SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
        idx++;
      }
    });
    return map;
  }, [paragraphs]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 size={28} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center gap-4 px-4">
        <AlertCircle size={40} className="text-error" />
        <p className="text-text-secondary text-center max-w-sm">{error}</p>
        <Link to="/" className="text-accent hover:underline text-sm">← Back to Transcriber Pro</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>{filename} — Transcriber Pro</title>
        <meta name="description" content={`Shared transcript: ${filename}`} />
        <meta name="robots" content="noindex" />
      </Helmet>

      {/* Header */}
      <header className="border-b border-border-secondary bg-bg-secondary">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-text-primary font-bold text-sm">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <Mic size={14} className="text-white" />
            </div>
            Transcriber Pro
          </Link>
          <span className="text-xs text-text-tertiary">Read-only shared transcript</span>
        </div>
      </header>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-accent-soft flex items-center justify-center shrink-0">
              <FileAudio size={20} className="text-accent" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-text-primary truncate">{filename}</h1>
              {data?.duration && (
                <p className="text-xs text-text-tertiary mt-0.5">
                  {Math.floor(data.duration / 60)}m {Math.round(data.duration % 60)}s
                </p>
              )}
            </div>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-bg-secondary border border-border-secondary text-text-secondary hover:text-text-primary hover:border-border-primary transition-colors shrink-0"
          >
            {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy text'}
          </button>
        </div>

        <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-5">
          {paragraphs.length === 0 ? (
            <p className="text-sm text-text-tertiary text-center py-8">No transcript content available.</p>
          ) : (
            paragraphs.map((p, i) => (
              <div key={i} className="space-y-1">
                {p.speaker != null && (
                  <p className={`text-xs font-semibold uppercase tracking-wide ${speakerColorMap[p.speaker] ?? 'text-accent'}`}>
                    {p.speaker}
                  </p>
                )}
                <p className="text-sm text-text-primary leading-relaxed">
                  {p.words?.map((w) => w.word).join(' ')}
                </p>
                {p.start != null && (
                  <p className="text-xs text-text-tertiary tabular-nums">
                    {formatTime(p.start)} – {formatTime(p.end)}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-tertiary text-center mt-6">
          Shared via{' '}
          <Link to="/" className="text-accent hover:underline">Transcriber Pro</Link>
          {' '}— AI-powered speech-to-text
        </p>
      </div>
    </div>
  );
};

const formatTime = (sec) => {
  if (sec == null) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export default ShareView;
