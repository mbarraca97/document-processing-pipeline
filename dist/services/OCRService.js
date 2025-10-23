"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OCRService = void 0;
const ocrSimulation_1 = require("../utils/ocrSimulation");
const errorHandler_1 = require("../utils/errorHandler");
/**
 * OCR Service that wraps the OCR simulation function with timeout handling and error management
 */
class OCRService {
    constructor(timeoutMs = 30000) {
        this.timeoutMs = timeoutMs;
    }
    /**
     * Extract text from document buffer with timeout handling
     */
    async extractText(buffer) {
        const startTime = Date.now();
        try {
            // Create a timeout promise that rejects after the specified time
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => {
                    const timeoutError = new Error(`OCR processing timed out after ${this.timeoutMs}ms`);
                    timeoutError.name = 'OCR_TIMEOUT';
                    reject(timeoutError);
                }, this.timeoutMs);
            });
            // Race between OCR processing and timeout
            const result = await Promise.race([
                (0, ocrSimulation_1.simulateOCR)(buffer),
                timeoutPromise
            ]);
            const processingTime = Date.now() - startTime;
            errorHandler_1.errorLogger.info('OCR processing completed successfully', {
                processingTime,
                confidence: result.confidence,
                textLength: result.text.length
            });
            return result;
        }
        catch (error) {
            const processingTime = Date.now() - startTime;
            // Handle timeout errors specifically
            if (error instanceof Error && error.name === 'OCR_TIMEOUT') {
                errorHandler_1.errorLogger.error('OCR processing timed out', error, {
                    timeoutMs: this.timeoutMs,
                    processingTime
                });
                throw errorHandler_1.ErrorFactory.ocrFailed('', `Processing timed out after ${this.timeoutMs}ms`);
            }
            // Handle other OCR errors
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            errorHandler_1.errorLogger.error('OCR processing failed', error, {
                processingTime,
                bufferSize: buffer.length
            });
            throw errorHandler_1.ErrorFactory.ocrFailed('', errorMessage);
        }
    }
    /**
     * Parse metadata from OCR result based on document type detection
     */
    parseMetadata(ocrResult, documentType) {
        try {
            // Detect document type if not provided
            const detectedType = documentType || this.detectDocumentType(ocrResult.text);
            // Extract fields based on document type
            const extractedFields = this.extractFieldsByType(ocrResult.text, detectedType);
            // Calculate confidence based on OCR confidence and extraction success
            const extractionConfidence = this.calculateExtractionConfidence(extractedFields);
            const overallConfidence = (ocrResult.confidence + extractionConfidence) / 2;
            const metadata = {
                documentType: detectedType,
                extractedFields,
                confidence: Math.round(overallConfidence * 100) / 100
            };
            errorHandler_1.errorLogger.info('Metadata extraction completed', {
                documentType: metadata.documentType,
                fieldsExtracted: Object.keys(extractedFields).length,
                confidence: metadata.confidence
            });
            return metadata;
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            errorHandler_1.errorLogger.error('Metadata parsing failed', error, {
                ocrTextLength: ocrResult.text.length,
                ocrConfidence: ocrResult.confidence
            });
            throw errorHandler_1.ErrorFactory.ocrFailed('', `Metadata parsing failed: ${errorMessage}`);
        }
    }
    /**
     * Detect document type from OCR text using keyword analysis
     */
    detectDocumentType(text) {
        const lowerText = text.toLowerCase();
        // Invoice indicators
        const invoiceKeywords = ['invoice', 'bill to', 'due date', 'invoice number', 'payment terms', 'subtotal'];
        const invoiceScore = invoiceKeywords.reduce((score, keyword) => score + (lowerText.includes(keyword) ? 1 : 0), 0);
        // Receipt indicators  
        const receiptKeywords = ['receipt', 'transaction', 'items:', 'total:', 'payment method', 'thank you'];
        const receiptScore = receiptKeywords.reduce((score, keyword) => score + (lowerText.includes(keyword) ? 1 : 0), 0);
        // Contract indicators
        const contractKeywords = ['agreement', 'contract', 'terms and conditions', 'parties', 'witness', 'signature'];
        const contractScore = contractKeywords.reduce((score, keyword) => score + (lowerText.includes(keyword) ? 1 : 0), 0);
        // Return type with highest score
        if (invoiceScore >= receiptScore && invoiceScore >= contractScore) {
            return 'invoice';
        }
        else if (receiptScore >= contractScore) {
            return 'receipt';
        }
        else {
            return 'contract';
        }
    }
    /**
     * Extract fields based on document type using regex patterns
     */
    extractFieldsByType(text, documentType) {
        switch (documentType) {
            case 'invoice':
                return this.extractInvoiceFields(text);
            case 'receipt':
                return this.extractReceiptFields(text);
            case 'contract':
                return this.extractContractFields(text);
            default:
                return {};
        }
    }
    /**
       * Extract invoice-specific fields (customer, amount, date, invoice number)
       */
    extractInvoiceFields(text) {
        const fields = {};
        // Extract invoice number - improved with more patterns
        const invoiceNumberPatterns = [
            /invoice\s*#\s*([A-Z0-9-]+)/i,
            /invoice\s+number:?\s*([A-Z0-9-]+)/i,
            /invoice\s+no\.?:?\s*([A-Z0-9-]+)/i,
            /inv\.?\s*#?\s*([A-Z0-9-]+)/i,
            /#\s*([A-Z0-9]{3,})/i // Fallback: any # followed by alphanumeric
        ];
        for (const pattern of invoiceNumberPatterns) {
            const match = text.match(pattern);
            if (match && match[1].length >= 2) { // Ensure it's at least 2 characters
                fields.invoiceNumber = match[1].trim();
                break;
            }
        }
        // Extract customer name - improved with more patterns
        const customerPatterns = [
            /bill\s+to:?\s*\n?\s*([^\n:]+)/i,
            /customer:?\s*\n?\s*([^\n:]+)/i,
            /client:?\s*\n?\s*([^\n:]+)/i,
            /to:?\s*\n?\s*([A-Z][^\n:]+(?:Inc|LLC|Ltd|Corp|Company))/i // Company names
        ];
        for (const pattern of customerPatterns) {
            const match = text.match(pattern);
            if (match && match[1].trim().length > 2) {
                fields.customer = match[1].trim();
                break;
            }
        }
        // Extract total amount - MUCH improved with many more patterns
        const amountPatterns = [
            /total\s+(?:amount|due)?:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /(?:grand\s+)?total:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /amount\s+due:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /balance\s+due:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /amount:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /payment\s+amount:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /invoice\s+total:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i,
            /subtotal:?\s*\$?\s*([0-9,]+\.?[0-9]*)/i, // Fallback to subtotal
            /\$\s*([0-9,]+\.[0-9]{2})/ // Any dollar amount with cents (last resort)
        ];
        for (const pattern of amountPatterns) {
            const match = text.match(pattern);
            if (match) {
                const amount = parseFloat(match[1].replace(/,/g, ''));
                if (amount > 0) { // Ensure it's a positive number
                    fields.amount = amount;
                    break;
                }
            }
        }
        // Extract date - improved with more patterns and formats
        const datePatterns = [
            /invoice\s+date:?\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i,
            /date:?\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i,
            /issued:?\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i,
            /([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{4})/ // Any date format MM/DD/YYYY
        ];
        for (const pattern of datePatterns) {
            const match = text.match(pattern);
            if (match) {
                fields.date = match[1];
                break;
            }
        }
        // Extract due date
        const dueDateMatch = text.match(/due\s+date:?\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);
        if (dueDateMatch) {
            fields.dueDate = dueDateMatch[1];
        }
        return fields;
    }
    /**
     * Extract receipt-specific fields (vendor, amount, date, items)
     */
    extractReceiptFields(text) {
        const fields = {};
        // Extract vendor/store name - look for lines containing store keywords
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        for (const line of lines) {
            if (line.toLowerCase().includes('store') ||
                line.toLowerCase().includes('mart') ||
                line.toLowerCase().includes('shop') ||
                line.toLowerCase().includes('restaurant') ||
                line.toLowerCase().includes('bistro') ||
                line.toLowerCase().includes('cafe')) {
                // Extract just the store name part, not the whole line
                const storeMatch = line.match(/([A-Za-z\s&]+(?:store|mart|shop|restaurant|bistro|cafe))/i);
                if (storeMatch) {
                    fields.vendor = storeMatch[1].trim();
                    break;
                }
            }
        }
        // Fallback: look for store name after "Store:" pattern
        if (!fields.vendor) {
            const storeMatch = text.match(/store:?\s*([A-Za-z\s#0-9]+)/i);
            if (storeMatch) {
                fields.vendor = storeMatch[1].trim();
            }
        }
        // Extract total amount
        const totalMatch = text.match(/(?:total:?\s*|final\s+total:?\s*)\$?([0-9,]+\.?[0-9]*)/i);
        if (totalMatch) {
            fields.amount = parseFloat(totalMatch[1].replace(/,/g, ''));
        }
        // Extract date
        const dateMatch = text.match(/date:?\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);
        if (dateMatch) {
            fields.date = dateMatch[1];
        }
        // Extract items (simple approach - look for lines with prices)
        const itemLines = text.match(/^.+\$[0-9,]+\.?[0-9]*$/gm);
        if (itemLines && itemLines.length > 0) {
            fields.items = itemLines.map(line => {
                const itemMatch = line.match(/^(.+?)\s+\$([0-9,]+\.?[0-9]*)$/);
                if (itemMatch) {
                    return {
                        description: itemMatch[1].trim(),
                        price: parseFloat(itemMatch[2].replace(/,/g, ''))
                    };
                }
                return line.trim();
            });
        }
        // Extract transaction ID
        const transactionMatch = text.match(/(?:transaction:?\s*|txn[-:]?\s*)([A-Z0-9-]+)/i);
        if (transactionMatch) {
            fields.transactionId = transactionMatch[1];
        }
        return fields;
    }
    /**
     * Extract contract-specific fields (parties, date, contract type)
     */
    extractContractFields(text) {
        const fields = {};
        // Extract contract type
        const contractTypeMatch = text.match(/(service\s+agreement|employment\s+contract|lease\s+agreement|purchase\s+agreement|non-disclosure\s+agreement)/i);
        if (contractTypeMatch) {
            fields.contractType = contractTypeMatch[1];
        }
        // Extract parties (look for "between X and Y" pattern)
        const partiesMatch = text.match(/between\s+([^"(]+?)\s*\([^)]*\)\s*and\s+([^"(]+?)\s*\([^)]*\)/i);
        if (partiesMatch) {
            fields.parties = [
                partiesMatch[1].trim().replace(/"/g, ''),
                partiesMatch[2].trim().replace(/"/g, '')
            ];
        }
        // Extract contract date
        const dateMatch = text.match(/(?:entered\s+into\s+on|agreement\s+date:?|date:?)\s*([0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);
        if (dateMatch) {
            fields.date = dateMatch[1];
        }
        // Extract term/duration
        const termMatch = text.match(/(?:term|period)\s+of\s+([^,.]+)/i);
        if (termMatch) {
            fields.term = termMatch[1].trim();
        }
        // Extract compensation/salary (if present)
        const compensationMatch = text.match(/(?:salary:?\s*|compensation:?\s*|pay\s+provider)\s*\$?([0-9,]+\.?[0-9]*)/i);
        if (compensationMatch) {
            fields.compensation = parseFloat(compensationMatch[1].replace(/,/g, ''));
        }
        return fields;
    }
    /**
     * Calculate extraction confidence based on how many fields were successfully extracted
     */
    calculateExtractionConfidence(extractedFields) {
        const fieldCount = Object.keys(extractedFields).length;
        // Base confidence on number of extracted fields
        // More fields = higher confidence, but cap at reasonable levels
        if (fieldCount >= 4)
            return 0.9;
        if (fieldCount >= 3)
            return 0.8;
        if (fieldCount >= 2)
            return 0.7;
        if (fieldCount >= 1)
            return 0.6;
        return 0.3; // Low confidence if no fields extracted
    }
}
exports.OCRService = OCRService;
//# sourceMappingURL=OCRService.js.map