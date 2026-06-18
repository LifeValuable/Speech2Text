// frontend/src/components/UploadModal.jsx
import { useState, useCallback } from 'react';
import { uploadFileAuth } from '../api';

const LANGUAGES = [
  { value: '', label: 'Auto-detect' },
  { value: 'ru-RU', label: 'Russian' },
  { value: 'en-US', label: 'English' },
  { value: 'de-DE', label: 'German' },
  { value: 'fr-FR', label: 'French' },
  { value: 'kk-KZ', label: 'Kazakh' },
  { value: 'uz-UZ', label: 'Uzbek' },
];
import Modal from './Modal';
import ProgressBar from './ProgressBar';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

const VALID_TYPES = [
  'audio/mpeg', 'audio/wav', 'audio/x-wav',
  'audio/ogg', 'audio/opus', 'audio/flac', 'audio/x-flac',
];

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

const UploadModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const resetForm = useCallback(() => {
    setFile(null);
    setLanguage('');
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
      setError('Invalid format. Use MP3, WAV, OGG, or FLAC.');
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setError('Файл слишком большой. Максимум 500 МБ.');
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
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (language) formData.append('language', language);
      const response = await uploadFileAuth(formData, {
        onUploadProgress: (e) =>
          setUploadProgress(Math.round((e.loaded * 100) / e.total)),
      });
      resetForm();
      onSuccess?.(response.data.taskId, file?.name);
    } catch (err) {
      const s = err.response?.status;
      if (s === 413) setError('Файл слишком большой. Максимум 500 МБ.');
      else if (s === 429) setError('Слишком много запросов. Попробуйте позже.');
      else if (s === 403) setError('Месячный лимит исчерпан. Перейдите на более высокий тариф.');
      else if (s === 400) setError('Неверный формат. Используйте MP3, WAV или M4A.');
      else setError('Ошибка загрузки. Попробуйте ещё раз.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Загрузить аудио">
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
                {file.type?.includes('wav') ? '🎵' : file.type?.includes('flac') ? '🎼' : '🎧'}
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
              <p className="font-medium text-zinc-600 text-sm">Перетащите аудиофайл сюда</p>
              <p className="text-xs mt-1">или нажмите для выбора</p>
            </div>
          )}
          <input
            id="modal-file-input"
            type="file"
            accept="audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/opus,audio/flac,audio/x-flac"
            className="hidden"
            onChange={(e) => validateFile(e.target.files[0])}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-1">Audio language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={uploading}
            className="w-full text-sm rounded-lg border border-zinc-200 bg-white px-3 py-2 text-zinc-700 focus:outline-none focus:ring-2 focus:ring-violet-400 disabled:opacity-50"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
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
              {uploadProgress}% загружено
            </p>
          </div>
        )}

        <motion.button
          whileTap={!file || uploading ? {} : { scale: 0.98 }}
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all ${
            !file || uploading
              ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
              : 'bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-200'
          }`}
        >
          {uploading ? 'Загрузка…' : 'Транскрибировать'}
        </motion.button>
      </div>
    </Modal>
  );
};

export default UploadModal;