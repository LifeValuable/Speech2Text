const shortcuts = [
  { section: 'Playback', items: [
    { keys: ['Space'], desc: 'Play / Pause' },
    { keys: ['←'], desc: 'Skip back 5 seconds' },
    { keys: ['→'], desc: 'Skip forward 5 seconds' },
  ]},
  { section: 'Search', items: [
    { keys: ['Ctrl', 'F'], desc: 'Open search' },
    { keys: ['Ctrl', 'H'], desc: 'Open search & replace' },
    { keys: ['Enter'], desc: 'Next match' },
    { keys: ['Shift', 'Enter'], desc: 'Previous match' },
    { keys: ['F3'], desc: 'Next match (anywhere)' },
    { keys: ['Shift', 'F3'], desc: 'Previous match (anywhere)' },
    { keys: ['Esc'], desc: 'Close search' },
  ]},
  { section: 'Editing', items: [
    { keys: ['Double-click'], desc: 'Quick edit word' },
    { keys: ['Alt', 'Click'], desc: 'Open advanced word editor' },
    { keys: ['Ctrl', 'Enter'], desc: 'Save (popup / paragraph editor)' },
    { keys: ['Esc'], desc: 'Cancel editing / Close popup' },
  ]},
  { section: 'Word Popup', items: [
    { keys: ['Ctrl', '←'], desc: 'Merge with previous word' },
    { keys: ['Ctrl', '→'], desc: 'Merge with next word' },
    { keys: ['Ctrl', 'D'], desc: 'Delete word' },
    { keys: ['Ctrl', 'Shift', 'S'], desc: 'Split word' },
  ]},
  { section: 'History', items: [
    { keys: ['Ctrl', 'Z'], desc: 'Undo' },
    { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Redo' },
    { keys: ['Ctrl', 'Shift', 'H'], desc: 'Toggle history panel' },
  ]},
  { section: 'Paragraphs', items: [
    { keys: ['Alt', '+', 'hold'], desc: 'Show split dividers between words' },
    { keys: ['Alt', '+', 'Click', '|'], desc: 'Split paragraph at that point' },
    { keys: ['↑ Merge'], desc: 'Merge with previous paragraph (same speaker)' },
  ]},
  { section: 'General', items: [
    { keys: ['?'], desc: 'Show keyboard shortcuts' },
    { keys: ['Shift', 'Click'], desc: 'Select word range' },
    { keys: ['Ctrl', 'Click'], desc: 'Toggle individual word selection' },
  ]},
];

export default shortcuts;
