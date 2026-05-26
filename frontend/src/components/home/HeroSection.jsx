import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { UploadCloud, Shield, Check, Mic } from 'lucide-react';
import { uploadFile, uploadFileAuth } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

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

const HeroSection = () => {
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

  return (
    <section className="relative pt-24 pb-12 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div {...fadeUp(0)} className="inline-flex mb-8">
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
              <Button onClick={handleUpload} disabled={!agreed} size="lg" className="w-full">
                <Mic size={18} />
                Transcribe my audio
              </Button>
            </motion.div>
          )}
        </motion.div>

        <motion.div {...fadeUp(0.5)} className="mt-10 flex items-center justify-center gap-6 text-xs text-text-tertiary">
          <span className="flex items-center gap-1.5"><Shield size={14} /> Auto-deleted after 24h</span>
          <span className="w-1 h-1 rounded-full bg-border-primary" />
          <span className="flex items-center gap-1.5"><Check size={14} /> No AI training</span>
          <span className="w-1 h-1 rounded-full bg-border-primary" />
          <span className="flex items-center gap-1.5"><Check size={14} /> GDPR compliant</span>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
