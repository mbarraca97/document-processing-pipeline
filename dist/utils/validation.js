"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentValidationUtils = void 0;
class DocumentValidationUtils {
    static validateFileType(contentType) {
        if (!this.SUPPORTED_MIME_TYPES.includes(contentType.toLowerCase())) {
            return {
                field: 'contentType',
                message: `Unsupported file type: ${contentType}. Supported types: ${this.SUPPORTED_MIME_TYPES.join(', ')}`,
                code: 'INVALID_FILE_TYPE'
            };
        }
        return null;
    }
    static validateFileSize(buffer) {
        if (buffer.length > this.MAX_FILE_SIZE) {
            return {
                field: 'fileSize',
                message: `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / (1024 * 1024)}MB`,
                code: 'FILE_TOO_LARGE'
            };
        }
        return null;
    }
    static validateFileName(filename) {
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
    static validateDocument(filename, contentType, buffer) {
        const errors = [];
        const filenameError = this.validateFileName(filename);
        if (filenameError)
            errors.push(filenameError);
        const fileTypeError = this.validateFileType(contentType);
        if (fileTypeError)
            errors.push(fileTypeError);
        const fileSizeError = this.validateFileSize(buffer);
        if (fileSizeError)
            errors.push(fileSizeError);
        return errors;
    }
}
exports.DocumentValidationUtils = DocumentValidationUtils;
DocumentValidationUtils.SUPPORTED_MIME_TYPES = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/tiff',
    'image/bmp'
];
DocumentValidationUtils.MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
//# sourceMappingURL=validation.js.map