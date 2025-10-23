import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { upload } from '../middleware/upload';
import { 
  Document, 
  DocumentStatus, 
  UploadResponse, 
  StatusResponse, 
  DocumentDataResponse 
} from '../../types';
import { DocumentService, OCRService, ValidationService, StorageService } from '../../services';
import { 
  asyncErrorHandler, 
  ErrorFactory, 
  errorLogger,
  DocumentProcessingError 
} from '../../utils/errorHandler';

const router = Router();

// Initialize services with proper dependency injection
const ocrService = new OCRService(30000); // 30 second OCR timeout
const validationService = new ValidationService();
const storageService = new StorageService();
const documentService = new DocumentService(ocrService, validationService, storageService, 60000); // 60 second pipeline timeout

// POST /documents - Upload document endpoint
router.post('/', upload.single('document'), asyncErrorHandler(async (req: Request, res: Response) => {
  // Check if file was uploaded
  if (!req.file) {
    throw ErrorFactory.noFileProvided();
  }

  // Generate unique document ID
  const documentId = randomUUID();
  
  // Create document object
  const document: Document = {
    id: documentId,
    filename: req.file.originalname,
    contentType: req.file.mimetype,
    buffer: req.file.buffer,
    uploadedAt: new Date(),
    status: DocumentStatus.UPLOADED
  };

  // Log successful upload
  errorLogger.info('Document uploaded successfully', {
    documentId,
    filename: document.filename,
    contentType: document.contentType,
    size: req.file.size
  });

  // Trigger async processing with proper error handling
  documentService.processDocumentAsync(document).catch(error => {
    errorLogger.error('Background processing failed', error, { documentId });
  });

  // Return success response immediately
  const response: UploadResponse = {
    documentId: document.id,
    status: document.status,
    message: 'Document uploaded successfully and processing started'
  };

  res.status(201).json(response);
}));

// GET /documents/:id - Get document status endpoint
router.get('/:id', asyncErrorHandler(async (req: Request, res: Response) => {
  const documentId = req.params.id;

  // Validate document ID format (UUID)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(documentId)) {
    throw ErrorFactory.invalidDocumentId(documentId);
  }

  // Check if document exists
  const exists = await documentService.documentExists(documentId);
  if (!exists) {
    throw ErrorFactory.documentNotFound(documentId);
  }

  // Get document status
  const status = await documentService.getDocumentStatus(documentId);
  if (!status) {
    throw new DocumentProcessingError(
      'Unable to retrieve document status',
      'STATUS_RETRIEVAL_ERROR' as any,
      500,
      documentId
    );
  }

  // Get full document for additional details if processing is complete
  let processedAt: Date | undefined;
  let errors: any[] | undefined;

  if (status === DocumentStatus.PROCESSED || status === DocumentStatus.VALIDATED || status === DocumentStatus.FAILED) {
    const processedDoc = await documentService.getProcessedDocument(documentId);
    if (processedDoc) {
      processedAt = processedDoc.processedAt;
      if (status === DocumentStatus.FAILED && processedDoc.validationErrors) {
        errors = processedDoc.validationErrors;
      }
    }
  }

  const response: StatusResponse = {
    documentId,
    status,
    processedAt,
    errors
  };

  errorLogger.info('Document status retrieved successfully', { documentId, status });
  res.json(response);
}));

// GET /documents/:id/data - Get processed document data endpoint
router.get('/:id/data', asyncErrorHandler(async (req: Request, res: Response) => {
  const documentId = req.params.id;

  // Validate document ID format (UUID)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(documentId)) {
    throw ErrorFactory.invalidDocumentId(documentId);
  }

  // Retrieve processed document
  const processedDoc = await documentService.getProcessedDocument(documentId);
  if (!processedDoc) {
    throw ErrorFactory.documentNotFound(documentId);
  }

  // Check if document processing is complete
  if (processedDoc.status === DocumentStatus.UPLOADED || processedDoc.status === DocumentStatus.PROCESSING) {
    throw ErrorFactory.processingInProgress(documentId, processedDoc.status);
  }

  // Return processed document data
  const response: DocumentDataResponse = {
    documentId: processedDoc.id,
    filename: processedDoc.filename,
    status: processedDoc.status,
    extractedMetadata: processedDoc.extractedMetadata,
    validationErrors: processedDoc.validationErrors,
    processedAt: processedDoc.processedAt
  };

  errorLogger.info('Document data retrieved successfully', { 
    documentId, 
    status: processedDoc.status,
    hasMetadata: !!processedDoc.extractedMetadata 
  });
  
  res.json(response);
}));

export { router as documentsRouter };