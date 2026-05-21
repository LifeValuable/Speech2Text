import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTaskStatus } from '../api';
import TranscriptEditor from '../components/TranscriptEditor';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import ProgressBar from '../components/ProgressBar';

const Editor = () => {
  const { taskId } = useParams();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('processing');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await getTaskStatus(taskId);
        const d = res.data;
        setStatus(d.status);
        setProgress(d.progress || 0);
        if (d.status === 'completed' && d.result) {
          setData(d.result);
          clearInterval(interval);
        } else if (d.status === 'failed') {
          setError(d.error || 'Transcription failed');
          clearInterval(interval);
        }
      } catch {
        setError('Network error');
        clearInterval(interval);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [taskId]);

  if (status === 'processing') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-white">
        <motion.div className="text-center max-w-md px-4">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-5xl mb-6"
          >
            🎧
          </motion.div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Transcribing your audio</h2>
          <p className="text-gray-500 mb-6 text-sm">This may take a few minutes depending on the file size.</p>
          <ProgressBar value={progress} className="mb-2" />
          <p className="text-gray-400 text-sm tabular-nums">{progress}%</p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center px-4">
          <div className="text-5xl mb-4">❌</div>
          <h2 className="text-xl font-semibold text-red-700 mb-2">Transcription Failed</h2>
          <p className="text-red-500 mb-6 text-sm">{error}</p>
          <Link
            to="/"
            className="inline-block px-6 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold text-sm"
          >
            Try again
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <header className="bg-white border-b border-gray-200 px-4 py-3 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium"
          >
            <ArrowLeft size={18} />
            Back
          </Link>
          <h1 className="text-base font-bold text-gray-900">Transcript Editor</h1>
          <span className="text-xs text-gray-400 hidden sm:block">Space to play/pause · Click word to seek</span>
        </div>
      </header>
      <TranscriptEditor
        transcriptData={data}
        audioSrc={`/api/tasks/${taskId}/audio`}
      />
    </div>
  );
};

export default Editor;
