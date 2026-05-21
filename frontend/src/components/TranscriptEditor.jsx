import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import AudioPlayer from './AudioPlayer';
import TranscriptView from './TranscriptView';
import { Mail } from 'lucide-react';
import { motion } from 'motion/react';
import Modal from './Modal';
import { useToast } from './Toast';

// Static color palette — all classes must be literal strings for Tailwind v4
const SPEAKER_PALETTE = [
  { pill: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500',    active: 'ring-blue-400'    },
  { pill: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500', active: 'ring-emerald-400' },
  { pill: 'bg-violet-100 text-violet-700', dot: 'bg-violet-500',  active: 'ring-violet-400'  },
  { pill: 'bg-amber-100 text-amber-700',  dot: 'bg-amber-500',   active: 'ring-amber-400'   },
  { pill: 'bg-rose-100 text-rose-700',    dot: 'bg-rose-500',    active: 'ring-rose-400'    },
  { pill: 'bg-cyan-100 text-cyan-700',    dot: 'bg-cyan-500',    active: 'ring-cyan-400'    },
];

const downloadBlob = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const toSrtTime = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60), ms = Math.round((s % 1) * 1000);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')},${String(ms).padStart(3,'0')}`;
};
const toVttTime = (s) => toSrtTime(s).replace(',', '.');

const TranscriptEditor = ({ transcriptData, audioSrc }) => {
  const playerRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [editedParagraphs, setEditedParagraphs] = useState(transcriptData.paragraphs);
  // speakerNames: original key → display name
  const [speakerNames, setSpeakerNames] = useState(() =>
    Object.fromEntries((transcriptData.speakers || []).map(s => [s, s]))
  );
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [hasExported, setHasExported] = useState(false);
  const addToast = useToast();

  useEffect(() => {
    setEditedParagraphs(transcriptData.paragraphs);
    setSpeakerNames(Object.fromEntries((transcriptData.speakers || []).map(s => [s, s])));
  }, [transcriptData]);

  // speaker → palette index
  const speakerColorMap = useMemo(() => {
    const speakers = transcriptData.speakers || [];
    return Object.fromEntries(speakers.map((s, i) => [s, i % SPEAKER_PALETTE.length]));
  }, [transcriptData.speakers]);

  // RAF-based currentTime sync
  useEffect(() => {
    let rafId;
    const tick = () => {
      if (playerRef.current) setCurrentTime(playerRef.current.currentTime);
      rafId = requestAnimationFrame(tick);
    };
    if (isPlaying) rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Space = play/pause
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && !e.target.isContentEditable) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTogglePlay = useCallback(() => {
    if (!playerRef.current) return;
    if (isPlaying) { playerRef.current.pause(); setIsPlaying(false); }
    else { playerRef.current.play(); setIsPlaying(true); }
  }, [isPlaying]);

  const handleWordClick = useCallback((time) => {
    if (playerRef.current) { playerRef.current.seek(time); setCurrentTime(time); }
  }, []);

  const handleWordEdit = useCallback((pi, wi, newText) => {
    setEditedParagraphs(prev => {
      const updated = prev.map(p => ({ ...p, words: [...p.words] }));
      updated[pi].words[wi] = { ...updated[pi].words[wi], word: newText };
      return updated;
    });
  }, []);

  // Only update display names, not the paragraph data
  const handleSpeakerRename = useCallback((originalKey, newName) => {
    setSpeakerNames(prev => ({ ...prev, [originalKey]: newName }));
  }, []);

  const resolvedParagraphs = useMemo(() =>
    editedParagraphs.map(p => ({ ...p, speaker: speakerNames[p.speaker] ?? p.speaker })),
    [editedParagraphs, speakerNames]
  );

  const handleExport = useCallback((format) => {
    const paragraphs = resolvedParagraphs;
    let content = '', mime = 'text/plain', filename = 'transcript';

    if (format === 'txt') {
      content = paragraphs.map(p => `[${p.speaker}]\n${p.words.map(w => w.word).join(' ')}`).join('\n\n');
      filename += '.txt';
    } else if (format === 'srt') {
      content = paragraphs.map((p, i) =>
        `${i + 1}\n${toSrtTime(p.start)} --> ${toSrtTime(p.end)}\n[${p.speaker}] ${p.words.map(w => w.word).join(' ')}`
      ).join('\n\n');
      filename += '.srt';
    } else if (format === 'vtt') {
      content = 'WEBVTT\n\n' + paragraphs.map(p =>
        `${toVttTime(p.start)} --> ${toVttTime(p.end)}\n<v ${p.speaker}>${p.words.map(w => w.word).join(' ')}</v>`
      ).join('\n\n');
      filename += '.vtt';
    } else if (format === 'json') {
      content = JSON.stringify({ speakers: Object.values(speakerNames), paragraphs }, null, 2);
      mime = 'application/json';
      filename += '.json';
    }

    downloadBlob(content, filename, mime);
    addToast(`Exported as ${format.toUpperCase()}`, 'success');

    if (!hasExported && !sessionStorage.getItem('emailPopupShown')) {
      setShowEmailModal(true);
      setHasExported(true);
      sessionStorage.setItem('emailPopupShown', 'true');
    }
  }, [resolvedParagraphs, speakerNames, hasExported, addToast]);

  const handleEmailSubmit = async () => {
    if (!email) return;
    try {
      await fetch('/api/interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setShowEmailModal(false);
      setEmail('');
      addToast("You're on the list! 🎉", 'success');
    } catch {
      addToast('Failed to submit email. Try again.', 'error');
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6">
      <AudioPlayer
        ref={playerRef}
        src={audioSrc}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        className="mb-6"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Transcript */}
        <div className="lg:col-span-3">
          <TranscriptView
            paragraphs={resolvedParagraphs}
            originalParagraphs={editedParagraphs}
            currentTime={currentTime}
            onWordClick={handleWordClick}
            onWordEdit={handleWordEdit}
            onSpeakerRename={handleSpeakerRename}
            speakerNames={speakerNames}
            speakerColorMap={speakerColorMap}
            palette={SPEAKER_PALETTE}
          />
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          {/* Speakers */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3 text-sm uppercase tracking-wide">Speakers</h3>
            <div className="space-y-2">
              {(transcriptData.speakers || []).map((originalKey) => {
                const palette = SPEAKER_PALETTE[speakerColorMap[originalKey] ?? 0];
                return (
                  <div key={originalKey} className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} />
                    <input
                      value={speakerNames[originalKey] ?? originalKey}
                      onChange={(e) => handleSpeakerRename(originalKey, e.target.value)}
                      className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
                      aria-label={`Rename speaker ${originalKey}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Export */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-3 text-sm uppercase tracking-wide">Export</h3>
            <div className="grid grid-cols-2 gap-2">
              {['txt', 'srt', 'vtt', 'json'].map(fmt => (
                <motion.button
                  key={fmt}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleExport(fmt)}
                  className="py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  {fmt.toUpperCase()}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Early Access CTA */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-4 border border-indigo-100 shadow-sm">
            <h3 className="font-semibold text-indigo-900 mb-1 text-sm">Get Early Access</h3>
            <p className="text-xs text-indigo-600 mb-3">Unlimited transcriptions + launch notifications.</p>
            <button
              onClick={() => setShowEmailModal(true)}
              className="w-full py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-semibold"
            >
              Subscribe
            </button>
          </div>
        </aside>
      </div>

      <Modal isOpen={showEmailModal} onClose={() => setShowEmailModal(false)} title="Get Early Access">
        <p className="text-gray-600 mb-4 text-sm">Leave your email to receive unlimited access and be notified when we launch.</p>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleEmailSubmit()}
          placeholder="your@email.com"
          autoFocus
          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
        />
        <div className="flex gap-2 justify-end">
          <button onClick={() => setShowEmailModal(false)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-xl text-sm transition-colors">
            Cancel
          </button>
          <button onClick={handleEmailSubmit} className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors text-sm font-semibold flex items-center gap-1.5">
            <Mail size={15} /> Send
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default TranscriptEditor;
