import { Document, DocumentStatus, ProcessedDocument, OCRResult, DocumentMetadata, ValidationError } from '../types';
export declare class DocumentModel implements Document {
    id: string;
    filename: string;
    contentType: string;
    buffer: Buffer;
    uploadedAt: Date;
    status: DocumentStatus;
    constructor(filename: string, contentType: string, buffer: Buffer);
    updateStatus(status: DocumentStatus): void;
    toProcessedDocument(): ProcessedDocument;
}
export declare class ProcessedDocumentModel extends DocumentModel implements ProcessedDocument {
    ocrResult?: OCRResult;
    extractedMetadata?: DocumentMetadata;
    validationErrors?: ValidationError[];
    processedAt?: Date;
    constructor(document: Document);
    setOCRResult(ocrResult: OCRResult): void;
    setExtractedMetadata(metadata: DocumentMetadata): void;
    setValidationErrors(errors: ValidationError[]): void;
    markAsFailed(errors?: ValidationError[]): void;
}
//# sourceMappingURL=Document.d.ts.map