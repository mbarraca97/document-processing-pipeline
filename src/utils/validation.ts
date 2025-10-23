import { ValidationError } from '../types';

export class DocumentValidationUtils {
  private static readonly SUPPORTED_MIME_TYPES = [
    'application/pdf',
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/tiff',
    'image/bmp'
  ];

  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  public static validateFileType(contentType: string): ValidationError | null {
    if (!this.SUPPORTED_MIME_TYPES.includes(contentType.toLowerCase())) {
      return {
        field: 'contentType',
        message: `Unsupported file type: ${contentType}. Supported types: ${this.SUPPORTED_MIME_TYPES.join(', ')}`,
        code: 'INVALID_FILE_TYPE'
      };
    }
    return null;
  }

  public static validateFileSize(buffer: Buffer): ValidationError | null {
    if (buffer.length > this.MAX_FILE_SIZE) {
      return {
        field: 'fileSize',
        message: `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / (1024 * 1024)}MB`,
        code: 'FILE_TOO_LARGE'
      };
    }
    return null;
  }

  public static validateFileName(filename: string): ValidationError | null {
    if (!filename || filename.trim().length === 0) {
      return {
        field: 'filename',
        message: 'Filename cannot be empty',
        code: 'INVALID_FILENAME'
      };
    }

    // Check for potentially dangerous characters
    const dangerousChars = /[<>:"/\\|?*\x00-\x1f]/;
    if (dangerousChars.test(filename)) {
      return {
        field: 'filename',
        message: 'Filename contains invalid characters',
        code: 'INVALID_FILENAME'
      };
    }

    return null;
  }

  public static validateDocument(filename: string, contentType: string, buffer: Buffer): ValidationError[] {
    const errors: ValidationError[] = [];

    const filenameError = this.validateFileName(filename);
    if (filenameError) errors.push(filenameError);

    const fileTypeError = this.validateFileType(contentType);
    if (fileTypeError) errors.push(fileTypeError);

    const fileSizeError = this.validateFileSize(buffer);
    if (fileSizeError) errors.push(fileSizeError);

    return errors;
  }
}