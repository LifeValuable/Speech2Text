import { SPEAKER_PALETTE } from '../../hooks/useTranscriptEditor';

const SpeakersSidebar = ({ speakers, speakerNames, speakerColorMap, onRename }) => (
  <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
    <h3 className="font-semibold text-text-primary mb-3 text-sm">Speakers</h3>
    <div className="space-y-2">
      {speakers.map((originalKey) => {
        const palette = SPEAKER_PALETTE[speakerColorMap[originalKey] ?? 0];
        return (
          <div key={originalKey} className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} />
            <input
              value={speakerNames[originalKey] ?? originalKey}
              onChange={(e) => onRename(originalKey, e.target.value)}
              className="flex-1 text-sm bg-bg-tertiary border border-border-secondary rounded-lg px-2 py-1.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
              aria-label={`Rename speaker ${originalKey}`}
            />
          </div>
        );
      })}
    </div>
  </div>
);

export default SpeakersSidebar;
