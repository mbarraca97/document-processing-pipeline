import { Request, Response, NextFunction } from 'express';
import { ErrorResponse, ValidationError } from '../types';

/**
 * Centralized error handling utilities for the document processing pipeline
 * Provides structured error logging, consistent error responses, and proper HTTP status codes
 */

export enum ErrorCode {
  // Upload errors
  NO_FILE_PROVIDED = 'NO_FILE_PROVIDED',
  UNSUPPORTED_FILE_TYPE = 'UNSUPPORTED_FILE_TYPE',
  FILE_SIZE_EXCEEDED = 'FILE_SIZE_EXCEEDED',
  FILE_COUNT_EXCEEDED = 'FILE_COUNT_EXCEEDED',
  UPLOAD_ERROR = 'UPLOAD_ERROR',
  UPLOAD_PROCESSING_ERROR = 'UPLOAD_PROCESSING_ERROR',

  // Document errors
  INVALID_DOCUMENT_ID = 'INVALID_DOCUMENT_ID',
  DOCUMENT_NOT_FOUND = 'DOCUMENT_NOT_FOUND',
  DOCUMENT_ALREADY_EXISTS = 'DOCUMENT_ALREADY_EXISTS',

  // Processing errors
  OCR_PROCESSING_FAILED = 'OCR_PROCESSING_FAILED',
  OCR_TIMEOUT = 'OCR_TIMEOUT',
  METADATA_EXTRACTION_FAILED = 'METADATA_EXTRACTION_FAILED',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  PROCESSING_TIMEOUT = 'PROCESSING_TIMEOUT',
  PROCESSING_PIPELINE_FAILED = 'PROCESSING_PIPELINE_FAILED',
  PROCESSING_IN_PROGRESS = 'PROCESSING_IN_PROGRESS',

  // Storage errors
  STORAGE_CONNECTION_FAILED = 'STORAGE_CONNECTION_FAILED',
  STORAGE_OPERATION_FAILED = 'STORAGE_OPERATION_FAILED',
  STORAGE_TIMEOUT = 'STORAGE_TIMEOUT',

  // API errors
  STATUS_RETRIEVAL_ERROR = 'STATUS_RETRIEVAL_ERROR',
  DATA_RETRIEVAL_ERROR = 'DATA_RETRIEVAL_ERROR',
  INVALID_REQUEST = 'INVALID_REQUEST',
  NOT_FOUND = 'NOT_FOUND',
  INTERNAL_ERROR = 'INTERNAL_ERROR'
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
export class DocumentProcessingError extends Error implements AppError {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly documentId?: string;
  public readonly details?: Record<string, any>;
  public readonly isOperational: boolean = true;

  constructor(
    message: string,
    code: ErrorCode,
    statusCode: number = 500,
    documentId?: string,
    details?: Record<string, any>
  ) {
    super(message);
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
export class ConsoleErrorLogger implements ErrorLogger {
  error(message: string, error: Error, context?: Record<string, any>): void {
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

  warn(message: string, context?: Record<string, any>): void {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level: 'WARN',
      message,
      context
    };
    console.warn(JSON.stringify(logEntry, null, 2));
  }

  info(message: string, context?: Record<string, any>): void {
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

/**
 * Global error logger instance
 */
export const errorLogger = new ConsoleErrorLogger();

/**
 * Create standardized error response
 */
export function createErrorResponse(
  error: AppError | Error,
  documentId?: string
): ErrorResponse {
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
export function getHttpStatusCode(error: AppError | Error): number {
  if (error instanceof DocumentProcessingError) {
    return error.statusCode;
  }

  // Default status codes for common error types
  if (error.message.includes('not found')) return 404;
  if (error.message.includes('timeout')) return 408;
  if (error.message.includes('invalid')) return 400;
  if (error.message.includes('unauthorized')) return 401;
  if (error.message.includes('forbidden')) return 403;

  return 500; // Internal server error
}

/**
 * Express error handling middleware
 */
export function errorHandlingMiddleware(
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Log the error with context
  errorLogger.error('Request error occurred', error, {
    method: req.method,
    url: req.url,
    params: req.params,
    query: req.query,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  // Handle Multer errors specifically
  if (error.code === 'LIMIT_FILE_SIZE') {
    const multerError = new DocumentProcessingError(
      'File too large',
      ErrorCode.FILE_SIZE_EXCEEDED,
      413,
      undefined,
      { maxSize: '10MB' }
    );
    const errorResponse = createErrorResponse(multerError);
    res.status(413).json(errorResponse);
    return;
  }

  if (error.code === 'LIMIT_FILE_COUNT') {
    const multerError = new DocumentProcessingError(
      'Too many files',
      ErrorCode.FILE_COUNT_EXCEEDED,
      400,
      undefined,
      { maxFiles: 1 }
    );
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
export function asyncErrorHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Create common error instances
 */
export const ErrorFactory = {
  documentNotFound: (documentId: string) => 
    new DocumentProcessingError(
      'Document not found',
      ErrorCode.DOCUMENT_NOT_FOUND,
      404,
      documentId
    ),

  invalidDocumentId: (documentId: string) =>
    new DocumentProcessingError(
      'Invalid document ID format',
      ErrorCode.INVALID_DOCUMENT_ID,
      400,
      documentId
    ),

  processingTimeout: (documentId: string, timeoutMs: number) =>
    new DocumentProcessingError(
      `Document processing timed out after ${timeoutMs}ms`,
      ErrorCode.PROCESSING_TIMEOUT,
      408,
      documentId,
      { timeoutMs }
    ),

  ocrFailed: (documentId: string, reason: string) =>
    new DocumentProcessingError(
      `OCR processing failed: ${reason}`,
      ErrorCode.OCR_PROCESSING_FAILED,
      500,
      documentId,
      { reason }
    ),

  validationFailed: (documentId: string, errors: ValidationError[]) =>
    new DocumentProcessingError(
      'Document validation failed',
      ErrorCode.VALIDATION_FAILED,
      422,
      documentId,
      { validationErrors: errors }
    ),

  storageError: (operation: string, documentId?: string, reason?: string) =>
    new DocumentProcessingError(
      `Storage operation failed: ${operation}`,
      ErrorCode.STORAGE_OPERATION_FAILED,
      500,
      documentId,
      { operation, reason }
    ),

  noFileProvided: () =>
    new DocumentProcessingError(
      'No file uploaded',
      ErrorCode.NO_FILE_PROVIDED,
      400
    ),

  unsupportedFileType: (fileType: string) =>
    new DocumentProcessingError(
      `Unsupported file type: ${fileType}`,
      ErrorCode.UNSUPPORTED_FILE_TYPE,
      400,
      undefined,
      { fileType }
    ),

  processingInProgress: (documentId: string, currentStatus: string) =>
    new DocumentProcessingError(
      'Document is still being processed',
      ErrorCode.PROCESSING_IN_PROGRESS,
      202,
      documentId,
      { currentStatus }
    )
};