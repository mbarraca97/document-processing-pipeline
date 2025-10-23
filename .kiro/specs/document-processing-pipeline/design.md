# Design Document

## Overview

The document processing pipeline is designed as a modular, event-driven system that processes documents through distinct stages: upload, OCR processing, validation, and persistence. The architecture prioritizes simplicity and maintainability while demonstrating key software engineering principles within the 4-hour constraint.

**Key Design Decisions:**
- **Simple REST API**: Easy to test and demonstrate, no complex queue setup needed
- **In-memory processing with Redis persistence**: Balances simplicity with demonstrating async concepts
- **Modular service architecture**: Clear separation of concerns for maintainability
- **TypeScript with Express**: Familiar stack that allows focus on architecture over tooling

## Architecture

```mermaid
graph TD
    A[Client] --> B[Upload API]
    B --> C[Document Service]
    C --> D[OCR Service]
    D --> E[Validation Service]
    E --> F[Storage Service]
    F --> G[Redis Store]
    
    C --> H[Status Manager]
    D --> H
    E --> H
    F --> H
    H --> G
```

The system follows a pipeline pattern where each service has a single responsibility:

1. **Upload API**: HTTP endpoint for document submission
2. **Document Service**: Orchestrates the processing pipeline
3. **OCR Service**: Handles text extraction and metadata parsing
4. **Validation Service**: Ensures data completeness and quality
5. **Storage Service**: Manages persistence operations
6. **Status Manager**: Tracks document state throughout pipeline

## Components and Interfaces

### Core Interfaces

```typescript
interface Document {
  id: string;
  filename: string;
  contentType: string;
  buffer: Buffer;
  uploadedAt: Date;
  status: DocumentStatus;
}

interface ProcessedDocument extends Document {
  ocrResult?: OCRResult;
  extractedMetadata?: DocumentMetadata;
  validationErrors?: ValidationError[];
  processedAt?: Date;
}

interface DocumentMetadata {
  documentType: 'invoice' | 'receipt' | 'contract';
  extractedFields: Record<string, any>;
  confidence: number;
}

enum DocumentStatus {
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  PROCESSED = 'processed',
  VALIDATED = 'validated',
  FAILED = 'failed'
}
```

### Service Interfaces

```typescript
interface IDocumentService {
  processDocument(document: Document): Promise<ProcessedDocument>;
}

interface IOCRService {
  extractText(buffer: Buffer): Promise<OCRResult>;
  parseMetadata(ocrResult: OCRResult, documentType: string): DocumentMetadata;
}

interface IValidationService {
  validate(metadata: DocumentMetadata): ValidationResult;
}

interface IStorageService {
  store(document: ProcessedDocument): Promise<string>;
  retrieve(id: string): Promise<ProcessedDocument | null>;
}
```

## Data Models

### Document Processing Flow

1. **Upload Stage**: Document received with basic validation (file type, size)
2. **Processing Stage**: OCR extraction and metadata parsing
3. **Validation Stage**: Required field verification and format checking
4. **Storage Stage**: Persistence of document and metadata

### Metadata Extraction Strategy

Based on document type detection from OCR text:

- **Invoices**: Extract customer name, amount, date, invoice number
- **Receipts**: Extract vendor, amount, date, items
- **Contracts**: Extract parties, date, contract type, key terms

Simple keyword-based extraction for the prototype, with confidence scoring.

## Error Handling

### Error Categories

1. **Upload Errors**: Invalid file format, size limits, malformed requests
2. **Processing Errors**: OCR failures, timeout issues, parsing errors
3. **Validation Errors**: Missing required fields, invalid data formats
4. **Storage Errors**: Database connectivity, disk space, persistence failures

### Error Recovery Strategy

- **Graceful degradation**: Continue processing other documents if one fails
- **Status tracking**: Clear error states with descriptive messages
- **Timeout handling**: 30-second timeout for OCR processing
- **Logging**: Structured error logging for debugging and monitoring

### Error Response Format

```typescript
interface ErrorResponse {
  error: string;
  code: string;
  documentId?: string;
  details?: Record<string, any>;
}
```

## Testing Strategy

### Unit Testing Focus
- Service layer business logic
- Metadata extraction algorithms
- Validation rule enforcement
- Error handling scenarios

### Integration Testing
- API endpoint functionality
- End-to-end document processing flow
- Redis persistence operations
- Error propagation through pipeline

### Test Data Strategy
- Sample documents for each type (invoice, receipt, contract)
- Edge cases: corrupted files, missing metadata, invalid formats
- Performance scenarios: multiple concurrent uploads

## Technology Choices & Rationale

### Core Stack
- **Express.js**: Simple, well-documented REST API framework
- **Redis**: Provides both storage and potential queue functionality
- **Multer**: File upload handling middleware
- **Jest**: Testing framework with good TypeScript support

### Key Compromises for 4-Hour Constraint

1. **No real queue system**: Using simple async/await instead of Redis queues
2. **Basic metadata extraction**: Keyword-based parsing instead of ML models
3. **In-memory file handling**: No cloud storage integration
4. **Simplified validation**: Basic required field checks only
5. **No authentication**: Focus on core pipeline functionality

### Scalability Considerations

The design allows for future enhancements:
- Replace in-memory processing with Redis queues
- Add database layer for complex queries
- Implement retry mechanisms and dead letter queues
- Add monitoring and metrics collection
- Integrate with cloud storage services

## Implementation Priority

1. **Core API structure** - Basic Express setup with upload endpoint
2. **Document models** - TypeScript interfaces and basic validation
3. **OCR integration** - Use provided simulation function
4. **Metadata extraction** - Simple parsing logic for each document type
5. **Validation service** - Required field checking
6. **Redis persistence** - Store documents and status
7. **Error handling** - Comprehensive error responses
8. **Testing** - Unit tests for core functionality