import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { uploadFile, uploadFileAuth } from '../api';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { UploadCloud, Upload, Cpu, FileEdit, Users, Clock, Shield, Check, Mic } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a', 'audio/m4a'];
const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] },
});

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const validateFile = useCallback((f) => {
    if (!f) return;
    if (!VALID_TYPES.includes(f.type)) {
      setError('Unsupported format. Please use MP3, WAV, or M4A.');
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setError('File is too large. Maximum size is 500 MB.');
      return;
    }
    setFile(f);
    setError(null);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    validateFile(e.dataTransfer.files[0]);
  }, [validateFile]);

  const handleUpload = useCallback(async () => {
    if (!file || !agreed) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadFn = isAuthenticated ? uploadFileAuth : uploadFile;
      const response = await uploadFn(formData, {
        onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate(`/editor/${response.data.taskId}`);
    } catch (err) {
      const s = err.response?.status;
      if (s === 413) setError('File is too large. Maximum size is 500 MB.');
      else if (s === 429) setError('Too many requests. Please try again later.');
      else if (s === 403) setError('Monthly limit exceeded. Please upgrade your plan.');
      else if (s === 400) setError('Invalid audio format. Please use MP3, WAV, or M4A.');
      else setError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [file, agreed, isAuthenticated, navigate]);

  useEffect(() => { document.title = 'Transcriber Pro — Speech to Text'; }, []);

  return (
    <div className="min-h-screen bg-bg-primary bg-noise flex flex-col">
      <Helmet>
        <title>Transcriber Pro — Fast, accurate speech to text</title>
        <meta name="description" content="Upload audio and get accurate transcripts in minutes with speaker diarization, an inline editor, and multiple export formats." />
      </Helmet>
      <Nav />

      {/* ── HERO ──────────────────────────────────── */}
      <section className="relative pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          {/* Animated mic icon */}
          <motion.div
            {...fadeUp(0)}
            className="inline-flex mb-8"
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-2xl bg-accent-soft flex items-center justify-center"
            >
              <Mic size={36} className="text-accent" />
            </motion.div>
          </motion.div>

          <motion.h1 {...fadeUp(0.1)} className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-text-primary leading-[1.08] tracking-tight mb-6">
            Speech to text,{' '}
            <span className="text-gradient">in minutes</span>
          </motion.h1>

          <motion.p {...fadeUp(0.2)} className="text-lg sm:text-xl text-text-secondary max-w-xl mx-auto mb-10 leading-relaxed">
            Upload your audio and get accurate transcripts with speaker labels, timestamps, and an interactive editor — no signup required.
          </motion.p>

          {/* ── UPLOAD ZONE ────────────────────────── */}
          <motion.div {...fadeUp(0.3)} className="max-w-2xl mx-auto">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('hero-file-input')?.click()}
              className={`
                relative border-2 border-dashed rounded-2xl p-12 cursor-pointer
                transition-all duration-300 ease-spring
                ${dragOver
                  ? 'border-accent bg-accent-soft scale-[1.02] shadow-glow'
                  : file
                    ? 'border-success bg-success-soft'
                    : 'border-border-primary hover:border-accent/50 hover:bg-accent-soft/30'
                }
              `}
            >
              {file ? (
                <div className="flex flex-col items-center gap-3">
                  <span className="text-4xl">
                    {file.type?.includes('wav') ? '🎵' : file.type?.includes('mp4') || file.type?.includes('m4a') ? '🍎' : '🎧'}
                  </span>
                  <p className="font-semibold text-text-primary">{file.name}</p>
                  <p className="text-sm text-text-secondary">{formatSize(file.size)} · {file.type?.split('/')[1]?.toUpperCase()}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <motion.div
                    animate={dragOver ? { y: [-2, 2, -2], transition: { repeat: Infinity, duration: 1.5 } } : {}}
                  >
                    <UploadCloud size={48} className="text-text-tertiary" />
                  </motion.div>
                  <p className="font-semibold text-text-primary text-lg">Drop your audio file here</p>
                  <p className="text-sm text-text-secondary">or click to browse · MP3, WAV, M4A · up to 500 MB</p>
                </div>
              )}
              <input
                id="hero-file-input"
                type="file"
                accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/m4a"
                className="hidden"
                onChange={(e) => validateFile(e.target.files[0])}
              />
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-4 p-3 bg-error-soft text-error rounded-xl text-sm font-medium"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Upload progress */}
            {uploading && (
              <div className="mt-4">
                <div className="h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-accent rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-xs text-text-tertiary mt-2 text-center">{uploadProgress}% uploaded</p>
              </div>
            )}

            {/* Terms + Button */}
            {file && !uploading && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-6 space-y-4"
              >
                <label className="flex items-center justify-center gap-2.5 text-sm text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="accent-accent rounded"
                  />
                  I agree to the Terms of Service and Privacy Policy
                </label>
                <Button
                  onClick={handleUpload}
                  disabled={!agreed}
                  size="lg"
                  className="w-full"
                >
                  <Mic size={18} />
                  Transcribe my audio
                </Button>
              </motion.div>
            )}
          </motion.div>

          {/* Trust badges */}
          <motion.div {...fadeUp(0.5)} className="mt-10 flex items-center justify-center gap-6 text-xs text-text-tertiary">
            <span className="flex items-center gap-1.5">
              <Shield size={14} /> Auto-deleted after 24h
            </span>
            <span className="w-1 h-1 rounded-full bg-border-primary" />
            <span className="flex items-center gap-1.5">
              <Check size={14} /> No AI training
            </span>
            <span className="w-1 h-1 rounded-full bg-border-primary" />
            <span className="flex items-center gap-1.5">
              <Check size={14} /> GDPR compliant
            </span>
          </motion.div>
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl font-bold text-text-primary mb-3">How it works</h2>
            <p className="text-text-secondary">Three simple steps to get your transcript.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Upload, title: 'Upload', desc: 'Drag and drop your audio file. We support MP3, WAV, and M4A formats.' },
              { icon: Cpu, title: 'Process', desc: 'Our AI transcribes your audio with speaker detection and word timestamps.' },
              { icon: FileEdit, title: 'Export', desc: 'Edit the transcript and download in TXT, SRT, VTT, JSON, or PDF.' },
            ].map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
                  <step.icon size={24} className="text-accent" />
                </div>
                <h3 className="font-semibold text-text-primary mb-2">{step.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────── */}
      <section className="py-20 px-4 bg-bg-tertiary/50">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl font-bold text-text-primary mb-3">Built for creators</h2>
            <p className="text-text-secondary">Everything you need to work with transcripts efficiently.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Users, title: 'Speaker diarization', desc: 'Automatically detect and label different speakers in your audio.' },
              { icon: Clock, title: 'Word-level timestamps', desc: 'Click any word to jump to that exact moment in the audio.' },
              { icon: Shield, title: 'Private & secure', desc: 'Files are encrypted and deleted after 24 hours. Your data stays yours.' },
            ].map((feat, i) => (
              <Card key={feat.title} className="text-center">
                <div className="w-12 h-12 rounded-xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
                  <feat.icon size={22} className="text-accent" />
                </div>
                <h3 className="font-semibold text-text-primary mb-2">{feat.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{feat.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
