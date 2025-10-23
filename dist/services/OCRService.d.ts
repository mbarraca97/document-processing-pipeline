import { OCRResult, IOCRService, DocumentMetadata } from '../types';
/**
 * OCR Service that wraps the OCR simulation function with timeout handling and error management
 */
export declare class OCRService implements IOCRService {
    private readonly timeoutMs;
    constructor(timeoutMs?: number);
    /**
     * Extract text from document buffer with timeout handling
     */
    extractText(buffer: Buffer): Promise<OCRResult>;
    /**
     * Parse metadata from OCR result based on document type detection
     */
    parseMetadata(ocrResult: OCRResult, documentType?: string): DocumentMetadata;
    /**
     * Detect document type from OCR text using keyword analysis
     */
    private detectDocumentType;
    /**
     * Extract fields based on document type using regex patterns
     */
    private extractFieldsByType;
    /**
       * Extract invoice-specific fields (customer, amount, date, invoice number)
       */
    private extractInvoiceFields;
    /**
     * Extract receipt-specific fields (vendor, amount, date, items)
     */
    private extractReceiptFields;
    /**
     * Extract contract-specific fields (parties, date, contract type)
     */
    private extractContractFields;
    /**
     * Calculate extraction confidence based on how many fields were successfully extracted
     */
    private calculateExtractionConfidence;
}
//# sourceMappingURL=OCRService.d.ts.map