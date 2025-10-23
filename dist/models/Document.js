"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessedDocumentModel = exports.DocumentModel = void 0;
const crypto_1 = require("crypto");
const types_1 = require("../types");
class DocumentModel {
    constructor(filename, contentType, buffer) {
        this.id = (0, crypto_1.randomUUID)();
        this.filename = filename;
        this.contentType = contentType;
        this.buffer = buffer;
        this.uploadedAt = new Date();
        this.status = types_1.DocumentStatus.UPLOADED;
    }
    updateStatus(status) {
        this.status = status;
    }
    toProcessedDocument() {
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
exports.DocumentModel = DocumentModel;
class ProcessedDocumentModel extends DocumentModel {
    constructor(document) {
        super(document.filename, document.contentType, document.buffer);
        this.id = document.id;
        this.uploadedAt = document.uploadedAt;
        this.status = document.status;
    }
    setOCRResult(ocrResult) {
        this.ocrResult = ocrResult;
        this.status = types_1.DocumentStatus.PROCESSING;
    }
    setExtractedMetadata(metadata) {
        this.extractedMetadata = metadata;
        this.status = types_1.DocumentStatus.PROCESSED;
        this.processedAt = new Date();
    }
    setValidationErrors(errors) {
        this.validationErrors = errors;
        if (errors.length === 0) {
            this.status = types_1.DocumentStatus.VALIDATED;
        }
        else {
            this.status = types_1.DocumentStatus.FAILED;
        }
    }
    markAsFailed(errors) {
        this.status = types_1.DocumentStatus.FAILED;
        if (errors) {
            this.validationErrors = errors;
        }
    }
}
exports.ProcessedDocumentModel = ProcessedDocumentModel;
//# sourceMappingURL=Document.js.map