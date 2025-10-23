export declare enum DocumentStatus {
    UPLOADED = "uploaded",
    PROCESSING = "processing",
    PROCESSED = "processed",
    VALIDATED = "validated",
    FAILED = "failed"
}
export interface Document {
    id: string;
    filename: string;
    contentType: string;
    buffer: Buffer;
    uploadedAt: Date;
    status: DocumentStatus;
}
export interface OCRResult {
    text: string;
    confidence: number;
    processingTime: number;
}
export interface DocumentMetadata {
    documentType: 'invoice' | 'receipt' | 'contract';
    extractedFields: Record<string, any>;
    confidence: number;
}
export interface ValidationError {
    field: string;
    message: string;
    code: string;
}
export interface ProcessedDocument extends Document {
    ocrResult?: OCRResult;
    extractedMetadata?: DocumentMetadata;
    validationErrors?: ValidationError[];
    processedAt?: Date;
}
export interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
}
export interface IDocumentService {
    processDocument(document: Document): Promise<ProcessedDocument>;
}
export interface IOCRService {
    extractText(buffer: Buffer): Promise<OCRResult>;
    parseMetadata(ocrResult: OCRResult, documentType: string): DocumentMetadata;
}
export interface IValidationService {
    validate(metadata: DocumentMetadata): ValidationResult;
}
export interface IStorageService {
    store(document: ProcessedDocument): Promise<string>;
    retrieve(id: string): Promise<ProcessedDocument | null>;
    updateStatus(id: string, status: DocumentStatus): Promise<void>;
}
export interface UploadResponse {
    documentId: string;
    status: DocumentStatus;
    message: string;
}
export interface StatusResponse {
    documentId: string;
    status: DocumentStatus;
    processedAt?: Date;
    errors?: ValidationError[];
}
export interface DocumentDataResponse {
    documentId: string;
    filename: string;
    status: DocumentStatus;
    extractedMetadata?: DocumentMetadata;
    validationErrors?: ValidationError[];
    processedAt?: Date;
}
export interface ErrorResponse {
    error: string;
    code: string;
    documentId?: string;
    details?: Record<string, any>;
}
//# sourceMappingURL=index.d.ts.map