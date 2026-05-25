import { useState, useCallback, useRef } from 'react';

const MAX_HISTORY = 50;

const useUndoRedo = (initialState) => {
  const [history, setHistory] = useState([
    { state: structuredClone(initialState), name: 'Initial' }
  ]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const skipNextRef = useRef(false);

  const pushState = useCallback((newState, actionName = 'Change') => {
    if (skipNextRef.current) {
      skipNextRef.current = false;
      return;
    }

    setHistory(prev => {
      const newHistory = prev.slice(0, currentIndex + 1);
      newHistory.push({
        state: structuredClone(newState),
        name: actionName,
        timestamp: Date.now(),
      });
      
      if (newHistory.length > MAX_HISTORY) {
        newHistory.shift();
        return newHistory;
      }
      
      return newHistory;
    });

    setCurrentIndex(prev => {
      const newIndex = prev + 1;
      return Math.min(newIndex, MAX_HISTORY - 1);
    });
  }, [currentIndex]);

  const undo = useCallback(() => {
    if (currentIndex > 0) {
      skipNextRef.current = true;
      setCurrentIndex(prev => prev - 1);
      return history[currentIndex - 1].state;
    }
    return null;
  }, [currentIndex, history]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      skipNextRef.current = true;
      setCurrentIndex(prev => prev + 1);
      return history[currentIndex + 1].state;
    }
    return null;
  }, [currentIndex, history]);

  const jumpTo = useCallback((index) => {
    if (index >= 0 && index < history.length) {
      skipNextRef.current = true;
      setCurrentIndex(index);
      return history[index].state;
    }
    return null;
  }, [history]);

  const currentState = history[currentIndex]?.state;
  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < history.length - 1;

  const historyList = history.map((item, index) => ({
    index,
    name: item.name,
    timestamp: item.timestamp,
    isCurrent: index === currentIndex,
  }));

  return {
    currentState,
    canUndo,
    canRedo,
    historyList,
    pushState,
    undo,
    redo,
    jumpTo,
  };
};

export default useUndoRedo;