import { useState, useCallback } from 'react';

const STORAGE_KEY = 'tour_completed';

const useTour = () => {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const start = useCallback(() => {
    setCurrentStep(0);
    setIsActive(true);
  }, []);

  const stop = useCallback(() => {
    setIsActive(false);
    localStorage.setItem(STORAGE_KEY, '1');
  }, []);

  const next = useCallback((totalSteps) => {
    setCurrentStep(prev => {
      if (prev >= totalSteps - 1) {
        setIsActive(false);
        localStorage.setItem(STORAGE_KEY, '1');
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const prev = useCallback(() => {
    setCurrentStep(p => Math.max(0, p - 1));
  }, []);

  const isCompleted = () => localStorage.getItem(STORAGE_KEY) === '1';

  return { isActive, currentStep, start, stop, next, prev, isCompleted };
};

export default useTour;
