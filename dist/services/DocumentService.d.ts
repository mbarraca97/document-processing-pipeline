import { Document, ProcessedDocument, IDocumentService, DocumentStatus } from '../types';
import { OCRService } from './OCRService';
import { ValidationService } from './ValidationService';
import { StorageService } from './StorageService';
/**
 * Document Service that orchestrates the document processing pipeline
 * Coordinates OCR, validation, storage, and status management throughout the entire pipeline
 */
export declare class DocumentService implements IDocumentService {
    private ocrService;
    private validationService;
    private storageService;
    private readonly processingTimeoutMs;
    constructor(ocrService?: OCRService, validationService?: ValidationService, storageService?: StorageService, processingTimeoutMs?: number);
    /**
     * Process a document through the complete pipeline with comprehensive error handling and status management
     * 1. Store initial document and update status to processing
     * 2. OCR extraction and metadata parsing
     * 3. Validation of extracted data
     * 4. Update storage with final results and status
     */
    processDocument(document: Document): Promise<ProcessedDocument>;
    /**
     * Execute the main processing pipeline with status updates at each stage
     */
    private executeProcessingPipeline;
    /**
     * Get appropriate error code based on the current processing stage
     */
    private getErrorCodeForStage;
    /**
     * Process document asynchronously (fire and forget)
     * Useful for background processing without blocking the API response
     */
    processDocumentAsync(document: Document): Promise<void>;
    /**
     * Execute an operation with retry logic for transient failures
     */
    private executeWithRetry;
    /**
     * Safe storage operation with retry logic
     */
    private safeStoreWithRetry;
    /**
     * Utility method to create delays for retry logic
     */
    private delay;
    /**
     * Get document status from storage
     */
    getDocumentStatus(documentId: string): Promise<DocumentStatus | null>;
    /**
     * Retrieve processed document from storage
     */
    getProcessedDocument(documentId: string): Promise<ProcessedDocument | null>;
    /**
     * Check if document exists in storage
     */
    documentExists(documentId: string): Promise<boolean>;
}
//# sourceMappingURL=DocumentService.d.ts.map