import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Upload, Play, Type, Users, Scissors, Search,
  MousePointer2, Download, Keyboard, History, Table2,
  StickyNote, Eraser, BookOpen, Save, MapPin, Volume2,
  LayoutDashboard, Settings,
} from 'lucide-react';
import Nav from '../components/Nav';
import IllustrationUpload from '../components/help/IllustrationUpload';
import IllustrationPlayback from '../components/help/IllustrationPlayback';
import IllustrationWordEdit from '../components/help/IllustrationWordEdit';
import IllustrationSpeakers from '../components/help/IllustrationSpeakers';
import IllustrationSplit from '../components/help/IllustrationSplit';
import IllustrationSearch from '../components/help/IllustrationSearch';
import ShortcutsTable from '../components/help/ShortcutsTable';

const NAV_ITEMS = [
  { id: 'upload',      label: 'Upload & Processing',   icon: Upload },
  { id: 'playback',    label: 'Audio Playback',         icon: Play },
  { id: 'editing',     label: 'Editing Words',           icon: Type },
  { id: 'word-popup',  label: 'Word Editor (Advanced)', icon: Type },
  { id: 'table-view',  label: 'Table View',             icon: Table2 },
  { id: 'speakers',    label: 'Managing Speakers',       icon: Users },
  { id: 'paragraphs',  label: 'Paragraphs',              icon: Scissors },
  { id: 'annotations', label: 'Annotations',             icon: StickyNote },
  { id: 'search',      label: 'Search & Replace',        icon: Search },
  { id: 'fillers',     label: 'Filler Words',            icon: Eraser },
  { id: 'selection',   label: 'Selecting Words',         icon: MousePointer2 },
  { id: 'export',      label: 'Export & Share',          icon: Download },
  { id: 'glossary',    label: 'Glossary',                icon: BookOpen },
  { id: 'saving',      label: 'Saving',                  icon: Save },
  { id: 'shortcuts',   label: 'Keyboard Shortcuts',      icon: Keyboard },
  { id: 'history',     label: 'Undo & History',          icon: History },
  { id: 'tour',        label: 'Guided Tour',             icon: MapPin },
  { id: 'dashboard',  label: 'Dashboard',               icon: LayoutDashboard },
  { id: 'settings',   label: 'Account Settings',        icon: Settings },
];

const K = ({ children }) => (
  <kbd className="px-1.5 py-0.5 rounded bg-bg-tertiary border border-border-primary text-xs font-mono">{children}</kbd>
);

const Section = ({ id, title, icon: Icon, illustration, children }) => (
  <section id={id} className="scroll-mt-24">
    <div className="bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
      <div className="flex items-center gap-3 px-8 py-5 border-b border-border-secondary">
        <div className="w-8 h-8 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
          <Icon size={16} className="text-accent" />
        </div>
        <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
      </div>
      <div className={`p-8 ${illustration ? 'grid md:grid-cols-2 gap-8' : ''}`}>
        <div className="space-y-3">{children}</div>
        {illustration && (
          <div className="bg-bg-tertiary rounded-xl p-6 flex items-center justify-center min-h-[180px]">
            {illustration}
          </div>
        )}
      </div>
    </div>
  </section>
);

const Tip = ({ children }) => (
  <div className="flex gap-2 p-3 rounded-lg bg-accent-soft border border-accent/20">
    <span className="text-accent text-xs font-bold shrink-0 mt-0.5">TIP</span>
    <p className="text-sm text-text-secondary">{children}</p>
  </div>
);

const Step = ({ n, children }) => (
  <div className="flex gap-3">
    <span className="w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{n}</span>
    <p className="text-sm text-text-secondary leading-relaxed">{children}</p>
  </div>
);

const Row = ({ label, children }) => (
  <div className="flex items-start gap-3 py-2 border-b border-border-secondary last:border-0">
    <span className="text-sm font-medium text-text-primary w-36 shrink-0">{label}</span>
    <span className="text-sm text-text-secondary">{children}</span>
  </div>
);

const Help = () => {
  const [activeId, setActiveId] = useState('upload');
  const observerRef = useRef(null);

  useEffect(() => {
    document.title = 'Help — Transcriber Pro';
    return () => { document.title = 'Transcriber Pro — Speech to Text'; };
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    observerRef.current = new IntersectionObserver(
      entries => {
        entries.forEach(entry => { if (entry.isIntersecting) setActiveId(entry.target.id); });
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    sections.forEach(s => observerRef.current.observe(s));
    return () => observerRef.current?.disconnect();
  }, []);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-screen bg-bg-primary">
      <Nav />
      <div className="max-w-6xl mx-auto px-4 py-10">

        {/* Hero */}
        <div className="mb-10">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text-secondary mb-6 transition-colors">
            <ArrowLeft size={14} /> Back to home
          </Link>
          <h1 className="text-4xl font-bold text-text-primary mb-3">How to use Transcriber Pro</h1>
          <p className="text-text-secondary text-lg max-w-2xl">
            Complete reference for every feature — upload, edit, manage speakers, export, and everything in between.
          </p>
        </div>

        <div className="flex gap-8">

          {/* Sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <nav className="sticky top-24 space-y-0.5">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                    activeId === id
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-6">

            {/* ── Upload ── */}
            <Section id="upload" title="Upload & Processing" icon={Upload} illustration={<IllustrationUpload />}>
              <p className="text-sm text-text-secondary">Upload your audio or video file to get started. Processing typically takes 1–3 minutes depending on file length.</p>
              <div className="space-y-2">
                <Step n="1">Click <strong className="text-text-primary">Upload</strong> in the navigation bar or drag a file onto the upload zone.</Step>
                <Step n="2">Supported formats: <strong className="text-text-primary">MP3, WAV, M4A, MP4, WEBM, OGG</strong>. File size limit depends on your plan.</Step>
                <Step n="3">Transcription starts automatically. You'll be redirected to the editor once it's complete.</Step>
              </div>
              <Tip>For best results, use a clean recording with minimal background noise. Mono audio at 16 kHz+ gives the best accuracy.</Tip>
            </Section>

            {/* ── Playback ── */}
            <Section id="playback" title="Audio Playback" icon={Play} illustration={<IllustrationPlayback />}>
              <p className="text-sm text-text-secondary">The audio player syncs with the transcript — the current word is highlighted as the audio plays.</p>
              <div className="space-y-2">
                <Step n="1">Press <K>Space</K> to play or pause (when not editing text). Use <K>←</K> <K>→</K> arrow keys to skip ±5 seconds.</Step>
                <Step n="2">Click any word in the transcript to jump the audio to that exact moment.</Step>
                <Step n="3">Click the progress bar to seek to any position. Change playback speed with the speed selector (0.5× – 2×).</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Volume slider"><Volume2 size={12} className="inline mr-1" />Drag the volume slider on the right side of the player to adjust audio volume.</Row>
                <Row label="Click current time">Click the time display (e.g. <span className="font-mono text-xs bg-bg-tertiary px-1 rounded">0:42</span>) to type an exact timestamp and jump to it.</Row>
                <Row label="Word highlight">The active word gets an amber highlight that follows playback in real time.</Row>
              </div>
            </Section>

            {/* ── Editing ── */}
            <Section id="editing" title="Editing Words" icon={Type} illustration={<IllustrationWordEdit />}>
              <p className="text-sm text-text-secondary">Fix transcription errors directly in the transcript view using quick edit or the full word editor.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Double-click</strong> any word to enter quick edit mode — type your correction and press <K>Enter</K> or click away to confirm.</Step>
                <Step n="2"><strong className="text-text-primary">Alt+Click</strong> opens the advanced Word Editor popup with full controls (see next section).</Step>
                <Step n="3">Press <K>Esc</K> to cancel any edit without saving changes.</Step>
              </div>
              <Tip>Enable <strong className="text-text-primary">Verbatim mode</strong> (toolbar eye icon) to show all words including deleted filler words.</Tip>
            </Section>

            {/* ── Word Popup ── */}
            <Section id="word-popup" title="Word Editor (Advanced)" icon={Type}>
              <p className="text-sm text-text-secondary">
                <strong className="text-text-primary">Alt+Click</strong> any word to open the full Word Editor. It gives you precise control over text, timing, and structure.
              </p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Edit text">Change the word's text. Press <K>Ctrl+Enter</K> to save.</Row>
                <Row label="Edit timestamps">Adjust the exact start and end time for the word using the time inputs.</Row>
                <Row label="Confidence">A colour bar shows the transcription engine's confidence: green (≥80%), yellow (≥50%), red (&lt;50%). Low-confidence words are most likely to contain errors.</Row>
                <Row label="Merge left"><K>Ctrl+←</K> — merges this word with the previous one, combining their text and time range.</Row>
                <Row label="Merge right"><K>Ctrl+→</K> — merges this word with the next one.</Row>
                <Row label="Split word">Click the <strong className="text-text-primary">Split</strong> button to split the word at the cursor position into two separate words.</Row>
                <Row label="Insert after">Adds a new empty word immediately after this one. Fill in text and timestamps.</Row>
                <Row label="Delete word"><K>Ctrl+D</K> — removes the word from the transcript (it's hidden, not permanently deleted; restore via undo).</Row>
                <Row label="Split paragraph">Splits the current paragraph at this word's position, creating two separate paragraphs.</Row>
                <Row label="Change speaker">Use the speaker dropdown inside the popup to reassign this word's paragraph to a different speaker.</Row>
              </div>
              <Tip>All changes in the Word Editor are undoable — press Ctrl+Z if you make a mistake.</Tip>
            </Section>

            {/* ── Table View ── */}
            <Section id="table-view" title="Table View" icon={Table2}>
              <p className="text-sm text-text-secondary">
                Each paragraph can be expanded into a table that shows every word with its exact timestamps. This is the most granular editing mode.
              </p>
              <div className="space-y-2">
                <Step n="1">Click the expand (⊞) icon on the right side of any paragraph header to open its Table View.</Step>
                <Step n="2">Each row shows one word with editable text, start time, and end time. Click any cell to edit it inline.</Step>
                <Step n="3">Select rows via checkboxes (or by focusing a row and pressing <K>Space</K>), then use the toolbar buttons to <strong className="text-text-primary">Merge selected</strong>, <strong className="text-text-primary">Delete selected</strong>, or <strong className="text-text-primary">Add word</strong> at the end.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Update word">Click a word cell to edit its text. Press <K>Tab</K> to move to the next row's word cell.</Row>
                <Row label="Edit timing">Click a time cell to change the word's start or end timestamp.</Row>
                <Row label="Hover insert">Hover near the border between two rows — an accent line appears. A floating <strong>+</strong> button follows the cursor; click it to insert a blank word at that exact position.</Row>
                <Row label="Delete rows">Select rows and click "Delete selected", or press <K>Delete</K> key with rows selected.</Row>
                <Row label="Merge words">Select 2+ rows and click "Merge selected" to combine them into one word.</Row>
                <Row label="Invalid timestamps">A row highlighted in red means the word's start time is ≥ its end time — fix to proceed.</Row>
                <Row label="Keyboard"><K>Space</K> toggles selected on focused row · <K>Delete</K> deletes selected · <K>Esc</K> deselects all (or collapses if nothing selected) · <K>Ctrl+Z</K>/<K>Ctrl+Shift+Z</K> undo/redo</Row>
              </div>
              <Tip>Table View is useful when you need to fix timestamps after manually editing words, or add words that were missed by the transcription engine.</Tip>
            </Section>

            {/* ── Speakers ── */}
            <Section id="speakers" title="Managing Speakers" icon={Users} illustration={<IllustrationSpeakers />}>
              <p className="text-sm text-text-secondary">Speakers are automatically detected and color-coded. Rename them and reassign paragraphs as needed.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Double-click</strong> a speaker pill (e.g. <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-500">Speaker A</span>) directly in the transcript to rename it inline.</Step>
                <Step n="2">Use the <strong className="text-text-primary">Speakers sidebar</strong> (right panel) to rename speakers (click directly in the name field, press Enter or click away) or merge two speakers into one.</Step>
                <Step n="3"><strong className="text-text-primary">Right-click</strong> any paragraph to open a context menu where you can reassign it to a different speaker or create a new speaker on the fly.</Step>
              </div>
              <Tip>Merging speakers is useful when the same person was detected as two different speakers. All their paragraphs will be combined under one name.</Tip>
            </Section>

            {/* ── Paragraphs ── */}
            <Section id="paragraphs" title="Paragraphs" icon={Scissors} illustration={<IllustrationSplit />}>
              <p className="text-sm text-text-secondary">Paragraphs represent speaker turns. Split, merge, and bulk-edit them as needed.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Split:</strong> Hold <K>Alt</K> and hover over a paragraph. Thin vertical dividers appear between words — click one to split the paragraph at that point.</Step>
                <Step n="2"><strong className="text-text-primary">Split from Word Editor:</strong> Alt+Click a word and use the "Split paragraph" button to split at that word's position.</Step>
                <Step n="3"><strong className="text-text-primary">Merge:</strong> Click the ↑ merge button at the top of a paragraph to merge it with the previous one (same speaker only).</Step>
                <Step n="4"><strong className="text-text-primary">Bulk edit:</strong> Click the edit (✏) icon to open a text editor for the whole paragraph — useful for rephrasing multiple words at once.</Step>
              </div>
              <Tip>Use right-click on a paragraph to quickly reassign its speaker without opening the Speakers sidebar.</Tip>
            </Section>

            {/* ── Annotations ── */}
            <Section id="annotations" title="Annotations" icon={StickyNote}>
              <p className="text-sm text-text-secondary">
                Attach free-text notes or tags to any paragraph. Useful for flagging unclear audio, marking key moments, or leaving editing notes.
              </p>
              <div className="space-y-2">
                <Step n="1">Hover over a paragraph to reveal the annotation button (sticky note icon) in the top-right corner.</Step>
                <Step n="2">Click it to open the annotation editor. Type a free-text note and/or click preset tags: <strong className="text-text-primary">off the record</strong>, <strong className="text-text-primary">factcheck</strong>, <strong className="text-text-primary">unclear</strong>, <strong className="text-text-primary">follow up</strong>.</Step>
                <Step n="3">The annotation appears as a coloured sticker on the paragraph. Click it again to edit or click <strong className="text-text-primary">Remove</strong> to delete it.</Step>
              </div>
              <Tip>Annotations are saved with the transcript but do not appear in any export format — they're editor-only notes.</Tip>
            </Section>

            {/* ── Search ── */}
            <Section id="search" title="Search & Replace" icon={Search} illustration={<IllustrationSearch />}>
              <p className="text-sm text-text-secondary">Find and fix recurring errors across the entire transcript instantly.</p>
              <div className="space-y-2">
                <Step n="1">Press <K>Ctrl+F</K> to open search. All matches are highlighted. Press again to close (query is preserved).</Step>
                <Step n="2">Navigate with <K>Enter</K> / <K>Shift+Enter</K>, or <K>F3</K> / <K>Shift+F3</K>.</Step>
                <Step n="3">Press <K>Ctrl+H</K> to switch to search-and-replace mode. Use <strong className="text-text-primary">Replace</strong> for the current match or <strong className="text-text-primary">Replace all</strong> for all occurrences at once.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Match case">Only find words with exact capitalisation.</Row>
                <Row label="Whole word">Only match complete words, not substrings (e.g. "the" won't match "there").</Row>
                <Row label="Close"><K>Esc</K> or clicking × hides the panel. The search query is remembered so you can reopen it quickly.</Row>
              </div>
            </Section>

            {/* ── Filler Words ── */}
            <Section id="fillers" title="Filler Words Cleaner" icon={Eraser}>
              <p className="text-sm text-text-secondary">
                Automatically detect and bulk-remove common filler words (uh, um, like, you know…) from the entire transcript in one step.
              </p>
              <div className="space-y-2">
                <Step n="1">Click the <strong className="text-text-primary">eraser icon</strong> (<Eraser size={12} className="inline" />) in the editor toolbar to open the Filler Words modal.</Step>
                <Step n="2">The modal scans the transcript and shows all detected filler words grouped by type, with counts.</Step>
                <Step n="3">Check or uncheck individual filler types. Click <strong className="text-text-primary">Remove selected</strong> to delete them all at once.</Step>
              </div>
              <Tip>Removed filler words are still recoverable via Undo (Ctrl+Z). Enable Verbatim mode to see them again after removal.</Tip>
            </Section>

            {/* ── Selection ── */}
            <Section id="selection" title="Selecting Words" icon={MousePointer2}>
              <p className="text-sm text-text-secondary">Select multiple words to act on them as a group — delete, copy, or mark as a quote.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Shift+Click</strong> a word to select a range from the anchor to the clicked word (works across paragraph boundaries).</Step>
                <Step n="2"><strong className="text-text-primary">Ctrl+Click</strong> to toggle individual words on/off without losing the rest of the selection.</Step>
                <Step n="3">A floating toolbar appears at the bottom of the screen showing the selection count. Buttons: <strong className="text-text-primary">Mark as quote</strong> and <strong className="text-text-primary">Clear</strong> (deselect all).</Step>
              </div>
              <Tip>Marked quotes appear in the Export sidebar with speaker name and timestamp. You can copy all quotes at once as a formatted block.</Tip>
            </Section>

            {/* ── Export ── */}
            <Section id="export" title="Export & Share" icon={Download}>
              <p className="text-sm text-text-secondary">Export your finished transcript in multiple formats or share a read-only link.</p>
              <div className="space-y-2">
                <Step n="1">Open the <strong className="text-text-primary">Export</strong> panel on the right side of the editor.</Step>
                <Step n="2">Click <strong className="text-text-primary">Copy text</strong> to copy the entire transcript as plain text to the clipboard — no file download needed.</Step>
                <Step n="3">Choose a download format and click the button to export a file.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="DOCX">Microsoft Word document with speaker labels and paragraph formatting.</Row>
                <Row label="TXT">Plain text, one paragraph per line with speaker prefix.</Row>
                <Row label="SRT">Subtitle file — one word or phrase per cue with timestamps. For video captions.</Row>
                <Row label="VTT">WebVTT subtitle format, compatible with HTML5 video players.</Row>
                <Row label="JSON">Full structured data including every word with start/end timestamps. For developers.</Row>
                <Row label="PDF">Formatted PDF document with speaker labels.</Row>
                <Row label="Share link">Click <strong>Share</strong> in the toolbar header to generate a public read-only link. Viewers don't need an account.</Row>
                <Row label="Quotes panel">Marked quotes appear below the export buttons. Hover a quote to reveal: a <strong className="text-text-primary">▶ play</strong> button (seeks the audio to that moment) and a <strong className="text-text-primary">delete</strong> button (removes the quote mark).</Row>
                <Row label="Copy all quotes">Click "Copy all" in the Quotes panel header to copy every quote as a formatted block (<code className="text-xs bg-bg-tertiary px-1 rounded">[Speaker, 0:42] "text"</code>).</Row>
              </div>
            </Section>

            {/* ── Glossary ── */}
            <Section id="glossary" title="Glossary" icon={BookOpen}>
              <p className="text-sm text-text-secondary">
                Add domain-specific words, names, or acronyms to the glossary so the transcription engine handles them correctly.
              </p>
              <div className="space-y-2">
                <Step n="1">Click the <strong className="text-text-primary">book icon</strong> (<BookOpen size={12} className="inline" />) in the editor toolbar to open the Glossary panel.</Step>
                <Step n="2">Add entries: word or phrase, optional phonetic hint, and optional replacement text.</Step>
                <Step n="3">The glossary is saved to your account and applied to future transcriptions automatically.</Step>
              </div>
              <Tip>Use the glossary for proper nouns, technical terms, or abbreviations that are frequently mis-transcribed (e.g. "API" → "A P I").</Tip>
            </Section>

            {/* ── Saving ── */}
            <Section id="saving" title="Saving" icon={Save}>
              <p className="text-sm text-text-secondary">Changes are tracked in multiple ways — auto-save to browser, manual save to server, and full version history.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Browser draft">Every edit is instantly saved as a draft in your browser's local storage. If you close the tab and reopen it, your unsaved changes are restored automatically.</Row>
                <Row label="Auto-save">After each edit, a server save is scheduled automatically after a short delay (a few seconds of inactivity).</Row>
                <Row label="Manual Save button">Click the <strong>Save</strong> button in the toolbar to save immediately. The button is disabled during a cooldown period after the last save to avoid rapid repeated requests.</Row>
                <Row label="Cooldown timer">The Save button shows a countdown (e.g. <span className="font-mono text-xs bg-bg-tertiary px-1 rounded">Save (4s)</span>) while waiting. Once it reaches zero, saving is available again.</Row>
                <Row label="Saved indicator">After a successful save, the button briefly shows a ✓ checkmark.</Row>
                <Row label="Unsaved indicator">If there are unsaved changes, the History count in the toolbar reflects them. The Save button becomes active.</Row>
              </div>
              <Tip>Even if you don't click Save, the browser draft protects your work. Server saves are what create entries in the version History panel.</Tip>
            </Section>

            {/* ── Shortcuts ── */}
            <Section id="shortcuts" title="Keyboard Shortcuts" icon={Keyboard}>
              <ShortcutsTable />
            </Section>

            {/* ── History ── */}
            <Section id="history" title="Undo & History" icon={History}>
              <p className="text-sm text-text-secondary">Every change is tracked. Undo individual steps or jump back to any past version.</p>
              <div className="space-y-2">
                <Step n="1">Press <K>Ctrl+Z</K> to undo the last change. <K>Ctrl+Shift+Z</K> to redo.</Step>
                <Step n="2">Click the <strong className="text-text-primary">History</strong> button (clock icon) in the toolbar to open the full version history panel.</Step>
                <Step n="3">Each entry in the panel shows the action name and time. Click any entry to instantly restore that version.</Step>
              </div>
              <Tip>The history panel shows all server-saved versions. Browser-only drafts (not yet saved) are not listed but are still protected by the local draft.</Tip>
            </Section>

            {/* ── Tour ── */}
            <Section id="tour" title="Guided Tour" icon={MapPin}>
              <p className="text-sm text-text-secondary">
                New to the editor? The built-in guided tour walks you through all major features step-by-step directly in the UI.
              </p>
              <div className="space-y-2">
                <Step n="1">The tour starts automatically on your first visit to the editor. Walk through 10 steps highlighting each feature.</Step>
                <Step n="2">To relaunch it at any time, click the <strong className="text-text-primary">Tour</strong> button (<MapPin size={12} className="inline" />) in the editor toolbar.</Step>
                <Step n="3">Use <strong className="text-text-primary">Next / Back</strong> to move between steps, or <strong className="text-text-primary">Skip tour</strong> to exit at any point.</Step>
              </div>
              <Tip>The tour spotlights real UI elements — you can interact with them even while the tour is open.</Tip>
            </Section>

            {/* ── Dashboard ── */}
            <Section id="dashboard" title="Dashboard" icon={LayoutDashboard}>
              <p className="text-sm text-text-secondary">The dashboard lists all your transcription tasks. Access it from the navigation bar after signing in.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Task card">Each card shows the file name, upload date, audio duration, and current status.</Row>
                <Row label="Status badges"><span className="text-success font-medium">Done</span> — ready to open. <span className="text-warning font-medium">Processing</span> (spinning) — transcription in progress. <span className="text-error font-medium">Error</span> — transcription failed.</Row>
                <Row label="Open">Click <strong className="text-text-primary">Open</strong> on a completed task to enter the editor.</Row>
                <Row label="Rename">Double-click the file name or click the pencil icon that appears on hover to rename the task.</Row>
                <Row label="Delete">Click the trash icon on a card to delete the task and its audio file. This is permanent.</Row>
                <Row label="Bulk delete">Check multiple task cards using their checkboxes, then delete all selected at once.</Row>
                <Row label="Auto-refresh">Cards with "Processing" status refresh automatically — you don't need to reload the page.</Row>
              </div>
            </Section>

            {/* ── Settings ── */}
            <Section id="settings" title="Account Settings" icon={Settings}>
              <p className="text-sm text-text-secondary">Open <strong className="text-text-primary">Settings</strong> from the navigation bar to manage your account, security, and subscription.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Profile">Change your display name. To change your email, enter a new address — a verification link is sent to it before the change takes effect.</Row>
                <Row label="Security">Change your password (requires the current password). Also contains a button to sign out all devices at once.</Row>
                <Row label="Sessions">See every device and browser currently signed in. Each entry shows device type, IP address, and last active time. Click <strong className="text-text-primary">Sign out</strong> to revoke any individual session, or <strong className="text-text-primary">Sign out all others</strong> to keep only the current session.</Row>
                <Row label="Notifications">Toggle email notifications for transcription completion and usage limit warnings. Also contains an <strong className="text-text-primary">Export my data</strong> button that downloads a JSON file of all personal data stored about you (GDPR).</Row>
                <Row label="Subscription">View your current plan, status, renewal date, and monthly minutes quota bar. Upgrade to a paid plan, open the billing portal to manage payment details, or cancel your subscription (access continues until the end of the billing period).</Row>
                <Row label="Danger Zone">Permanently delete your account, all transcriptions, and audio files. Type <span className="font-mono font-bold">DELETE</span> to confirm. Note: if you re-register with the same email, your free usage quota does <strong>not</strong> reset.</Row>
              </div>
            </Section>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Help;
