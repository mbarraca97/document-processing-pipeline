"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.documentsRouter = void 0;
const express_1 = require("express");
const crypto_1 = require("crypto");
const upload_1 = require("../middleware/upload");
const types_1 = require("../../types");
const services_1 = require("../../services");
const errorHandler_1 = require("../../utils/errorHandler");
const router = (0, express_1.Router)();
exports.documentsRouter = router;
// Initialize services with proper dependency injection
const ocrService = new services_1.OCRService(30000); // 30 second OCR timeout
const validationService = new services_1.ValidationService();
const storageService = new services_1.StorageService();
const documentService = new services_1.DocumentService(ocrService, validationService, storageService, 60000); // 60 second pipeline timeout
// POST /documents - Upload document endpoint
router.post('/', upload_1.upload.single('document'), (0, errorHandler_1.asyncErrorHandler)(async (req, res) => {
    // Check if file was uploaded
    if (!req.file) {
        throw errorHandler_1.ErrorFactory.noFileProvided();
    }
    // Generate unique document ID
    const documentId = (0, crypto_1.randomUUID)();
    // Create document object
    const document = {
        id: documentId,
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        buffer: req.file.buffer,
        uploadedAt: new Date(),
        status: types_1.DocumentStatus.UPLOADED
    };
    // Log successful upload
    errorHandler_1.errorLogger.info('Document uploaded successfully', {
        documentId,
        filename: document.filename,
        contentType: document.contentType,
        size: req.file.size
    });
    // Trigger async processing with proper error handling
    documentService.processDocumentAsync(document).catch(error => {
        errorHandler_1.errorLogger.error('Background processing failed', error, { documentId });
    });
    // Return success response immediately
    const response = {
        documentId: document.id,
        status: document.status,
        message: 'Document uploaded successfully and processing started'
    };
    res.status(201).json(response);
}));
// GET /documents/:id - Get document status endpoint
router.get('/:id', (0, errorHandler_1.asyncErrorHandler)(async (req, res) => {
    const documentId = req.params.id;
    // Validate document ID format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(documentId)) {
        throw errorHandler_1.ErrorFactory.invalidDocumentId(documentId);
    }
    // Check if document exists
    const exists = await documentService.documentExists(documentId);
    if (!exists) {
        throw errorHandler_1.ErrorFactory.documentNotFound(documentId);
    }
    // Get document status
    const status = await documentService.getDocumentStatus(documentId);
    if (!status) {
        throw new errorHandler_1.DocumentProcessingError('Unable to retrieve document status', 'STATUS_RETRIEVAL_ERROR', 500, documentId);
    }
    // Get full document for additional details if processing is complete
    let processedAt;
    let errors;
    if (status === types_1.DocumentStatus.PROCESSED || status === types_1.DocumentStatus.VALIDATED || status === types_1.DocumentStatus.FAILED) {
        const processedDoc = await documentService.getProcessedDocument(documentId);
        if (processedDoc) {
            processedAt = processedDoc.processedAt;
            if (status === types_1.DocumentStatus.FAILED && processedDoc.validationErrors) {
                errors = processedDoc.validationErrors;
            }
        }
    }
    const response = {
        documentId,
        status,
        processedAt,
        errors
    };
    errorHandler_1.errorLogger.info('Document status retrieved successfully', { documentId, status });
    res.json(response);
}));
// GET /documents/:id/data - Get processed document data endpoint
router.get('/:id/data', (0, errorHandler_1.asyncErrorHandler)(async (req, res) => {
    const documentId = req.params.id;
    // Validate document ID format (UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(documentId)) {
        throw errorHandler_1.ErrorFactory.invalidDocumentId(documentId);
    }
    // Retrieve processed document
    const processedDoc = await documentService.getProcessedDocument(documentId);
    if (!processedDoc) {
        throw errorHandler_1.ErrorFactory.documentNotFound(documentId);
    }
    // Check if document processing is complete
    if (processedDoc.status === types_1.DocumentStatus.UPLOADED || processedDoc.status === types_1.DocumentStatus.PROCESSING) {
        throw errorHandler_1.ErrorFactory.processingInProgress(documentId, processedDoc.status);
    }
    // Return processed document data
    const response = {
        documentId: processedDoc.id,
        filename: processedDoc.filename,
        status: processedDoc.status,
        extractedMetadata: processedDoc.extractedMetadata,
        validationErrors: processedDoc.validationErrors,
        processedAt: processedDoc.processedAt
    };
    errorHandler_1.errorLogger.info('Document data retrieved successfully', {
        documentId,
        status: processedDoc.status,
        hasMetadata: !!processedDoc.extractedMetadata
    });
    res.json(response);
}));
//# sourceMappingURL=documents.js.map