import { useState, useCallback, useEffect } from 'react';

const MAX_HISTORY = 50;

const useUndoRedo = (initialState, serverFullHistory) => {
  const [history, setHistory] = useState(() => {
    if (serverFullHistory && serverFullHistory.length > 0) {
      return serverFullHistory.map(item => ({
        state: item.state,
        name: item.name,
        timestamp: item.timestamp || Date.now(),
      }));
    }
    return [
      { state: structuredClone(initialState), name: 'Initial', timestamp: Date.now() }
    ];
  });

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (serverFullHistory && serverFullHistory.length > 0) {
      return serverFullHistory.length - 1;
    }
    return 0;
  });

  useEffect(() => {
    if (!serverFullHistory || serverFullHistory.length === 0) return;

    setHistory(() => {
      const original = { state: structuredClone(initialState), name: 'Original', timestamp: 0 };
      const saved = serverFullHistory.map(item => ({
        state: item.state,
        name: item.name,
        timestamp: item.timestamp || Date.now(),
      }));
      return [original, ...saved];
    });
    setCurrentIndex(serverFullHistory.length);
  }, [serverFullHistory]);

  const pushState = useCallback((newState, actionName = 'Change') => {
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
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      return history[newIndex].state;
    }
    return null;
  }, [currentIndex, history]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      return history[newIndex].state;
    }
    return null;
  }, [currentIndex, history]);

  const jumpTo = useCallback((index) => {
    if (index >= 0 && index < history.length) {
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
    currentIndex,
    getFullHistory: () => history,
  };
};

export default useUndoRedo;
