const IllustrationUpload = () => (
  <div className="flex flex-col items-center justify-center gap-4 h-full">
    <div className="w-48 h-32 border-2 border-dashed border-border-primary rounded-xl flex flex-col items-center justify-center gap-2 bg-bg-primary/50 relative">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="6" y="4" width="20" height="24" rx="3" fill="currentColor" className="text-border-primary" />
        <rect x="10" y="8" width="12" height="2" rx="1" fill="currentColor" className="text-text-tertiary" />
        <rect x="10" y="13" width="8" height="2" rx="1" fill="currentColor" className="text-text-tertiary" />
        <circle cx="22" cy="22" r="7" fill="currentColor" className="text-accent" />
        <path d="M22 18v8M18 22l4-4 4 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-xs text-text-tertiary font-medium">Drop file here</span>
      <span className="text-[10px] text-text-tertiary opacity-60">MP3, WAV, OGG, FLAC</span>
    </div>
    <div className="flex items-center gap-2 text-xs text-text-tertiary">
      <span className="px-2 py-0.5 rounded bg-bg-tertiary border border-border-secondary">MP3</span>
      <span className="px-2 py-0.5 rounded bg-bg-tertiary border border-border-secondary">WAV</span>
      <span className="px-2 py-0.5 rounded bg-bg-tertiary border border-border-secondary">OGG</span>
      <span className="px-2 py-0.5 rounded bg-bg-tertiary border border-border-secondary">FLAC</span>
    </div>
  </div>
);

export default IllustrationUpload;
