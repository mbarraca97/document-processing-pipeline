import { DocumentModel, ProcessedDocumentModel } from '../Document';
import { DocumentStatus, ValidationError, OCRResult, DocumentMetadata } from '../../types';

// Mock uuid module
jest.mock('uuid', () => ({
  v4: jest.fn(() => `mocked-uuid-${Math.random()}`)
}));

describe('DocumentModel', () => {
  const mockBuffer = Buffer.from('test document content');
  const filename = 'test-document.pdf';
  const contentType = 'application/pdf';

  describe('constructor', () => {
    it('should create a document with correct properties', () => {
      const document = new DocumentModel(filename, contentType, mockBuffer);

      expect(document.filename).toBe(filename);
      expect(document.contentType).toBe(contentType);
      expect(document.buffer).toBe(mockBuffer);
      expect(document.status).toBe(DocumentStatus.UPLOADED);
      expect(document.id).toBeDefined();
      expect(document.uploadedAt).toBeInstanceOf(Date);
    });

    it('should generate unique IDs for different documents', () => {
      const doc1 = new DocumentModel(filename, contentType, mockBuffer);
      const doc2 = new DocumentModel(filename, contentType, mockBuffer);

      expect(doc1.id).not.toBe(doc2.id);
    });

    it('should set uploadedAt to current time', () => {
      const beforeCreation = new Date();
      const document = new DocumentModel(filename, contentType, mockBuffer);
      const afterCreation = new Date();

      expect(document.uploadedAt.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(document.uploadedAt.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    });
  });

  describe('updateStatus', () => {
    it('should update document status', () => {
      const document = new DocumentModel(filename, contentType, mockBuffer);
      
      document.updateStatus(DocumentStatus.PROCESSING);
      expect(document.status).toBe(DocumentStatus.PROCESSING);

      document.updateStatus(DocumentStatus.VALIDATED);
      expect(document.status).toBe(DocumentStatus.VALIDATED);
    });
  });

  describe('toProcessedDocument', () => {
    it('should convert to ProcessedDocument with all base properties', () => {
      const document = new DocumentModel(filename, contentType, mockBuffer);
      const processedDoc = document.toProcessedDocument();

      expect(processedDoc.id).toBe(document.id);
      expect(processedDoc.filename).toBe(document.filename);
      expect(processedDoc.contentType).toBe(document.contentType);
      expect(processedDoc.buffer).toBe(document.buffer);
      expect(processedDoc.uploadedAt).toBe(document.uploadedAt);
      expect(processedDoc.status).toBe(document.status);
    });
  });
});

describe('ProcessedDocumentModel', () => {
  const mockBuffer = Buffer.from('test document content');
  const filename = 'test-document.pdf';
  const contentType = 'application/pdf';

  let baseDocument: DocumentModel;

  beforeEach(() => {
    baseDocument = new DocumentModel(filename, contentType, mockBuffer);
  });

  describe('constructor', () => {
    it('should create ProcessedDocument from base Document', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);

      expect(processedDoc.id).toBe(baseDocument.id);
      expect(processedDoc.filename).toBe(baseDocument.filename);
      expect(processedDoc.contentType).toBe(baseDocument.contentType);
      expect(processedDoc.buffer).toBe(baseDocument.buffer);
      expect(processedDoc.uploadedAt).toBe(baseDocument.uploadedAt);
      expect(processedDoc.status).toBe(baseDocument.status);
    });

    it('should initialize optional properties as undefined', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);

      expect(processedDoc.ocrResult).toBeUndefined();
      expect(processedDoc.extractedMetadata).toBeUndefined();
      expect(processedDoc.validationErrors).toBeUndefined();
      expect(processedDoc.processedAt).toBeUndefined();
    });
  });

  describe('setOCRResult', () => {
    it('should set OCR result and update status to PROCESSING', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);
      const ocrResult: OCRResult = {
        text: 'Extracted text content',
        confidence: 0.95,
        processingTime: 1500
      };

      processedDoc.setOCRResult(ocrResult);

      expect(processedDoc.ocrResult).toBe(ocrResult);
      expect(processedDoc.status).toBe(DocumentStatus.PROCESSING);
    });
  });

  describe('setExtractedMetadata', () => {
    it('should set metadata, update status to PROCESSED, and set processedAt', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);
      const metadata: DocumentMetadata = {
        documentType: 'invoice',
        extractedFields: {
          customerName: 'John Doe',
          amount: 150.00,
          invoiceNumber: 'INV-001'
        },
        confidence: 0.88
      };

      const beforeProcessing = new Date();
      processedDoc.setExtractedMetadata(metadata);
      const afterProcessing = new Date();

      expect(processedDoc.extractedMetadata).toBe(metadata);
      expect(processedDoc.status).toBe(DocumentStatus.PROCESSED);
      expect(processedDoc.processedAt).toBeInstanceOf(Date);
      expect(processedDoc.processedAt!.getTime()).toBeGreaterThanOrEqual(beforeProcessing.getTime());
      expect(processedDoc.processedAt!.getTime()).toBeLessThanOrEqual(afterProcessing.getTime());
    });
  });

  describe('setValidationErrors', () => {
    it('should set status to VALIDATED when no errors', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);
      const errors: ValidationError[] = [];

      processedDoc.setValidationErrors(errors);

      expect(processedDoc.validationErrors).toBe(errors);
      expect(processedDoc.status).toBe(DocumentStatus.VALIDATED);
    });

    it('should set status to FAILED when errors exist', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);
      const errors: ValidationError[] = [
        {
          field: 'customerName',
          message: 'Customer name is required',
          code: 'REQUIRED_FIELD_MISSING'
        }
      ];

      processedDoc.setValidationErrors(errors);

      expect(processedDoc.validationErrors).toBe(errors);
      expect(processedDoc.status).toBe(DocumentStatus.FAILED);
    });
  });

  describe('markAsFailed', () => {
    it('should set status to FAILED without errors', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);

      processedDoc.markAsFailed();

      expect(processedDoc.status).toBe(DocumentStatus.FAILED);
      expect(processedDoc.validationErrors).toBeUndefined();
    });

    it('should set status to FAILED with provided errors', () => {
      const processedDoc = new ProcessedDocumentModel(baseDocument);
      const errors: ValidationError[] = [
        {
          field: 'processing',
          message: 'OCR processing failed',
          code: 'OCR_FAILURE'
        }
      ];

      processedDoc.markAsFailed(errors);

      expect(processedDoc.status).toBe(DocumentStatus.FAILED);
      expect(processedDoc.validationErrors).toBe(errors);
    });
  });
});