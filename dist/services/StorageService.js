"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageService = void 0;
const types_1 = require("../types");
const redis_1 = require("../config/redis");
const errorHandler_1 = require("../utils/errorHandler");
class StorageService {
    constructor() {
        this.DOCUMENT_PREFIX = 'doc:';
        this.STATUS_PREFIX = 'status:';
        this.METADATA_PREFIX = 'meta:';
        this.DOCUMENT_TTL = 7 * 24 * 60 * 60; // 7 days in seconds
    }
    async getClient() {
        try {
            return await (0, redis_1.getRedisClient)();
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            errorHandler_1.errorLogger.error('Failed to connect to Redis', error);
            throw errorHandler_1.ErrorFactory.storageError('connection', undefined, errorMessage);
        }
    }
    async store(document) {
        const startTime = Date.now();
        try {
            const client = await this.getClient();
            const documentKey = `${this.DOCUMENT_PREFIX}${document.id}`;
            const statusKey = `${this.STATUS_PREFIX}${document.id}`;
            const metadataKey = `${this.METADATA_PREFIX}${document.id}`;
            // Prepare document data for storage (exclude buffer for size efficiency)
            const documentData = {
                id: document.id,
                filename: document.filename,
                contentType: document.contentType,
                uploadedAt: document.uploadedAt.toISOString(),
                status: document.status,
            };
            if (document.processedAt) {
                documentData.processedAt = document.processedAt.toISOString();
            }
            // Prepare metadata if available
            const metadata = {
                ocrResult: document.ocrResult,
                extractedMetadata: document.extractedMetadata,
                validationErrors: document.validationErrors,
            };
            // Use pipeline for atomic operations
            const pipeline = client.multi();
            // Store document data
            pipeline.hSet(documentKey, documentData);
            pipeline.expire(documentKey, this.DOCUMENT_TTL);
            // Store status separately for quick access
            pipeline.set(statusKey, document.status);
            pipeline.expire(statusKey, this.DOCUMENT_TTL);
            // Store metadata if present
            if (document.ocrResult || document.extractedMetadata || document.validationErrors) {
                pipeline.hSet(metadataKey, {
                    data: JSON.stringify(metadata)
                });
                pipeline.expire(metadataKey, this.DOCUMENT_TTL);
            }
            // Store file buffer separately with compression flag
            if (document.buffer) {
                const bufferKey = `${this.DOCUMENT_PREFIX}${document.id}:buffer`;
                pipeline.set(bufferKey, document.buffer);
                pipeline.expire(bufferKey, this.DOCUMENT_TTL);
            }
            await pipeline.exec();
            const operationTime = Date.now() - startTime;
            errorHandler_1.errorLogger.info('Document stored successfully', {
                documentId: document.id,
                status: document.status,
                operationTime,
                hasBuffer: !!document.buffer,
                hasMetadata: !!(document.ocrResult || document.extractedMetadata)
            });
            return document.id;
        }
        catch (error) {
            const operationTime = Date.now() - startTime;
            errorHandler_1.errorLogger.error('Failed to store document', error, {
                documentId: document.id,
                operationTime
            });
            throw errorHandler_1.ErrorFactory.storageError('store', document.id, error.message);
        }
    }
    async retrieve(id) {
        const startTime = Date.now();
        try {
            const client = await this.getClient();
            const documentKey = `${this.DOCUMENT_PREFIX}${id}`;
            const metadataKey = `${this.METADATA_PREFIX}${id}`;
            const bufferKey = `${this.DOCUMENT_PREFIX}${id}:buffer`;
            // Get document data
            const documentData = await client.hGetAll(documentKey);
            if (!documentData || Object.keys(documentData).length === 0) {
                errorHandler_1.errorLogger.info('Document not found in storage', { documentId: id });
                return null;
            }
            // Get metadata
            const metadataResult = await client.hGet(metadataKey, 'data');
            let metadata = {};
            if (metadataResult) {
                try {
                    metadata = JSON.parse(metadataResult);
                }
                catch (parseError) {
                    errorHandler_1.errorLogger.warn('Failed to parse document metadata', {
                        documentId: id,
                        error: parseError.message
                    });
                }
            }
            // Get buffer
            const bufferResult = await client.get(bufferKey);
            const buffer = bufferResult ? Buffer.from(bufferResult, 'binary') : null;
            // Reconstruct ProcessedDocument
            const processedDocument = {
                id: documentData.id,
                filename: documentData.filename,
                contentType: documentData.contentType,
                buffer: buffer || Buffer.alloc(0),
                uploadedAt: new Date(documentData.uploadedAt),
                status: documentData.status,
                processedAt: documentData.processedAt ? new Date(documentData.processedAt) : undefined,
                ocrResult: metadata.ocrResult,
                extractedMetadata: metadata.extractedMetadata,
                validationErrors: metadata.validationErrors,
            };
            const operationTime = Date.now() - startTime;
            errorHandler_1.errorLogger.info('Document retrieved successfully', {
                documentId: id,
                status: processedDocument.status,
                operationTime,
                hasBuffer: !!buffer,
                hasMetadata: !!(metadata.ocrResult || metadata.extractedMetadata)
            });
            return processedDocument;
        }
        catch (error) {
            const operationTime = Date.now() - startTime;
            errorHandler_1.errorLogger.error('Failed to retrieve document', error, {
                documentId: id,
                operationTime
            });
            throw errorHandler_1.ErrorFactory.storageError('retrieve', id, error.message);
        }
    }
    async updateStatus(id, status) {
        try {
            const client = await this.getClient();
            const documentKey = `${this.DOCUMENT_PREFIX}${id}`;
            const statusKey = `${this.STATUS_PREFIX}${id}`;
            // Check if document exists
            const exists = await client.exists(documentKey);
            if (!exists) {
                throw new Error(`Document ${id} not found`);
            }
            // Update status in both locations
            const pipeline = client.multi();
            pipeline.hSet(documentKey, { status });
            pipeline.set(statusKey, status);
            // Update processedAt timestamp if status indicates completion
            if (status === types_1.DocumentStatus.PROCESSED ||
                status === types_1.DocumentStatus.VALIDATED ||
                status === types_1.DocumentStatus.FAILED) {
                pipeline.hSet(documentKey, { processedAt: new Date().toISOString() });
            }
            await pipeline.exec();
            console.log(`Document ${id} status updated to ${status}`);
        }
        catch (error) {
            console.error(`Failed to update status for document ${id}:`, error);
            throw new Error(`Status update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async getStatus(id) {
        try {
            const client = await this.getClient();
            const statusKey = `${this.STATUS_PREFIX}${id}`;
            const status = await client.get(statusKey);
            return status;
        }
        catch (error) {
            console.error(`Failed to get status for document ${id}:`, error);
            throw new Error(`Status retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async exists(id) {
        try {
            const client = await this.getClient();
            const documentKey = `${this.DOCUMENT_PREFIX}${id}`;
            const exists = await client.exists(documentKey);
            return exists === 1;
        }
        catch (error) {
            console.error(`Failed to check existence for document ${id}:`, error);
            return false;
        }
    }
    async delete(id) {
        try {
            const client = await this.getClient();
            const documentKey = `${this.DOCUMENT_PREFIX}${id}`;
            const statusKey = `${this.STATUS_PREFIX}${id}`;
            const metadataKey = `${this.METADATA_PREFIX}${id}`;
            const bufferKey = `${this.DOCUMENT_PREFIX}${id}:buffer`;
            const pipeline = client.multi();
            pipeline.del(documentKey);
            pipeline.del(statusKey);
            pipeline.del(metadataKey);
            pipeline.del(bufferKey);
            const results = await pipeline.exec();
            // Check if at least the main document key was deleted
            const deletedCount = (results && results[0] && Array.isArray(results[0]) && typeof results[0][1] === 'number') ? results[0][1] : 0;
            return deletedCount > 0;
        }
        catch (error) {
            console.error(`Failed to delete document ${id}:`, error);
            throw new Error(`Delete operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async listDocuments(limit = 100, offset = 0) {
        try {
            const client = await this.getClient();
            const pattern = `${this.DOCUMENT_PREFIX}*`;
            // Use SCAN for better performance with large datasets
            const keys = [];
            let cursor = 0;
            let scanned = 0;
            do {
                const result = await client.scan(cursor.toString(), {
                    MATCH: pattern,
                    COUNT: 100
                });
                cursor = parseInt(result.cursor, 10);
                const foundKeys = result.keys
                    .filter(key => !key.includes(':buffer')) // Exclude buffer keys
                    .map(key => key.replace(this.DOCUMENT_PREFIX, ''));
                keys.push(...foundKeys);
                scanned += foundKeys.length;
            } while (cursor !== 0 && scanned < (offset + limit));
            return keys.slice(offset, offset + limit);
        }
        catch (error) {
            console.error('Failed to list documents:', error);
            throw new Error(`List operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
}
exports.StorageService = StorageService;
//# sourceMappingURL=StorageService.js.map