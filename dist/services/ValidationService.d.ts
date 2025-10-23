import { DocumentMetadata, ValidationResult, IValidationService } from '../types';
/**
 * Validation Service that validates extracted document metadata
 * Ensures required fields are present and data formats are correct
 */
export declare class ValidationService implements IValidationService {
    /**
     * Validate document metadata based on document type
     */
    validate(metadata: DocumentMetadata): ValidationResult;
    /**
     * Validate invoice-specific required fields and formats
     */
    private validateInvoice;
    /**
     * Validate receipt-specific required fields and formats
     */
    private validateReceipt;
    /**
     * Validate contract-specific required fields and formats
     */
    private validateContract;
    /**
     * Validate amount is a positive number
     */
    private isValidAmount;
    /**
     * Validate date format (MM/DD/YYYY or MM-DD-YYYY)
     */
    private isValidDate;
    /**
     * Validate invoice number format (alphanumeric with optional hyphens)
     */
    private isValidInvoiceNumber;
}
//# sourceMappingURL=ValidationService.d.ts.map