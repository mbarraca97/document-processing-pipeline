import { Document, ProcessedDocument, IDocumentService, DocumentStatus } from '../types';
import { ProcessedDocumentModel } from '../models/Document';
import { OCRService } from './OCRService';
import { ValidationService } from './ValidationService';
import { StorageService } from './StorageService';
import { ErrorFactory, errorLogger, DocumentProcessingError } from '../utils/errorHandler';

/**
 * Document Service that orchestrates the document processing pipeline
 * Coordinates OCR, validation, storage, and status management throughout the entire pipeline
 */
export class DocumentService implements IDocumentService {
  private ocrService: OCRService;
  private validationService: ValidationService;
  private storageService: StorageService;
  private readonly processingTimeoutMs: number;

  constructor(
    ocrService?: OCRService, 
    validationService?: ValidationService,
    storageService?: StorageService,
    processingTimeoutMs: number = 60000 // 60 second default timeout for entire pipeline
  ) {
    this.ocrService = ocrService || new OCRService();
    this.validationService = validationService || new ValidationService();
    this.storageService = storageService || new StorageService();
    this.processingTimeoutMs = processingTimeoutMs;
  }

  /**
   * Process a document through the complete pipeline with comprehensive error handling and status management
   * 1. Store initial document and update status to processing
   * 2. OCR extraction and metadata parsing
   * 3. Validation of extracted data
   * 4. Update storage with final results and status
   */
  async processDocument(document: Document): Promise<ProcessedDocument> {
    const processedDoc = new ProcessedDocumentModel(document);
    let currentStage = 'initialization';
    const startTime = Date.now();

    try {
      errorLogger.info('Starting document processing', {
        documentId: document.id,
        filename: document.filename,
        contentType: document.contentType,
        timeoutMs: this.processingTimeoutMs
      });

      // Create timeout promise for entire pipeline
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          const timeoutError = ErrorFactory.processingTimeout(document.id, this.processingTimeoutMs);
          timeoutError.message = `Document processing timed out after ${this.processingTimeoutMs}ms at stage: ${currentStage}`;
          reject(timeoutError);
        }, this.processingTimeoutMs);
      });

      // Process with timeout
      const result = await Promise.race([
        this.executeProcessingPipeline(processedDoc, (stage) => { currentStage = stage; }),
        timeoutPromise
      ]);

      const processingTime = Date.now() - startTime;
      errorLogger.info('Document processing completed successfully', {
        documentId: document.id,
        finalStatus: result.status,
        processingTime
      });

      return result;
    } catch (error) {
      const processingTime = Date.now() - startTime;
      
      // Handle timeout errors specifically
      if (error instanceof DocumentProcessingError && error.code === 'PROCESSING_TIMEOUT') {
        errorLogger.error('Document processing timed out', error, {
          documentId: document.id,
          currentStage,
          processingTime,
          timeoutMs: this.processingTimeoutMs
        });
        
        processedDoc.markAsFailed([{
          field: 'processing_timeout',
          message: error.message,
          code: 'PROCESSING_TIMEOUT'
        }]);
      } else {
        // Handle other processing errors
        const errorMessage = error instanceof Error ? error.message : 'Document processing failed';
        errorLogger.error('Document processing failed', error as Error, {
          documentId: document.id,
          currentStage,
          processingTime
        });
        
        processedDoc.markAsFailed([{
          field: 'processing',
          message: `Processing failed at ${currentStage}: ${errorMessage}`,
          code: 'PROCESSING_PIPELINE_FAILED'
        }]);
      }

      // Attempt to store the failed document state with retry logic
      await this.safeStoreWithRetry(processedDoc, 3);

      return processedDoc;
    }
  }

  /**
   * Execute the main processing pipeline with status updates at each stage
   */
  private async executeProcessingPipeline(
    processedDoc: ProcessedDocumentModel, 
    stageCallback: (stage: string) => void
  ): Promise<ProcessedDocument> {
    const documentId = processedDoc.id;

    try {
      // Stage 1: Initial storage and status update
      stageCallback('initial_storage');
      processedDoc.updateStatus(DocumentStatus.PROCESSING);
      await this.safeStoreWithRetry(processedDoc, 3);
      errorLogger.info('Document status updated to PROCESSING', { documentId });

      // Stage 2: OCR extraction with retry logic
      stageCallback('ocr_extraction');
      const ocrResult = await this.executeWithRetry(
        () => this.ocrService.extractText(processedDoc.buffer),
        2, // 2 retries for OCR
        `OCR extraction for document ${documentId}`
      );
      processedDoc.setOCRResult(ocrResult);
      errorLogger.info('OCR extraction completed', { 
        documentId, 
        confidence: ocrResult.confidence,
        textLength: ocrResult.text.length 
      });

      // Update storage with OCR results
      await this.safeStoreWithRetry(processedDoc, 3);

      // Stage 3: Metadata extraction
      stageCallback('metadata_extraction');
      const metadata = this.ocrService.parseMetadata(ocrResult);
      processedDoc.setExtractedMetadata(metadata);
      errorLogger.info('Metadata extraction completed', { 
        documentId, 
        documentType: metadata.documentType,
        fieldsCount: Object.keys(metadata.extractedFields).length
      });

      // Update status to processed after successful OCR and metadata extraction
      processedDoc.updateStatus(DocumentStatus.PROCESSED);
      await this.safeStoreWithRetry(processedDoc, 3);

      // Stage 4: Validation
      stageCallback('validation');
      const validationResult = this.validationService.validate(metadata);
      
      if (validationResult.isValid) {
        // Validation passed - mark as validated
        processedDoc.setValidationErrors([]);
        processedDoc.updateStatus(DocumentStatus.VALIDATED);
        errorLogger.info('Document validation passed', { documentId });
      } else {
        // Validation failed - mark as failed with errors
        processedDoc.setValidationErrors(validationResult.errors);
        processedDoc.updateStatus(DocumentStatus.FAILED);
        errorLogger.warn('Document validation failed', { 
          documentId, 
          errorCount: validationResult.errors.length,
          errors: validationResult.errors.map(e => e.code)
        });
      }

      // Stage 5: Final storage update
      stageCallback('final_storage');
      await this.safeStoreWithRetry(processedDoc, 3);
      errorLogger.info('Document processing pipeline completed', { 
        documentId, 
        finalStatus: processedDoc.status 
      });

      return processedDoc;

    } catch (error) {
      // Handle stage-specific errors
      const errorMessage = error instanceof Error ? error.message : 'Processing stage failed';
      const currentStage = stageCallback.toString();
      
      errorLogger.error('Processing stage failed', error as Error, {
        documentId,
        stage: currentStage,
        errorMessage
      });
      
      // Mark document as failed with specific error details
      processedDoc.markAsFailed([{
        field: 'processing_stage',
        message: errorMessage,
        code: this.getErrorCodeForStage(currentStage)
      }]);

      // Store the failed state with retry
      await this.safeStoreWithRetry(processedDoc, 3);

      return processedDoc;
    }
  }

  /**
   * Get appropriate error code based on the current processing stage
   */
  private getErrorCodeForStage(stage: string): string {
    if (stage.includes('ocr')) return 'OCR_PROCESSING_FAILED';
    if (stage.includes('metadata')) return 'METADATA_EXTRACTION_FAILED';
    if (stage.includes('validation')) return 'VALIDATION_FAILED';
    if (stage.includes('storage')) return 'STORAGE_FAILED';
    return 'PROCESSING_STAGE_FAILED';
  }

  /**
   * Process document asynchronously (fire and forget)
   * Useful for background processing without blocking the API response
   */
  async processDocumentAsync(document: Document): Promise<void> {
    try {
      await this.processDocument(document);
    } catch (error) {
      errorLogger.error('Async processing failed', error as Error, { 
        documentId: document.id 
      });
    }
  }

  /**
   * Execute an operation with retry logic for transient failures
   */
  private async executeWithRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number,
    operationName: string,
    retryDelayMs: number = 1000
  ): Promise<T> {
    let lastError: Error | undefined;
    
    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt <= maxRetries) {
          errorLogger.warn(`${operationName} failed, retrying`, {
            attempt,
            maxRetries,
            error: lastError.message,
            retryDelayMs
          });
          
          // Wait before retrying (exponential backoff)
          await this.delay(retryDelayMs * attempt);
        }
      }
    }
    
    // lastError will be defined here since we only reach this point if there was an error
    const finalError = lastError || new Error(`${operationName} failed after all retries`);
    
    errorLogger.error(`${operationName} failed after all retries`, finalError, {
      totalAttempts: maxRetries + 1
    });
    
    throw finalError;
  }

  /**
   * Safe storage operation with retry logic
   */
  private async safeStoreWithRetry(
    processedDoc: ProcessedDocumentModel, 
    maxRetries: number = 3
  ): Promise<void> {
    try {
      await this.executeWithRetry(
        () => this.storageService.store(processedDoc),
        maxRetries,
        `Storage operation for document ${processedDoc.id}`,
        500 // 500ms base delay for storage retries
      );
    } catch (error) {
      errorLogger.error('Failed to store document after all retries', error as Error, {
        documentId: processedDoc.id,
        maxRetries
      });
      
      // Don't throw here - we want to continue processing even if storage fails
      // The error is already logged and the document state is preserved in memory
    }
  }

  /**
   * Utility method to create delays for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get document status from storage
   */
  async getDocumentStatus(documentId: string): Promise<DocumentStatus | null> {
    try {
      return await this.storageService.getStatus(documentId);
    } catch (error) {
      console.error(`Failed to get status for document ${documentId}:`, error);
      return null;
    }
  }

  /**
   * Retrieve processed document from storage
   */
  async getProcessedDocument(documentId: string): Promise<ProcessedDocument | null> {
    try {
      return await this.storageService.retrieve(documentId);
    } catch (error) {
      console.error(`Failed to retrieve document ${documentId}:`, error);
      return null;
    }
  }

  /**
   * Check if document exists in storage
   */
  async documentExists(documentId: string): Promise<boolean> {
    try {
      return await this.storageService.exists(documentId);
    } catch (error) {
      console.error(`Failed to check existence for document ${documentId}:`, error);
      return false;
    }
  }
}