import { ValidationError } from '../types';
export declare class DocumentValidationUtils {
    private static readonly SUPPORTED_MIME_TYPES;
    private static readonly MAX_FILE_SIZE;
    static validateFileType(contentType: string): ValidationError | null;
    static validateFileSize(buffer: Buffer): ValidationError | null;
    static validateFileName(filename: string): ValidationError | null;
    static validateDocument(filename: string, contentType: string, buffer: Buffer): ValidationError[];
}
//# sourceMappingURL=validation.d.ts.map