import { DocumentValidationUtils } from '../validation';
import { ValidationError } from '../../types';

describe('DocumentValidationUtils', () => {
  describe('validateFileType', () => {
    it('should return null for supported PDF files', () => {
      const result = DocumentValidationUtils.validateFileType('application/pdf');
      expect(result).toBeNull();
    });

    it('should return null for supported image files', () => {
      const supportedTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/tiff',
        'image/bmp'
      ];

      supportedTypes.forEach(type => {
        const result = DocumentValidationUtils.validateFileType(type);
        expect(result).toBeNull();
      });
    });

    it('should handle case insensitive file types', () => {
      const result = DocumentValidationUtils.validateFileType('APPLICATION/PDF');
      expect(result).toBeNull();
    });

    it('should return validation error for unsupported file types', () => {
      const result = DocumentValidationUtils.validateFileType('text/plain');
      expect(result).toEqual({
        field: 'contentType',
        message: expect.stringContaining('Unsupported file type: text/plain'),
        code: 'INVALID_FILE_TYPE'
      });
    });

    it('should return validation error for empty content type', () => {
      const result = DocumentValidationUtils.validateFileType('');
      expect(result).toEqual({
        field: 'contentType',
        message: expect.stringContaining('Unsupported file type'),
        code: 'INVALID_FILE_TYPE'
      });
    });
  });

  describe('validateFileSize', () => {
    it('should return null for files within size limit', () => {
      const smallBuffer = Buffer.alloc(1024); // 1KB
      const result = DocumentValidationUtils.validateFileSize(smallBuffer);
      expect(result).toBeNull();
    });

    it('should return null for files at the size limit', () => {
      const maxSizeBuffer = Buffer.alloc(10 * 1024 * 1024); // 10MB
      const result = DocumentValidationUtils.validateFileSize(maxSizeBuffer);
      expect(result).toBeNull();
    });

    it('should return validation error for files exceeding size limit', () => {
      const oversizedBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
      const result = DocumentValidationUtils.validateFileSize(oversizedBuffer);
      expect(result).toEqual({
        field: 'fileSize',
        message: 'File size exceeds maximum limit of 10MB',
        code: 'FILE_TOO_LARGE'
      });
    });

    it('should handle empty buffers', () => {
      const emptyBuffer = Buffer.alloc(0);
      const result = DocumentValidationUtils.validateFileSize(emptyBuffer);
      expect(result).toBeNull();
    });
  });

  describe('validateFileName', () => {
    it('should return null for valid filenames', () => {
      const validNames = [
        'document.pdf',
        'invoice_123.jpg',
        'receipt-2024.png',
        'contract (final).pdf',
        'file with spaces.tiff'
      ];

      validNames.forEach(filename => {
        const result = DocumentValidationUtils.validateFileName(filename);
        expect(result).toBeNull();
      });
    });

    it('should return validation error for empty filename', () => {
      const result = DocumentValidationUtils.validateFileName('');
      expect(result).toEqual({
        field: 'filename',
        message: 'Filename cannot be empty',
        code: 'INVALID_FILENAME'
      });
    });

    it('should return validation error for whitespace-only filename', () => {
      const result = DocumentValidationUtils.validateFileName('   ');
      expect(result).toEqual({
        field: 'filename',
        message: 'Filename cannot be empty',
        code: 'INVALID_FILENAME'
      });
    });

    it('should return validation error for filenames with dangerous characters', () => {
      const dangerousNames = [
        'file<script>.pdf',
        'document>test.jpg',
        'file:name.png',
        'path/to/file.pdf',
        'file\\name.jpg',
        'file|name.pdf',
        'file?name.jpg',
        'file*name.png'
      ];

      dangerousNames.forEach(filename => {
        const result = DocumentValidationUtils.validateFileName(filename);
        expect(result).toEqual({
          field: 'filename',
          message: 'Filename contains invalid characters',
          code: 'INVALID_FILENAME'
        });
      });
    });

    it('should return validation error for null filename', () => {
      const result = DocumentValidationUtils.validateFileName(null as any);
      expect(result).toEqual({
        field: 'filename',
        message: 'Filename cannot be empty',
        code: 'INVALID_FILENAME'
      });
    });
  });

  describe('validateDocument', () => {
    it('should return empty array for valid document', () => {
      const buffer = Buffer.alloc(1024);
      const errors = DocumentValidationUtils.validateDocument(
        'valid-document.pdf',
        'application/pdf',
        buffer
      );
      expect(errors).toEqual([]);
    });

    it('should return multiple errors for invalid document', () => {
      const oversizedBuffer = Buffer.alloc(11 * 1024 * 1024);
      const errors = DocumentValidationUtils.validateDocument(
        'invalid<file>.txt',
        'text/plain',
        oversizedBuffer
      );

      expect(errors).toHaveLength(3);
      expect(errors[0].code).toBe('INVALID_FILENAME');
      expect(errors[1].code).toBe('INVALID_FILE_TYPE');
      expect(errors[2].code).toBe('FILE_TOO_LARGE');
    });

    it('should return single error when only one validation fails', () => {
      const buffer = Buffer.alloc(1024);
      const errors = DocumentValidationUtils.validateDocument(
        'document.pdf',
        'text/plain',
        buffer
      );

      expect(errors).toHaveLength(1);
      expect(errors[0].code).toBe('INVALID_FILE_TYPE');
    });
  });
});