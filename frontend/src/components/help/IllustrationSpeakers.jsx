const IllustrationSpeakers = () => (
  <div className="flex flex-col gap-3 w-full max-w-xs">
    <div className="bg-bg-primary/60 rounded-xl p-3 border border-border-secondary">
      <div className="flex items-center gap-2 mb-2">
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-500">Speaker A</span>
      </div>
      <p className="text-xs text-text-secondary leading-relaxed">Good morning everyone. Let's start with a brief overview of today's agenda…</p>
    </div>
    <div className="bg-bg-primary/60 rounded-xl p-3 border border-border-secondary">
      <div className="flex items-center gap-2 mb-2">
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-500">Speaker B</span>
      </div>
      <p className="text-xs text-text-secondary leading-relaxed">Thank you. I'll be presenting the quarterly results and our key findings…</p>
    </div>
    <p className="text-xs text-text-tertiary text-center">Click a name to rename · Colors assigned automatically</p>
  </div>
);

export default IllustrationSpeakers;
