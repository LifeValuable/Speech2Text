package com.transcriber.service;

import com.transcriber.model.TranscriptionTask;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TaskStore {

    private static final Logger log = LoggerFactory.getLogger(TaskStore.class);
    private final ConcurrentHashMap<String, TranscriptionTask> tasks = new ConcurrentHashMap<>();

    public void add(TranscriptionTask task) {
        tasks.put(task.getTaskId(), task);
        log.info("Task {} stored (total tasks: {})", task.getTaskId(), tasks.size());
    }

    public Optional<TranscriptionTask> get(String taskId) {
        TranscriptionTask task = tasks.get(taskId);
        if (task == null) {
            log.info("Task {} not found in store", taskId);
        } else {
            log.debug("Task {} retrieved from store", taskId);
        }
        return Optional.ofNullable(task);
    }

    public void remove(String taskId) {
        tasks.remove(taskId);
        log.info("Task {} removed from store", taskId);
    }

    public ConcurrentHashMap<String, TranscriptionTask> getAll() {
        return tasks;
    }
}