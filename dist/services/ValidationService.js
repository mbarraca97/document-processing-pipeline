"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationService = void 0;
/**
 * Validation Service that validates extracted document metadata
 * Ensures required fields are present and data formats are correct
 */
class ValidationService {
    /**
     * Validate document metadata based on document type
     */
    validate(metadata) {
        const errors = [];
        try {
            // Validate based on document type
            switch (metadata.documentType) {
                case 'invoice':
                    this.validateInvoice(metadata.extractedFields, errors);
                    break;
                case 'receipt':
                    this.validateReceipt(metadata.extractedFields, errors);
                    break;
                case 'contract':
                    this.validateContract(metadata.extractedFields, errors);
                    break;
                default:
                    errors.push({
                        field: 'documentType',
                        message: `Unsupported document type: ${metadata.documentType}`,
                        code: 'INVALID_DOCUMENT_TYPE'
                    });
            }
            // Validate confidence level
            if (metadata.confidence < 0.5) {
                errors.push({
                    field: 'confidence',
                    message: `Low confidence score (${metadata.confidence}). Document may not be processed accurately.`,
                    code: 'LOW_CONFIDENCE'
                });
            }
            return {
                isValid: errors.length === 0,
                errors
            };
        }
        catch (error) {
            // Handle unexpected validation errors
            errors.push({
                field: 'validation',
                message: `Validation process failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                code: 'VALIDATION_ERROR'
            });
            return {
                isValid: false,
                errors
            };
        }
    }
    /**
     * Validate invoice-specific required fields and formats
     */
    validateInvoice(fields, errors) {
        // Required fields for invoices
        const requiredFields = ['customer', 'amount', 'date', 'invoiceNumber'];
        // Check required fields
        for (const field of requiredFields) {
            if (!fields[field] || fields[field] === '') {
                errors.push({
                    field,
                    message: `Required field '${field}' is missing or empty`,
                    code: 'REQUIRED_FIELD_MISSING'
                });
            }
        }
        // Validate amount format
        if (fields.amount !== undefined) {
            if (!this.isValidAmount(fields.amount)) {
                errors.push({
                    field: 'amount',
                    message: 'Amount must be a positive number',
                    code: 'INVALID_AMOUNT_FORMAT'
                });
            }
        }
        // Validate date format
        if (fields.date !== undefined) {
            if (!this.isValidDate(fields.date)) {
                errors.push({
                    field: 'date',
                    message: 'Date must be in valid format (MM/DD/YYYY or MM-DD-YYYY)',
                    code: 'INVALID_DATE_FORMAT'
                });
            }
        }
        // Validate due date format if present
        if (fields.dueDate !== undefined) {
            if (!this.isValidDate(fields.dueDate)) {
                errors.push({
                    field: 'dueDate',
                    message: 'Due date must be in valid format (MM/DD/YYYY or MM-DD-YYYY)',
                    code: 'INVALID_DATE_FORMAT'
                });
            }
        }
        // Validate invoice number format
        if (fields.invoiceNumber !== undefined) {
            if (!this.isValidInvoiceNumber(fields.invoiceNumber)) {
                errors.push({
                    field: 'invoiceNumber',
                    message: 'Invoice number must contain alphanumeric characters',
                    code: 'INVALID_INVOICE_NUMBER_FORMAT'
                });
            }
        }
    }
    /**
     * Validate receipt-specific required fields and formats
     */
    validateReceipt(fields, errors) {
        // Required fields for receipts
        const requiredFields = ['vendor', 'amount', 'date'];
        // Check required fields
        for (const field of requiredFields) {
            if (!fields[field] || fields[field] === '') {
                errors.push({
                    field,
                    message: `Required field '${field}' is missing or empty`,
                    code: 'REQUIRED_FIELD_MISSING'
                });
            }
        }
        // Validate amount format
        if (fields.amount !== undefined) {
            if (!this.isValidAmount(fields.amount)) {
                errors.push({
                    field: 'amount',
                    message: 'Amount must be a positive number',
                    code: 'INVALID_AMOUNT_FORMAT'
                });
            }
        }
        // Validate date format
        if (fields.date !== undefined) {
            if (!this.isValidDate(fields.date)) {
                errors.push({
                    field: 'date',
                    message: 'Date must be in valid format (MM/DD/YYYY or MM-DD-YYYY)',
                    code: 'INVALID_DATE_FORMAT'
                });
            }
        }
        // Validate items format if present
        if (fields.items !== undefined) {
            if (!Array.isArray(fields.items)) {
                errors.push({
                    field: 'items',
                    message: 'Items must be an array',
                    code: 'INVALID_ITEMS_FORMAT'
                });
            }
            else {
                // Validate each item structure
                fields.items.forEach((item, index) => {
                    if (typeof item === 'object' && item !== null) {
                        if (!item.description || typeof item.description !== 'string') {
                            errors.push({
                                field: `items[${index}].description`,
                                message: 'Item description is required and must be a string',
                                code: 'INVALID_ITEM_DESCRIPTION'
                            });
                        }
                        if (item.price !== undefined && !this.isValidAmount(item.price)) {
                            errors.push({
                                field: `items[${index}].price`,
                                message: 'Item price must be a positive number',
                                code: 'INVALID_ITEM_PRICE'
                            });
                        }
                    }
                });
            }
        }
    }
    /**
     * Validate contract-specific required fields and formats
     */
    validateContract(fields, errors) {
        // Required fields for contracts
        const requiredFields = ['parties', 'date', 'contractType'];
        // Check required fields
        for (const field of requiredFields) {
            if (!fields[field] || fields[field] === '') {
                errors.push({
                    field,
                    message: `Required field '${field}' is missing or empty`,
                    code: 'REQUIRED_FIELD_MISSING'
                });
            }
        }
        // Validate parties format
        if (fields.parties !== undefined) {
            if (!Array.isArray(fields.parties) || fields.parties.length < 2) {
                errors.push({
                    field: 'parties',
                    message: 'Parties must be an array with at least 2 parties',
                    code: 'INVALID_PARTIES_FORMAT'
                });
            }
            else {
                // Check each party is a non-empty string
                fields.parties.forEach((party, index) => {
                    if (!party || typeof party !== 'string' || party.trim() === '') {
                        errors.push({
                            field: `parties[${index}]`,
                            message: 'Each party must be a non-empty string',
                            code: 'INVALID_PARTY_NAME'
                        });
                    }
                });
            }
        }
        // Validate date format
        if (fields.date !== undefined) {
            if (!this.isValidDate(fields.date)) {
                errors.push({
                    field: 'date',
                    message: 'Date must be in valid format (MM/DD/YYYY or MM-DD-YYYY)',
                    code: 'INVALID_DATE_FORMAT'
                });
            }
        }
        // Validate compensation format if present
        if (fields.compensation !== undefined) {
            if (!this.isValidAmount(fields.compensation)) {
                errors.push({
                    field: 'compensation',
                    message: 'Compensation must be a positive number',
                    code: 'INVALID_COMPENSATION_FORMAT'
                });
            }
        }
    }
    /**
     * Validate amount is a positive number
     */
    isValidAmount(amount) {
        if (typeof amount === 'string') {
            const parsed = parseFloat(amount);
            return !isNaN(parsed) && parsed > 0;
        }
        return typeof amount === 'number' && amount > 0 && !isNaN(amount);
    }
    /**
     * Validate date format (MM/DD/YYYY or MM-DD-YYYY)
     */
    isValidDate(date) {
        if (typeof date !== 'string') {
            return false;
        }
        // Check format with regex
        const dateRegex = /^(0?[1-9]|1[0-2])[\/\-](0?[1-9]|[12][0-9]|3[01])[\/\-](\d{4}|\d{2})$/;
        if (!dateRegex.test(date)) {
            return false;
        }
        // Try to parse the date to ensure it's valid
        try {
            const parts = date.split(/[\/\-]/);
            const month = parseInt(parts[0], 10);
            const day = parseInt(parts[1], 10);
            let year = parseInt(parts[2], 10);
            // Handle 2-digit years
            if (year < 100) {
                year += year < 50 ? 2000 : 1900;
            }
            const parsedDate = new Date(year, month - 1, day);
            // Check if the date is valid (handles invalid dates like Feb 30)
            return parsedDate.getFullYear() === year &&
                parsedDate.getMonth() === month - 1 &&
                parsedDate.getDate() === day;
        }
        catch {
            return false;
        }
    }
    /**
     * Validate invoice number format (alphanumeric with optional hyphens)
     */
    isValidInvoiceNumber(invoiceNumber) {
        if (typeof invoiceNumber !== 'string') {
            return false;
        }
        // Allow alphanumeric characters and hyphens, must not be empty
        const invoiceRegex = /^[A-Za-z0-9\-]+$/;
        return invoiceRegex.test(invoiceNumber) && invoiceNumber.trim().length > 0;
    }
}
exports.ValidationService = ValidationService;
//# sourceMappingURL=ValidationService.js.map