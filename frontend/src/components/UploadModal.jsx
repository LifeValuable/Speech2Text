// frontend/src/components/UploadModal.jsx
import { useState, useCallback } from 'react';
import { uploadFileAuth } from '../api';
import Modal from './Modal';
import ProgressBar from './ProgressBar';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

const VALID_TYPES = [
  'audio/mpeg', 'audio/wav', 'audio/x-wav',
  'audio/mp4', 'audio/x-m4a', 'audio/m4a',
];

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

const UploadModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const resetForm = useCallback(() => {
    setFile(null);
    setAgreed(false);
    setUploading(false);
    setUploadProgress(0);
    setError(null);
  }, []);

  const handleClose = () => {
    if (uploading) return;
    resetForm();
    onClose();
  };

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

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);
      validateFile(e.dataTransfer.files[0]);
    },
    [validateFile]
  );

  const handleUpload = async () => {
    if (!file || !agreed) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await uploadFileAuth(formData, {
        onUploadProgress: (e) =>
          setUploadProgress(Math.round((e.loaded * 100) / e.total)),
      });
      resetForm();
      onSuccess?.(response.data.taskId, file?.name);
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
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Upload audio">
      <div className="space-y-4">
        {/* drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('modal-file-input')?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
            dragOver
              ? 'border-violet-400 bg-violet-50 scale-[1.02]'
              : file
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-zinc-200 hover:border-violet-300 hover:bg-violet-50/30'
          }`}
        >
          {file ? (
            <div className="flex items-center justify-center gap-3 text-emerald-700">
              <span className="text-2xl">
                {file.type?.includes('wav') ? '🎵' : file.type?.includes('mp4') || file.type?.includes('m4a') ? '🍎' : '🎧'}
              </span>
              <div className="text-left min-w-0">
                <p className="font-semibold text-sm truncate max-w-[200px]">{file.name}</p>
                <p className="text-xs text-emerald-600">
                  {formatSize(file.size)} · {file.type?.split('/')[1]?.toUpperCase() || 'AUDIO'}
                </p>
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
            id="modal-file-input"
            type="file"
            accept="audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/m4a"
            className="hidden"
            onChange={(e) => validateFile(e.target.files[0])}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
            <AlertCircle size={15} className="shrink-0" />
            {error}
          </div>
        )}

        {uploading && (
          <div>
            <ProgressBar value={uploadProgress} />
            <p className="text-xs text-zinc-400 mt-1.5 text-center tabular-nums">
              {uploadProgress}% uploaded
            </p>
          </div>
        )}

        <label className="flex items-start gap-2.5 text-sm text-zinc-500 cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-violet-600"
          />
          <span>
            I agree to the{' '}
            <a href="/terms" className="text-violet-600 hover:underline">Terms</a>
            {' '}and{' '}
            <a href="/privacy" className="text-violet-600 hover:underline">Privacy Policy</a>
          </span>
        </label>

        <motion.button
          whileTap={!file || !agreed || uploading ? {} : { scale: 0.98 }}
          onClick={handleUpload}
          disabled={!file || !agreed || uploading}
          className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all ${
            !file || !agreed || uploading
              ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
              : 'bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-200'
          }`}
        >
          {uploading ? 'Uploading…' : 'Transcribe my audio'}
        </motion.button>
      </div>
    </Modal>
  );
};

export default UploadModal;