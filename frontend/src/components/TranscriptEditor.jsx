import { useRef, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import useTranscriptEditor from '../hooks/useTranscriptEditor';
import useTour from '../hooks/useTour';
import AudioPlayer from './AudioPlayer';
import TranscriptView from './TranscriptView';
import Modal from './Modal';
import WordPopup from './WordPopup';
import ShortcutsModal from './ShortcutsModal';
import EditorToolbar from './editor/EditorToolbar';
import SpeakersSidebar from './editor/SpeakersSidebar';
import ExportSidebar from './editor/ExportSidebar';
import SearchPanel from './SearchPanel';
import FillerWordsModal from './FillerWordsModal';
import FloatingSelectionToolbar from './FloatingSelectionToolbar';
import GlossaryTab from './settings/GlossaryTab';
import GuidedTour from './GuidedTour';

const TranscriptEditor = ({ transcriptData, audioSrc, onShare, taskCompleted }) => {
  const playerRef = useRef(null);
  const editor = useTranscriptEditor(transcriptData, playerRef);
  const tour = useTour();

  const speakers = editor.currentSpeakers;

  const handleSeekToQuote = (time) => {
    playerRef.current?.seek(time);
  };

  // Auto-start tour on first visit
  useEffect(() => {
    if (!tour.isCompleted()) {
      const t = setTimeout(() => tour.start(), 800);
      return () => clearTimeout(t);
    }
  }, []);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 pt-4">
      <GuidedTour
        isActive={tour.isActive}
        currentStep={tour.currentStep}
        onNext={tour.next}
        onPrev={tour.prev}
        onStop={tour.stop}
      />

      <div className="flex items-start gap-2 mb-1">
        <div className="flex-1">
          <EditorToolbar
            canUndo={editor.canUndo}
            canRedo={editor.canRedo}
            historyList={editor.historyList}
            showHistory={editor.showHistory}
            changesCount={editor.historyList.length}
            onUndo={editor.doUndo}
            onRedo={editor.doRedo}
            onJumpTo={editor.handleJumpTo}
            onToggleHistory={() => editor.setShowHistory(v => !v)}
            onShowShortcuts={() => editor.setShowShortcuts(true)}
            onShare={onShare}
            taskCompleted={taskCompleted}
            onSave={editor.save}
            saving={editor.saving}
            canSave={editor.canSave}
            cooldownSec={editor.cooldownSec}
            justSaved={editor.justSaved}
            verbatimMode={editor.verbatimMode}
            onToggleVerbatim={() => editor.setVerbatimMode(v => !v)}
            onOpenSearch={editor.openSearch}
            onOpenFillers={() => editor.setShowFillerModal(true)}
            onOpenGlossary={() => editor.setShowGlossary(true)}
          />
        </div>
        <button
          onClick={tour.start}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-text-tertiary hover:text-text-secondary hover:bg-bg-tertiary transition-colors shrink-0 mt-1"
          title="Обучающий тур"
        >
          <MapPin size={13} />
          Тур
        </button>
      </div>

      {/* Search / Replace panel */}
      <SearchPanel
        isOpen={editor.searchOpen}
        showReplace={editor.showReplace}
        query={editor.searchQuery}
        onQueryChange={editor.setSearchQuery}
        replaceQuery={editor.replaceQuery}
        onReplaceQueryChange={editor.setReplaceQuery}
        matchCase={editor.matchCase}
        onMatchCaseChange={editor.setMatchCase}
        wholeWord={editor.wholeWord}
        onWholeWordChange={editor.setWholeWord}
        matchCount={editor.searchMatches.length}
        currentIndex={editor.currentMatchIndex}
        onClose={editor.closeSearch}
        onNext={editor.searchGoNext}
        onPrev={editor.searchGoPrev}
        onReplace={editor.searchReplaceCurrent}
        onReplaceAll={editor.searchReplaceAll}
        onToggleReplace={() => editor.setShowReplace(v => !v)}
      />

      <AudioPlayer
        ref={playerRef}
        src={audioSrc}
        isPlaying={editor.isPlaying}
        onTogglePlay={editor.handleTogglePlay}
        className="mb-6"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <TranscriptView
            paragraphs={editor.resolvedParagraphs}
            currentTime={editor.currentTime}
            onWordClick={editor.handleWordClick}
            onWordEditStart={editor.handleWordEditStart}
            onWordAltClick={editor.handleWordAltClick}
            onWordEditFinish={editor.handleWordEditFinish}
            onWordDelete={editor.handleWordDelete}
            onWordSelect={editor.handleWordSelect}
            onContextMenu={editor.handleContextMenu}
            onParagraphEdit={editor.handleParagraphEdit}
            onMergeParagraphs={editor.handleMergeParagraphs}
            selectedWords={editor.selectedWords}
            editingWord={editor.editingWord}
            onSpeakerRename={editor.handleSpeakerRename}
            speakerColorClasses={editor.speakerColorClasses}
            expandedParagraph={editor.expandedParagraph}
            onExpandParagraph={editor.handleExpandParagraph}
            onTableUpdateWord={editor.handleTableUpdateWord}
            onTableAddWord={editor.handleTableAddWord}
            onTableInsertWord={editor.handleTableInsertWord}
            onTableDeleteWords={editor.handleTableDeleteWords}
            onTableMergeWords={editor.handleTableMergeWords}
            onUndo={editor.doUndo}
            onRedo={editor.doRedo}
            verbatimMode={editor.verbatimMode}
            searchMatches={editor.searchMatches}
            currentMatchIndex={editor.currentMatchIndex}
            quotes={editor.quotes}
            onAnnotate={editor.setAnnotation}
            onAnnotateRemove={(pi) => editor.setAnnotation(pi, null)}
            onSplitParagraph={editor.handleSplitParagraph}
          />
        </div>

        <aside className="space-y-4">
          <SpeakersSidebar
            speakers={speakers}
            speakerNames={editor.speakerNames}
            speakerColorMap={editor.speakerColorMap}
            onRenameCommit={editor.handleSpeakerRenameCommit}
            onMerge={editor.handleMergeSpeakers}
          />
          <ExportSidebar
            onExport={editor.handleExport}
            onCopyText={() => {
              const text = editor.resolvedParagraphs
                .map((p) => p.words?.filter(w => !w.deleted).map((w) => w.word).join(' ') ?? '')
                .join('\n\n');
              return navigator.clipboard.writeText(text);
            }}
            quotes={editor.quotes}
            onRemoveQuote={editor.removeQuote}
            onSeekToQuote={handleSeekToQuote}
          />
        </aside>
      </div>

      {/* Floating selection toolbar */}
      <FloatingSelectionToolbar
        selectedCount={editor.selectedWords.length}
        onMarkQuote={editor.handleAddQuote}
        onClear={() => editor.clearSelectedWords()}
      />

      {/* Word Popup */}
      <AnimatePresence>
        {editor.wordPopup && editor.editedParagraphs[editor.wordPopup.pi]?.words[editor.wordPopup.wi] && (
          <WordPopup
            word={editor.editedParagraphs[editor.wordPopup.pi].words[editor.wordPopup.wi]}
            paragraphIndex={editor.wordPopup.pi}
            wordIndex={editor.wordPopup.wi}
            speaker={editor.editedParagraphs[editor.wordPopup.pi].speaker}
            speakers={speakers}
            speakerNames={editor.speakerNames}
            totalWords={editor.editedParagraphs[editor.wordPopup.pi]?.words.length || 0}
            position={editor.wordPopup.position}
            onSave={editor.handleWordPopupSave}
            onClose={() => editor.setWordPopup(null)}
            onMergePrev={editor.handleWordPopupMergePrev}
            onMergeNext={editor.handleWordPopupMergeNext}
            onSplit={editor.handleWordPopupSplit}
            onDelete={editor.handleWordPopupDelete}
            onInsertAfter={editor.handleWordPopupInsertAfter}
            onSplitParagraph={editor.handleSplitParagraph}
          />
        )}
      </AnimatePresence>

      {/* Speaker context menu */}
      {editor.showSpeakerMenu && (
        <div
          className="fixed z-50 bg-bg-secondary rounded-xl shadow-lg border border-border-secondary py-1 min-w-[160px]"
          style={{ left: editor.showSpeakerMenu.x, top: editor.showSpeakerMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="px-3 py-1.5 text-xs text-text-tertiary font-medium">Назначить спикера</p>
          {speakers.map(s => (
            <button
              key={s}
              onClick={() => editor.handleAssignSpeaker(s)}
              className="w-full text-left px-3 py-1.5 text-sm text-text-primary hover:bg-bg-tertiary transition-colors"
            >
              {editor.speakerNames[s] || s}
            </button>
          ))}
          <div className="border-t border-border-secondary my-1" />
          <button
            onClick={() => {
              const name = prompt('Имя нового спикера:');
              if (name) editor.handleAssignSpeaker(name);
            }}
            className="w-full text-left px-3 py-1.5 text-sm hover:bg-bg-tertiary transition-colors text-accent"
          >
            + Новый спикер
          </button>
        </div>
      )}

      {/* Filler words modal */}
      <FillerWordsModal
        isOpen={editor.showFillerModal}
        onClose={() => editor.setShowFillerModal(false)}
        onApply={editor.applyFillers}
        findFillers={editor.findFillers}
      />

      <Modal isOpen={editor.showGlossary} onClose={() => editor.setShowGlossary(false)} title="Глоссарий">
        <GlossaryTab />
      </Modal>

      <ShortcutsModal
        isOpen={editor.showShortcuts}
        onClose={() => editor.setShowShortcuts(false)}
      />
    </div>
  );
};

export default TranscriptEditor;
