import { randomUUID } from 'crypto';
import { Document, DocumentStatus, ProcessedDocument, OCRResult, DocumentMetadata, ValidationError } from '../types';

export class DocumentModel implements Document {
  public id: string;
  public filename: string;
  public contentType: string;
  public buffer: Buffer;
  public uploadedAt: Date;
  public status: DocumentStatus;

  constructor(filename: string, contentType: string, buffer: Buffer) {
    this.id = randomUUID();
    this.filename = filename;
    this.contentType = contentType;
    this.buffer = buffer;
    this.uploadedAt = new Date();
    this.status = DocumentStatus.UPLOADED;
  }

  public updateStatus(status: DocumentStatus): void {
    this.status = status;
  }

  public toProcessedDocument(): ProcessedDocument {
    return {
      id: this.id,
      filename: this.filename,
      contentType: this.contentType,
      buffer: this.buffer,
      uploadedAt: this.uploadedAt,
      status: this.status
    };
  }
}

export class ProcessedDocumentModel extends DocumentModel implements ProcessedDocument {
  public ocrResult?: OCRResult;
  public extractedMetadata?: DocumentMetadata;
  public validationErrors?: ValidationError[];
  public processedAt?: Date;

  constructor(document: Document) {
    super(document.filename, document.contentType, document.buffer);
    this.id = document.id;
    this.uploadedAt = document.uploadedAt;
    this.status = document.status;
  }

  public setOCRResult(ocrResult: OCRResult): void {
    this.ocrResult = ocrResult;
    this.status = DocumentStatus.PROCESSING;
  }

  public setExtractedMetadata(metadata: DocumentMetadata): void {
    this.extractedMetadata = metadata;
    this.status = DocumentStatus.PROCESSED;
    this.processedAt = new Date();
  }

  public setValidationErrors(errors: ValidationError[]): void {
    this.validationErrors = errors;
    if (errors.length === 0) {
      this.status = DocumentStatus.VALIDATED;
    } else {
      this.status = DocumentStatus.FAILED;
    }
  }

  public markAsFailed(errors?: ValidationError[]): void {
    this.status = DocumentStatus.FAILED;
    if (errors) {
      this.validationErrors = errors;
    }
  }
}