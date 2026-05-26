import { useState, useCallback } from 'react';
import { exportTxt, exportSrt, exportVtt, exportJson, exportPdf } from '../utils/export';
import { useToast } from '../components/Toast';

const downloadBlob = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const useExport = (resolvedParagraphs, speakerNames, taskId, clearDraft) => {
  const addToast = useToast();
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [hasExported, setHasExported] = useState(false);

  const maybeShowEmailModal = useCallback(() => {
    if (!hasExported && !sessionStorage.getItem('emailPopupShown')) {
      setShowEmailModal(true);
      setHasExported(true);
      sessionStorage.setItem('emailPopupShown', 'true');
    }
  }, [hasExported]);

  const handleExport = useCallback((format) => {
    const paragraphs = resolvedParagraphs;
    if (format === 'pdf') {
      exportPdf(paragraphs, 'transcript');
      addToast('PDF opened for printing', 'success');
      clearDraft();
      maybeShowEmailModal();
      return;
    }
    const formats = {
      txt: { fn: () => exportTxt(paragraphs), mime: 'text/plain', ext: 'txt' },
      srt: { fn: () => exportSrt(paragraphs), mime: 'text/plain', ext: 'srt' },
      vtt: { fn: () => exportVtt(paragraphs), mime: 'text/plain', ext: 'vtt' },
      json: { fn: () => exportJson(Object.values(speakerNames), paragraphs), mime: 'application/json', ext: 'json' },
    };
    const f = formats[format];
    if (!f) return;
    downloadBlob(f.fn(), `transcript.${f.ext}`, f.mime);
    addToast(`Exported as ${format.toUpperCase()}`, 'success');
    clearDraft();
    maybeShowEmailModal();
  }, [resolvedParagraphs, speakerNames, addToast, clearDraft, maybeShowEmailModal]);

  const handleEmailSubmit = useCallback(() => {
    if (!email) return;
    setShowEmailModal(false);
    setEmail('');
    addToast("You're on the list! 🎉", 'success');
  }, [email, addToast]);

  return { showEmailModal, setShowEmailModal, email, setEmail, handleExport, handleEmailSubmit };
};

export default useExport;
