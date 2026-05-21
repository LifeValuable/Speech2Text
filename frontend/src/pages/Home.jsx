import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { uploadFile } from '../api';
import { motion } from 'motion/react';
import {
  Mic, UploadCloud, CheckCircle, AlertCircle,
  Upload, Cpu, FileEdit, Users, Clock, Shield,
} from 'lucide-react';
import ProgressBar from '../components/ProgressBar';

/* ─── helpers ─────────────────────────────────────── */
const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a', 'audio/m4a'];

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
});

/* ─── sub-components ──────────────────────────────── */
const Step = ({ icon: Icon, number, title, desc, delay }) => (
  <motion.div {...fadeUp(delay)} className="flex flex-col items-center text-center">
    <div className="relative mb-4">
      <div className="w-14 h-14 rounded-2xl bg-violet-100 flex items-center justify-center">
        <Icon size={26} className="text-violet-600" />
      </div>
      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center">
        {number}
      </span>
    </div>
    <h3 className="font-semibold text-zinc-900 mb-1">{title}</h3>
    <p className="text-sm text-zinc-500 leading-relaxed max-w-[180px]">{desc}</p>
  </motion.div>
);

const Feature = ({ icon: Icon, title, desc, delay }) => (
  <motion.div
    {...fadeUp(delay)}
    className="bg-white rounded-2xl p-6 border border-zinc-100 shadow-sm hover:shadow-md transition-shadow"
  >
    <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center mb-4">
      <Icon size={20} className="text-violet-600" />
    </div>
    <h3 className="font-semibold text-zinc-900 mb-1">{title}</h3>
    <p className="text-sm text-zinc-500 leading-relaxed">{desc}</p>
  </motion.div>
);

/* ─── main component ──────────────────────────────── */
const Home = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const validateFile = useCallback((f) => {
    if (!f) return;
    if (!VALID_TYPES.includes(f.type)) {
      setError('Invalid format. Please use MP3, WAV, or M4A.');
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setError('File too large. Maximum size is 500 MB.');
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
      const response = await uploadFile(formData, {
        onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded * 100) / e.total)),
      });
      navigate(`/editor/${response.data.taskId}`);
    } catch (err) {
      const s = err.response?.status;
      if (s === 413) setError('File is too large. Maximum size is 500 MB.');
      else if (s === 429) setError('Too many requests. Please try again later.');
      else if (s === 400) setError('Invalid audio format. Please use MP3, WAV, or M4A.');
      else setError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [file, agreed, navigate]);

  return (
    <div className="min-h-screen bg-white">

      {/* ── NAV ─────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white border-b border-zinc-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-zinc-900">
            <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center">
              <Mic size={15} className="text-white" />
            </div>
            Transcriber Pro
          </div>
          <Link to="/pricing" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors font-medium">
            Pricing
          </Link>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────── */}
      <section className="bg-white pt-20 pb-16 px-4">
        <motion.div {...fadeUp(0)} className="max-w-5xl mx-auto">
          {/* headline */}
          <h1 className="text-5xl sm:text-6xl font-extrabold text-zinc-900 leading-[1.1] tracking-tight mb-5 max-w-2xl">
            Your podcast,<br />
            <span className="text-violet-600">transcribed in 3 minutes</span>
          </h1>

          {/* subline */}
          <p className="text-lg text-zinc-500 leading-relaxed mb-8 max-w-lg">
            Upload your audio. Get accurate transcripts with speaker labels,
            timestamps, and an interactive editor.
          </p>

          {/* CTA */}
          <a
            href="#upload"
            className="inline-flex bg-violet-600 hover:bg-violet-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Upload my audio — it's free
          </a>

          {/* social proof */}
          <p className="mt-5 text-sm text-zinc-400">
            Used by indie podcasters, journalists, and content creators.
          </p>
        </motion.div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.h2 {...fadeUp(0)} className="text-2xl font-bold text-zinc-900 text-center mb-12">
            From file to transcript in 3 minutes
          </motion.h2>
          <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-10">
            {/* connecting line */}
            <div className="hidden sm:block absolute top-7 left-[calc(16.6%+28px)] right-[calc(16.6%+28px)] h-px bg-zinc-100" />
            <Step icon={Upload}   number="1" title="Upload"     desc="Drag & drop MP3, WAV, or M4A — up to 500 MB"       delay={0.05} />
            <Step icon={Cpu}      number="2" title="Transcribe" desc="AI processes your audio with speaker detection"     delay={0.15} />
            <Step icon={FileEdit} number="3" title="Export"     desc="Edit, then download TXT, SRT, VTT, or JSON"         delay={0.25} />
          </div>
        </div>
      </section>

      {/* ── UPLOAD FORM ──────────────────────────────── */}
      <section id="upload" className="py-16 px-4 bg-zinc-50">
        <div className="max-w-lg mx-auto">
          <motion.h2 {...fadeUp(0)} className="text-2xl font-bold text-zinc-900 text-center mb-2">
            Upload your audio file
          </motion.h2>
          <motion.p {...fadeUp(0.05)} className="text-zinc-500 text-center text-sm mb-8">
            MP3, WAV, M4A supported · Max 500 MB · No signup required
          </motion.p>

          <motion.div {...fadeUp(0.1)} className="bg-white rounded-2xl shadow-md border border-zinc-100 p-8">
            {/* drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('fileInput')?.click()}
              className={[
                'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
                dragOver
                  ? 'border-violet-400 bg-violet-50 scale-[1.02]'
                  : file
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-zinc-200 hover:border-violet-300 hover:bg-violet-50/30',
              ].join(' ')}
            >
              {file ? (
                <div className="flex items-center justify-center gap-2 text-emerald-700">
                  <CheckCircle size={22} />
                  <div className="text-left">
                    <p className="font-semibold text-sm">{file.name}</p>
                    <p className="text-xs text-emerald-600">{formatSize(file.size)}</p>
                  </div>
                </div>
              ) : (
                <div className="text-zinc-400">
                  <UploadCloud className="mx-auto w-10 h-10 mb-3 text-zinc-300" />
                  <p className="font-medium text-zinc-600 text-sm">Drop your audio file here</p>
                  <p className="text-xs mt-1">or click to browse</p>
                </div>
              )}
              <input
                id="fileInput"
                type="file"
                accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/m4a"
                className="hidden"
                onChange={(e) => validateFile(e.target.files[0])}
              />
            </div>

            {/* error */}
            {error && (
              <div className="mt-3 flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
                <AlertCircle size={15} className="shrink-0" />
                {error}
              </div>
            )}

            {/* upload progress */}
            {uploading && (
              <div className="mt-4">
                <ProgressBar value={uploadProgress} />
                <p className="text-xs text-zinc-400 mt-1.5 text-center tabular-nums">{uploadProgress}% uploaded</p>
              </div>
            )}

            {/* terms */}
            <label className="flex items-start gap-2.5 mt-5 text-sm text-zinc-500 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 accent-violet-600"
              />
              <span>
                I agree to the{' '}
                <a href="#" className="text-violet-600 hover:underline">Terms</a>
                {' '}and{' '}
                <a href="#" className="text-violet-600 hover:underline">Privacy Policy</a>
              </span>
            </label>

            {/* submit */}
            <motion.button
              whileHover={!file || !agreed || uploading ? {} : { scale: 1.01 }}
              whileTap={!file || !agreed || uploading ? {} : { scale: 0.98 }}
              onClick={handleUpload}
              disabled={!file || !agreed || uploading}
              className={[
                'mt-5 w-full py-3 rounded-xl font-semibold text-sm transition-all',
                !file || !agreed || uploading
                  ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                  : 'bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-200',
              ].join(' ')}
            >
              {uploading ? 'Uploading…' : 'Transcribe my audio'}
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.h2 {...fadeUp(0)} className="text-2xl font-bold text-zinc-900 text-center mb-10">
            Built for podcasters who edit alone
          </motion.h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <Feature icon={Users}  title="Speaker diarization" desc="Know exactly who said what — labeled automatically by speaker."        delay={0.05} />
            <Feature icon={Clock}  title="Word timestamps"     desc="Click any word to jump to that exact moment in the audio."             delay={0.15} />
            <Feature icon={Shield} title="Private & temporary" desc="Files are deleted after 24 hours. No account or signup required."      delay={0.25} />
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────── */}
      <footer className="bg-zinc-50 border-t border-zinc-100 py-8 text-center text-sm text-zinc-400">
        <div className="flex items-center justify-center gap-4">
          <span>© 2025 Transcriber Pro</span>
          <a href="#" className="hover:text-zinc-600 transition-colors">Privacy</a>
          <a href="#" className="hover:text-zinc-600 transition-colors">Terms</a>
        </div>
      </footer>

    </div>
  );
};

export default Home;
