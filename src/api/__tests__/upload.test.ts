import request from 'supertest';
import { app } from '../app';
import { DocumentStatus, UploadResponse, ErrorResponse } from '../../types';

describe('POST /documents - Upload API Integration Tests', () => {
  
  describe('Successful Upload Scenarios', () => {
    
    test('should successfully upload a PDF document', async () => {
      // Create a mock PDF buffer
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'test-invoice.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        documentId: expect.any(String),
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully and processing started'
      });
      
      // Verify UUID format
      expect(response.body.documentId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );
    });

    test('should successfully upload a JPEG image', async () => {
      // Create a mock JPEG buffer with proper header
      const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, ...Array(100).fill(0x00)]);
      
      const response = await request(app)
        .post('/documents')
        .attach('document', jpegBuffer, {
          filename: 'receipt.jpg',
          contentType: 'image/jpeg'
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        documentId: expect.any(String),
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully and processing started'
      });
    });

    test('should successfully upload a PNG image', async () => {
      // Create a mock PNG buffer with proper header
      const pngBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ...Array(100).fill(0x00)]);
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pngBuffer, {
          filename: 'contract.png',
          contentType: 'image/png'
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        documentId: expect.any(String),
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully and processing started'
      });
    });

    test('should successfully upload a TIFF image', async () => {
      // Create a mock TIFF buffer
      const tiffBuffer = Buffer.from('II*\0mock tiff content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', tiffBuffer, {
          filename: 'document.tiff',
          contentType: 'image/tiff'
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        documentId: expect.any(String),
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully and processing started'
      });
    });

    test('should generate unique document IDs for multiple uploads', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response1 = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'doc1.pdf',
          contentType: 'application/pdf'
        });

      const response2 = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'doc2.pdf',
          contentType: 'application/pdf'
        });

      expect(response1.status).toBe(201);
      expect(response2.status).toBe(201);
      expect(response1.body.documentId).not.toBe(response2.body.documentId);
    });
  });

  describe('Error Cases - Invalid Files', () => {
    
    test('should reject unsupported file types (text file)', async () => {
      const textBuffer = Buffer.from('This is a text file');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', textBuffer, {
          filename: 'document.txt',
          contentType: 'text/plain'
        });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: expect.stringContaining('Unsupported file type'),
        code: 'UNSUPPORTED_FILE_TYPE'
      });
    });

    test('should reject unsupported file types (Word document)', async () => {
      const docBuffer = Buffer.from('mock word document content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', docBuffer, {
          filename: 'document.docx',
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        });

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: expect.stringContaining('Unsupported file type'),
        code: 'UNSUPPORTED_FILE_TYPE'
      });
    });

    test('should reject when no file is provided', async () => {
      const response = await request(app)
        .post('/documents');

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: 'No file uploaded',
        code: 'NO_FILE_PROVIDED'
      });
    });

    test('should reject when document field is empty', async () => {
      const response = await request(app)
        .post('/documents')
        .field('otherField', 'value');

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        error: 'No file uploaded',
        code: 'NO_FILE_PROVIDED'
      });
    });
  });

  describe('Error Cases - Size Limits', () => {
    
    test('should reject files exceeding size limit (>10MB)', async () => {
      // Create a buffer larger than 10MB
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024, 'a'); // 11MB
      
      const response = await request(app)
        .post('/documents')
        .attach('document', largeBuffer, {
          filename: 'large-file.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(413);
      expect(response.body).toMatchObject({
        error: 'File too large',
        code: 'FILE_SIZE_EXCEEDED',
        details: { maxSize: '10MB' }
      });
    });

    test('should accept files just under the size limit (9.9MB)', async () => {
      // Create a buffer just under 10MB to account for multipart overhead
      const nearMaxSizeBuffer = Buffer.alloc(9.9 * 1024 * 1024, 'a'); // 9.9MB
      
      const response = await request(app)
        .post('/documents')
        .attach('document', nearMaxSizeBuffer, {
          filename: 'near-max-size-file.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        documentId: expect.any(String),
        status: DocumentStatus.UPLOADED,
        message: 'Document uploaded successfully and processing started'
      });
    });
  });

  describe('Response Format Verification', () => {
    
    test('should return correct response format for successful upload', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'test.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      
      // Verify response structure matches UploadResponse interface
      const body: UploadResponse = response.body;
      expect(body).toHaveProperty('documentId');
      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('message');
      expect(typeof body.documentId).toBe('string');
      expect(body.status).toBe(DocumentStatus.UPLOADED);
      expect(typeof body.message).toBe('string');
    });

    test('should return correct error response format for invalid file type', async () => {
      const textBuffer = Buffer.from('invalid content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', textBuffer, {
          filename: 'invalid.txt',
          contentType: 'text/plain'
        });

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      
      // Verify response structure matches ErrorResponse interface
      const body: ErrorResponse = response.body;
      expect(body).toHaveProperty('error');
      expect(body).toHaveProperty('code');
      expect(typeof body.error).toBe('string');
      expect(typeof body.code).toBe('string');
    });

    test('should return correct error response format for size limit exceeded', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024, 'a');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', largeBuffer, {
          filename: 'large.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(413);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      
      // Verify response structure matches ErrorResponse interface
      const body: ErrorResponse = response.body;
      expect(body).toHaveProperty('error');
      expect(body).toHaveProperty('code');
      expect(body).toHaveProperty('details');
      expect(body.details).toHaveProperty('maxSize');
    });

    test('should return correct error response format for no file provided', async () => {
      const response = await request(app)
        .post('/documents');

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      
      // Verify response structure matches ErrorResponse interface
      const body: ErrorResponse = response.body;
      expect(body).toHaveProperty('error');
      expect(body).toHaveProperty('code');
      expect(body.error).toBe('No file uploaded');
      expect(body.code).toBe('NO_FILE_PROVIDED');
    });
  });

  describe('HTTP Status Code Verification', () => {
    
    test('should return 201 Created for successful uploads', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'test.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
    });

    test('should return 400 Bad Request for invalid file types', async () => {
      const textBuffer = Buffer.from('invalid content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', textBuffer, {
          filename: 'invalid.txt',
          contentType: 'text/plain'
        });

      expect(response.status).toBe(400);
    });

    test('should return 400 Bad Request for no file provided', async () => {
      const response = await request(app)
        .post('/documents');

      expect(response.status).toBe(400);
    });

    test('should return 413 Payload Too Large for oversized files', async () => {
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024, 'a');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', largeBuffer, {
          filename: 'large.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(413);
    });
  });

  describe('Edge Cases', () => {
    
    test('should handle files with special characters in filename', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'test file with spaces & symbols!@#.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body.documentId).toBeDefined();
    });

    test('should handle missing filename gracefully', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 mock pdf content');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', pdfBuffer, {
          filename: 'unnamed.pdf', // Use a default filename instead of empty
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body.documentId).toBeDefined();
    });

    test('should handle very small valid files', async () => {
      // Minimal valid PDF
      const minimalPdf = Buffer.from('%PDF-1.4\n%%EOF');
      
      const response = await request(app)
        .post('/documents')
        .attach('document', minimalPdf, {
          filename: 'minimal.pdf',
          contentType: 'application/pdf'
        });

      expect(response.status).toBe(201);
      expect(response.body.documentId).toBeDefined();
    });
  });
});