package com.transcriber.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.apache.ApacheHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;

/**
 * Manages audio files in Yandex Object Storage (S3-compatible API).
 * Uses presigned URLs so SpeechKit can read files without IAM viewer role.
 * Required role for the service account: storage.uploader (or storage.editor for deletes).
 */
@Slf4j
@Service
public class YandexStorageService {

    static final String ENDPOINT = "https://storage.yandexcloud.net";
    private static final String REGION = "ru-central1";
    private static final Duration PRESIGN_TTL = Duration.ofMinutes(30);

    private final S3Client s3Client;
    private final S3Presigner presigner;
    private final String bucketName;

    @org.springframework.beans.factory.annotation.Autowired
    public YandexStorageService(
            @Value("${YANDEX_STORAGE_ACCESS_KEY:}") String accessKey,
            @Value("${YANDEX_STORAGE_SECRET_KEY:}") String secretKey,
            @Value("${YANDEX_BUCKET_NAME:transcriber-audio}") String bucketName) {
        this.bucketName = bucketName;
        var credentials = StaticCredentialsProvider.create(
                AwsBasicCredentials.create(
                        accessKey.isBlank() ? "dummy" : accessKey,
                        secretKey.isBlank() ? "dummy" : secretKey));
        var s3Config = S3Configuration.builder().pathStyleAccessEnabled(true).build();

        this.s3Client = S3Client.builder()
                .endpointOverride(URI.create(ENDPOINT))
                .region(Region.of(REGION))
                .credentialsProvider(credentials)
                .serviceConfiguration(s3Config)
                .httpClientBuilder(ApacheHttpClient.builder())
                .build();

        this.presigner = S3Presigner.builder()
                .endpointOverride(URI.create(ENDPOINT))
                .region(Region.of(REGION))
                .credentialsProvider(credentials)
                .serviceConfiguration(s3Config)
                .build();

        if (accessKey.isBlank() || secretKey.isBlank()) {
            log.warn("[Storage] YANDEX_STORAGE_ACCESS_KEY or YANDEX_STORAGE_SECRET_KEY not set — uploads will fail");
        } else {
            log.info("[Storage] Initialized, bucket={}", bucketName);
        }
    }

    // Test constructor
    YandexStorageService(S3Client s3Client, S3Presigner presigner, String bucketName) {
        this.s3Client = s3Client;
        this.presigner = presigner;
        this.bucketName = bucketName;
    }

    /**
     * Uploads the audio file and returns a presigned URL valid for 30 minutes.
     * SpeechKit fetches the file via this URL without needing storage.viewer IAM role.
     */
    public String upload(Path audioPath) throws IOException {
        String key = "audio/" + UUID.randomUUID() + "/" + audioPath.getFileName();

        s3Client.putObject(
                PutObjectRequest.builder()
                        .bucket(bucketName)
                        .key(key)
                        .build(),
                RequestBody.fromFile(audioPath)
        );

        String presignedUrl = presigner.presignGetObject(GetObjectPresignRequest.builder()
                .signatureDuration(PRESIGN_TTL)
                .getObjectRequest(r -> r.bucket(bucketName).key(key))
                .build()).url().toString();

        log.info("[Storage] Uploaded {} → presigned URL (key={})", audioPath.getFileName(), key);
        return presignedUrl;
    }

    /**
     * Deletes an object by its presigned URL (extracts the key from the path).
     * Best-effort — logs warnings on failure.
     */
    public void deleteByUri(String presignedUrl) {
        try {
            // presigned URL format: https://storage.yandexcloud.net/bucket/key?X-Amz-...
            String path = URI.create(presignedUrl).getPath(); // /bucket/key
            String prefix = "/" + bucketName + "/";
            String key = path.startsWith(prefix) ? path.substring(prefix.length()) : path;
            s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .build());
            log.info("[Storage] Deleted {}", key);
        } catch (Exception e) {
            log.warn("[Storage] Failed to delete: {}", e.getMessage());
        }
    }
}
