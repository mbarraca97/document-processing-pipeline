import { Request, Response, NextFunction } from 'express';
import { ErrorResponse, ValidationError } from '../types';
/**
 * Centralized error handling utilities for the document processing pipeline
 * Provides structured error logging, consistent error responses, and proper HTTP status codes
 */
export declare enum ErrorCode {
    NO_FILE_PROVIDED = "NO_FILE_PROVIDED",
    UNSUPPORTED_FILE_TYPE = "UNSUPPORTED_FILE_TYPE",
    FILE_SIZE_EXCEEDED = "FILE_SIZE_EXCEEDED",
    FILE_COUNT_EXCEEDED = "FILE_COUNT_EXCEEDED",
    UPLOAD_ERROR = "UPLOAD_ERROR",
    UPLOAD_PROCESSING_ERROR = "UPLOAD_PROCESSING_ERROR",
    INVALID_DOCUMENT_ID = "INVALID_DOCUMENT_ID",
    DOCUMENT_NOT_FOUND = "DOCUMENT_NOT_FOUND",
    DOCUMENT_ALREADY_EXISTS = "DOCUMENT_ALREADY_EXISTS",
    OCR_PROCESSING_FAILED = "OCR_PROCESSING_FAILED",
    OCR_TIMEOUT = "OCR_TIMEOUT",
    METADATA_EXTRACTION_FAILED = "METADATA_EXTRACTION_FAILED",
    VALIDATION_FAILED = "VALIDATION_FAILED",
    PROCESSING_TIMEOUT = "PROCESSING_TIMEOUT",
    PROCESSING_PIPELINE_FAILED = "PROCESSING_PIPELINE_FAILED",
    PROCESSING_IN_PROGRESS = "PROCESSING_IN_PROGRESS",
    STORAGE_CONNECTION_FAILED = "STORAGE_CONNECTION_FAILED",
    STORAGE_OPERATION_FAILED = "STORAGE_OPERATION_FAILED",
    STORAGE_TIMEOUT = "STORAGE_TIMEOUT",
    STATUS_RETRIEVAL_ERROR = "STATUS_RETRIEVAL_ERROR",
    DATA_RETRIEVAL_ERROR = "DATA_RETRIEVAL_ERROR",
    INVALID_REQUEST = "INVALID_REQUEST",
    NOT_FOUND = "NOT_FOUND",
    INTERNAL_ERROR = "INTERNAL_ERROR"
}
export interface AppError extends Error {
    code: ErrorCode;
    statusCode: number;
    documentId?: string;
    details?: Record<string, any>;
    isOperational: boolean;
}
/**
 * Custom error class for application-specific errors
 */
export declare class DocumentProcessingError extends Error implements AppError {
    readonly code: ErrorCode;
    readonly statusCode: number;
    readonly documentId?: string;
    readonly details?: Record<string, any>;
    readonly isOperational: boolean;
    constructor(message: string, code: ErrorCode, statusCode?: number, documentId?: string, details?: Record<string, any>);
}
/**
 * Logger interface for structured error logging
 */
export interface ErrorLogger {
    error(message: string, error: Error, context?: Record<string, any>): void;
    warn(message: string, context?: Record<string, any>): void;
    info(message: string, context?: Record<string, any>): void;
}
/**
 * Simple console-based logger implementation
 */
export declare class ConsoleErrorLogger implements ErrorLogger {
    error(message: string, error: Error, context?: Record<string, any>): void;
    warn(message: string, context?: Record<string, any>): void;
    info(message: string, context?: Record<string, any>): void;
}
/**
 * Global error logger instance
 */
export declare const errorLogger: ConsoleErrorLogger;
/**
 * Create standardized error response
 */
export declare function createErrorResponse(error: AppError | Error, documentId?: string): ErrorResponse;
/**
 * Get appropriate HTTP status code for error
 */
export declare function getHttpStatusCode(error: AppError | Error): number;
/**
 * Express error handling middleware
 */
export declare function errorHandlingMiddleware(error: any, req: Request, res: Response, next: NextFunction): void;
/**
 * Async error wrapper for route handlers
 */
export declare function asyncErrorHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): (req: Request, res: Response, next: NextFunction) => void;
/**
 * Create common error instances
 */
export declare const ErrorFactory: {
    documentNotFound: (documentId: string) => DocumentProcessingError;
    invalidDocumentId: (documentId: string) => DocumentProcessingError;
    processingTimeout: (documentId: string, timeoutMs: number) => DocumentProcessingError;
    ocrFailed: (documentId: string, reason: string) => DocumentProcessingError;
    validationFailed: (documentId: string, errors: ValidationError[]) => DocumentProcessingError;
    storageError: (operation: string, documentId?: string, reason?: string) => DocumentProcessingError;
    noFileProvided: () => DocumentProcessingError;
    unsupportedFileType: (fileType: string) => DocumentProcessingError;
    processingInProgress: (documentId: string, currentStatus: string) => DocumentProcessingError;
};
//# sourceMappingURL=errorHandler.d.ts.map