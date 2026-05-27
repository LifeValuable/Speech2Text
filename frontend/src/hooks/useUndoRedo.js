import { useState, useCallback, useEffect } from 'react';

const MAX_HISTORY = 50;

const useUndoRedo = (initialState, serverFullHistory) => {
  const [history, setHistory] = useState(() => {
    console.log('[useUndoRedo] Init — serverFullHistory:', serverFullHistory);
    console.log('[useUndoRedo] Init — initialState:', initialState);

    if (serverFullHistory && serverFullHistory.length > 0) {
      console.log('[useUndoRedo] Building history from', serverFullHistory.length, 'server versions');
      const built = serverFullHistory.map((item, i) => {
        const hasParagraphs = Array.isArray(item.state?.paragraphs);
        console.log('[useUndoRedo] Version', i, '— name:', item.name, 'hasParagraphs:', hasParagraphs);
        return {
          state: item.state,
          name: item.name,
          timestamp: item.timestamp || Date.now(),
        };
      });
      return built;
    }

    console.log('[useUndoRedo] No server history, starting fresh');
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

  // Когда fullHistory наконец загружается (асинхронно), обновляем историю
  useEffect(() => {
    console.log('[useUndoRedo] useEffect triggered — serverFullHistory:', serverFullHistory, 'length:', serverFullHistory?.length);
    if (!serverFullHistory || serverFullHistory.length === 0) return;
    
    console.log('[useUndoRedo] useEffect — serverFullHistory updated, length:', serverFullHistory.length);
    
    setHistory(() => {
      const built = serverFullHistory.map(item => ({
        state: item.state,
        name: item.name,
        timestamp: item.timestamp || Date.now(),
      }));
      console.log('[useUndoRedo] History rebuilt from server, entries:', built.length);
      return built;
    });
    setCurrentIndex(serverFullHistory.length - 1);
  }, [serverFullHistory]);

  const pushState = useCallback((newState, actionName = 'Change') => {
    console.log('[useUndoRedo] Push state:', actionName);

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
      console.log('[useUndoRedo] Undo to index:', newIndex);
      return history[newIndex].state;
    }
    return null;
  }, [currentIndex, history]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      console.log('[useUndoRedo] Redo to index:', newIndex);
      return history[newIndex].state;
    }
    return null;
  }, [currentIndex, history]);

  const jumpTo = useCallback((index) => {
    if (index >= 0 && index < history.length) {
      setCurrentIndex(index);
      console.log('[useUndoRedo] Jump to index:', index);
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
  console.log('[useUndoRedo] Render — historyList length:', historyList.length, 'currentIndex:', currentIndex);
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