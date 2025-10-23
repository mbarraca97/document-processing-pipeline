import { 
  DocumentStatus, 
  Document, 
  ProcessedDocument, 
  OCRResult, 
  DocumentMetadata, 
  ValidationError, 
  ValidationResult,
  UploadResponse,
  StatusResponse,
  DocumentDataResponse,
  ErrorResponse
} from '../index';

describe('DocumentStatus Enum', () => {
  it('should have correct enum values', () => {
    expect(DocumentStatus.UPLOADED).toBe('uploaded');
    expect(DocumentStatus.PROCESSING).toBe('processing');
    expect(DocumentStatus.PROCESSED).toBe('processed');
    expect(DocumentStatus.VALIDATED).toBe('validated');
    expect(DocumentStatus.FAILED).toBe('failed');
  });

  it('should have all expected enum keys', () => {
    const expectedKeys = ['UPLOADED', 'PROCESSING', 'PROCESSED', 'VALIDATED', 'FAILED'];
    const actualKeys = Object.keys(DocumentStatus);
    
    expect(actualKeys).toEqual(expect.arrayContaining(expectedKeys));
    expect(actualKeys).toHaveLength(expectedKeys.length);
  });

  it('should be usable in type checking', () => {
    const status: DocumentStatus = DocumentStatus.UPLOADED;
    expect(typeof status).toBe('string');
    expect(Object.values(DocumentStatus)).toContain(status);
  });
});

describe('Type Interfaces', () => {
  describe('Document interface', () => {
    it('should accept valid document objects', () => {
      const document: Document = {
        id: 'test-id',
        filename: 'test.pdf',
        contentType: 'application/pdf',
        buffer: Buffer.from('test'),
        uploadedAt: new Date(),
        status: DocumentStatus.UPLOADED
      };

      expect(document.id).toBe('test-id');
      expect(document.filename).toBe('test.pdf');
      expect(document.contentType).toBe('application/pdf');
      expect(document.buffer).toBeInstanceOf(Buffer);
      expect(document.uploadedAt).toBeInstanceOf(Date);
      expect(document.status).toBe(DocumentStatus.UPLOADED);
    });
  });

  describe('OCRResult interface', () => {
    it('should accept valid OCR result objects', () => {
      const ocrResult: OCRResult = {
        text: 'Extracted text',
        confidence: 0.95,
        processingTime: 1500
      };

      expect(ocrResult.text).toBe('Extracted text');
      expect(ocrResult.confidence).toBe(0.95);
      expect(ocrResult.processingTime).toBe(1500);
    });

    it('should enforce number types for confidence and processingTime', () => {
      const ocrResult: OCRResult = {
        text: 'Test',
        confidence: 0.88,
        processingTime: 2000
      };

      expect(typeof ocrResult.confidence).toBe('number');
      expect(typeof ocrResult.processingTime).toBe('number');
    });
  });

  describe('DocumentMetadata interface', () => {
    it('should accept valid metadata with invoice type', () => {
      const metadata: DocumentMetadata = {
        documentType: 'invoice',
        extractedFields: {
          customerName: 'John Doe',
          amount: 150.00,
          invoiceNumber: 'INV-001'
        },
        confidence: 0.92
      };

      expect(metadata.documentType).toBe('invoice');
      expect(metadata.extractedFields.customerName).toBe('John Doe');
      expect(metadata.confidence).toBe(0.92);
    });

    it('should accept valid metadata with receipt type', () => {
      const metadata: DocumentMetadata = {
        documentType: 'receipt',
        extractedFields: {
          vendor: 'Store ABC',
          amount: 25.50,
          items: ['Item 1', 'Item 2']
        },
        confidence: 0.85
      };

      expect(metadata.documentType).toBe('receipt');
      expect(metadata.extractedFields.vendor).toBe('Store ABC');
    });

    it('should accept valid metadata with contract type', () => {
      const metadata: DocumentMetadata = {
        documentType: 'contract',
        extractedFields: {
          parties: ['Party A', 'Party B'],
          contractType: 'Service Agreement',
          date: '2024-01-15'
        },
        confidence: 0.78
      };

      expect(metadata.documentType).toBe('contract');
      expect(metadata.extractedFields.parties).toEqual(['Party A', 'Party B']);
    });
  });

  describe('ValidationError interface', () => {
    it('should accept valid validation error objects', () => {
      const error: ValidationError = {
        field: 'customerName',
        message: 'Customer name is required',
        code: 'REQUIRED_FIELD_MISSING'
      };

      expect(error.field).toBe('customerName');
      expect(error.message).toBe('Customer name is required');
      expect(error.code).toBe('REQUIRED_FIELD_MISSING');
    });
  });

  describe('ValidationResult interface', () => {
    it('should accept valid validation result with no errors', () => {
      const result: ValidationResult = {
        isValid: true,
        errors: []
      };

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should accept valid validation result with errors', () => {
      const result: ValidationResult = {
        isValid: false,
        errors: [
          {
            field: 'amount',
            message: 'Amount must be a positive number',
            code: 'INVALID_FORMAT'
          }
        ]
      };

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('ProcessedDocument interface', () => {
    it('should extend Document interface with optional properties', () => {
      const processedDoc: ProcessedDocument = {
        id: 'test-id',
        filename: 'test.pdf',
        contentType: 'application/pdf',
        buffer: Buffer.from('test'),
        uploadedAt: new Date(),
        status: DocumentStatus.PROCESSED,
        ocrResult: {
          text: 'Extracted text',
          confidence: 0.95,
          processingTime: 1500
        },
        extractedMetadata: {
          documentType: 'invoice',
          extractedFields: { amount: 100 },
          confidence: 0.9
        },
        processedAt: new Date()
      };

      expect(processedDoc.id).toBe('test-id');
      expect(processedDoc.ocrResult).toBeDefined();
      expect(processedDoc.extractedMetadata).toBeDefined();
      expect(processedDoc.processedAt).toBeInstanceOf(Date);
    });

    it('should allow optional properties to be undefined', () => {
      const processedDoc: ProcessedDocument = {
        id: 'test-id',
        filename: 'test.pdf',
        contentType: 'application/pdf',
        buffer: Buffer.from('test'),
        uploadedAt: new Date(),
        status: DocumentStatus.UPLOADED
      };

      expect(processedDoc.ocrResult).toBeUndefined();
      expect(processedDoc.extractedMetadata).toBeUndefined();
      expect(processedDoc.validationErrors).toBeUndefined();
      expect(processedDoc.processedAt).toBeUndefined();
    });
  });

  describe('API Response Types', () => {
    it('should accept valid UploadResponse', () => {
      const response: UploadResponse = {
        documentId: 'doc-123',
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully'
      };

      expect(response.documentId).toBe('doc-123');
      expect(response.status).toBe(DocumentStatus.UPLOADED);
      expect(response.message).toBe('Document uploaded successfully');
    });

    it('should accept valid StatusResponse', () => {
      const response: StatusResponse = {
        documentId: 'doc-123',
        status: DocumentStatus.PROCESSED,
        processedAt: new Date(),
        errors: []
      };

      expect(response.documentId).toBe('doc-123');
      expect(response.status).toBe(DocumentStatus.PROCESSED);
      expect(response.processedAt).toBeInstanceOf(Date);
    });

    it('should accept valid ErrorResponse', () => {
      const response: ErrorResponse = {
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        documentId: 'doc-123',
        details: { field: 'amount' }
      };

      expect(response.error).toBe('Validation failed');
      expect(response.code).toBe('VALIDATION_ERROR');
      expect(response.documentId).toBe('doc-123');
      expect(response.details).toEqual({ field: 'amount' });
    });
  });
});