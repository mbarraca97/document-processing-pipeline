"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorFactory = exports.errorLogger = exports.ConsoleErrorLogger = exports.DocumentProcessingError = exports.ErrorCode = void 0;
exports.createErrorResponse = createErrorResponse;
exports.getHttpStatusCode = getHttpStatusCode;
exports.errorHandlingMiddleware = errorHandlingMiddleware;
exports.asyncErrorHandler = asyncErrorHandler;
/**
 * Centralized error handling utilities for the document processing pipeline
 * Provides structured error logging, consistent error responses, and proper HTTP status codes
 */
var ErrorCode;
(function (ErrorCode) {
    // Upload errors
    ErrorCode["NO_FILE_PROVIDED"] = "NO_FILE_PROVIDED";
    ErrorCode["UNSUPPORTED_FILE_TYPE"] = "UNSUPPORTED_FILE_TYPE";
    ErrorCode["FILE_SIZE_EXCEEDED"] = "FILE_SIZE_EXCEEDED";
    ErrorCode["FILE_COUNT_EXCEEDED"] = "FILE_COUNT_EXCEEDED";
    ErrorCode["UPLOAD_ERROR"] = "UPLOAD_ERROR";
    ErrorCode["UPLOAD_PROCESSING_ERROR"] = "UPLOAD_PROCESSING_ERROR";
    // Document errors
    ErrorCode["INVALID_DOCUMENT_ID"] = "INVALID_DOCUMENT_ID";
    ErrorCode["DOCUMENT_NOT_FOUND"] = "DOCUMENT_NOT_FOUND";
    ErrorCode["DOCUMENT_ALREADY_EXISTS"] = "DOCUMENT_ALREADY_EXISTS";
    // Processing errors
    ErrorCode["OCR_PROCESSING_FAILED"] = "OCR_PROCESSING_FAILED";
    ErrorCode["OCR_TIMEOUT"] = "OCR_TIMEOUT";
    ErrorCode["METADATA_EXTRACTION_FAILED"] = "METADATA_EXTRACTION_FAILED";
    ErrorCode["VALIDATION_FAILED"] = "VALIDATION_FAILED";
    ErrorCode["PROCESSING_TIMEOUT"] = "PROCESSING_TIMEOUT";
    ErrorCode["PROCESSING_PIPELINE_FAILED"] = "PROCESSING_PIPELINE_FAILED";
    ErrorCode["PROCESSING_IN_PROGRESS"] = "PROCESSING_IN_PROGRESS";
    // Storage errors
    ErrorCode["STORAGE_CONNECTION_FAILED"] = "STORAGE_CONNECTION_FAILED";
    ErrorCode["STORAGE_OPERATION_FAILED"] = "STORAGE_OPERATION_FAILED";
    ErrorCode["STORAGE_TIMEOUT"] = "STORAGE_TIMEOUT";
    // API errors
    ErrorCode["STATUS_RETRIEVAL_ERROR"] = "STATUS_RETRIEVAL_ERROR";
    ErrorCode["DATA_RETRIEVAL_ERROR"] = "DATA_RETRIEVAL_ERROR";
    ErrorCode["INVALID_REQUEST"] = "INVALID_REQUEST";
    ErrorCode["NOT_FOUND"] = "NOT_FOUND";
    ErrorCode["INTERNAL_ERROR"] = "INTERNAL_ERROR";
})(ErrorCode || (exports.ErrorCode = ErrorCode = {}));
/**
 * Custom error class for application-specific errors
 */
class DocumentProcessingError extends Error {
    constructor(message, code, statusCode = 500, documentId, details) {
        super(message);
        this.isOperational = true;
        this.name = 'DocumentProcessingError';
        this.code = code;
        this.statusCode = statusCode;
        this.documentId = documentId;
        this.details = details;
        // Maintains proper stack trace for where our error was thrown (only available on V8)
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, DocumentProcessingError);
        }
    }
}
exports.DocumentProcessingError = DocumentProcessingError;
/**
 * Simple console-based logger implementation
 */
class ConsoleErrorLogger {
    error(message, error, context) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: 'ERROR',
            message,
            error: {
                name: error.name,
                message: error.message,
                stack: error.stack
            },
            context
        };
        console.error(JSON.stringify(logEntry, null, 2));
    }
    warn(message, context) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: 'WARN',
            message,
            context
        };
        console.warn(JSON.stringify(logEntry, null, 2));
    }
    info(message, context) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: 'INFO',
            message,
            context
        };
        console.info(JSON.stringify(logEntry, null, 2));
    }
}
exports.ConsoleErrorLogger = ConsoleErrorLogger;
/**
 * Global error logger instance
 */
exports.errorLogger = new ConsoleErrorLogger();
/**
 * Create standardized error response
 */
function createErrorResponse(error, documentId) {
    if (error instanceof DocumentProcessingError) {
        return {
            error: error.message,
            code: error.code,
            documentId: error.documentId || documentId,
            details: process.env.NODE_ENV === 'development' ? error.details : undefined
        };
    }
    // Handle standard errors
    return {
        error: error.message || 'Internal server error',
        code: ErrorCode.INTERNAL_ERROR,
        documentId,
        details: process.env.NODE_ENV === 'development' ? { stack: error.stack } : undefined
    };
}
/**
 * Get appropriate HTTP status code for error
 */
function getHttpStatusCode(error) {
    if (error instanceof DocumentProcessingError) {
        return error.statusCode;
    }
    // Default status codes for common error types
    if (error.message.includes('not found'))
        return 404;
    if (error.message.includes('timeout'))
        return 408;
    if (error.message.includes('invalid'))
        return 400;
    if (error.message.includes('unauthorized'))
        return 401;
    if (error.message.includes('forbidden'))
        return 403;
    return 500; // Internal server error
}
/**
 * Express error handling middleware
 */
function errorHandlingMiddleware(error, req, res, next) {
    // Log the error with context
    exports.errorLogger.error('Request error occurred', error, {
        method: req.method,
        url: req.url,
        params: req.params,
        query: req.query,
        userAgent: req.get('User-Agent'),
        ip: req.ip
    });
    // Handle Multer errors specifically
    if (error.code === 'LIMIT_FILE_SIZE') {
        const multerError = new DocumentProcessingError('File too large', ErrorCode.FILE_SIZE_EXCEEDED, 413, undefined, { maxSize: '10MB' });
        const errorResponse = createErrorResponse(multerError);
        res.status(413).json(errorResponse);
        return;
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
        const multerError = new DocumentProcessingError('Too many files', ErrorCode.FILE_COUNT_EXCEEDED, 400, undefined, { maxFiles: 1 });
        const errorResponse = createErrorResponse(multerError);
        res.status(400).json(errorResponse);
        return;
    }
    // Handle application errors
    const statusCode = getHttpStatusCode(error);
    const errorResponse = createErrorResponse(error);
    res.status(statusCode).json(errorResponse);
}
/**
 * Async error wrapper for route handlers
 */
function asyncErrorHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
/**
 * Create common error instances
 */
exports.ErrorFactory = {
    documentNotFound: (documentId) => new DocumentProcessingError('Document not found', ErrorCode.DOCUMENT_NOT_FOUND, 404, documentId),
    invalidDocumentId: (documentId) => new DocumentProcessingError('Invalid document ID format', ErrorCode.INVALID_DOCUMENT_ID, 400, documentId),
    processingTimeout: (documentId, timeoutMs) => new DocumentProcessingError(`Document processing timed out after ${timeoutMs}ms`, ErrorCode.PROCESSING_TIMEOUT, 408, documentId, { timeoutMs }),
    ocrFailed: (documentId, reason) => new DocumentProcessingError(`OCR processing failed: ${reason}`, ErrorCode.OCR_PROCESSING_FAILED, 500, documentId, { reason }),
    validationFailed: (documentId, errors) => new DocumentProcessingError('Document validation failed', ErrorCode.VALIDATION_FAILED, 422, documentId, { validationErrors: errors }),
    storageError: (operation, documentId, reason) => new DocumentProcessingError(`Storage operation failed: ${operation}`, ErrorCode.STORAGE_OPERATION_FAILED, 500, documentId, { operation, reason }),
    noFileProvided: () => new DocumentProcessingError('No file uploaded', ErrorCode.NO_FILE_PROVIDED, 400),
    unsupportedFileType: (fileType) => new DocumentProcessingError(`Unsupported file type: ${fileType}`, ErrorCode.UNSUPPORTED_FILE_TYPE, 400, undefined, { fileType }),
    processingInProgress: (documentId, currentStatus) => new DocumentProcessingError('Document is still being processed', ErrorCode.PROCESSING_IN_PROGRESS, 202, documentId, { currentStatus })
};
//# sourceMappingURL=errorHandler.js.map