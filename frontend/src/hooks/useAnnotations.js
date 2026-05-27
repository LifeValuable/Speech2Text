import { useCallback } from 'react';

const useAnnotations = (editedParagraphs, speakerNames, pushState, saveDraft) => {
  const setAnnotation = useCallback((pi, annotation) => {
    const updated = editedParagraphs.map((p, i) =>
      i === pi ? { ...p, annotation: annotation || null } : p
    );
    pushState({ paragraphs: updated, speakerNames }, 'Edit annotation');
    saveDraft(updated, speakerNames, 'Edit annotation');
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  return { setAnnotation };
};

export default useAnnotations;