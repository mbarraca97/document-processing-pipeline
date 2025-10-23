# API Testing Guide

## Starting the Server

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```

The server will start on port 3000 by default.

## Testing the Upload Endpoint

### Health Check
```bash
curl http://localhost:3000/health
```

### Upload a Document (PDF)
```bash
curl -X POST \
  -F "document=@/path/to/your/document.pdf" \
  http://localhost:3000/documents
```

### Upload a Document (Image)
```bash
curl -X POST \
  -F "document=@/path/to/your/image.jpg" \
  http://localhost:3000/documents
```

### Expected Response
```json
{
  "documentId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "uploaded",
  "message": "Document uploaded successfully"
}
```

### Error Cases

#### No file provided
```bash
curl -X POST http://localhost:3000/documents
```
Response: 400 Bad Request
```json
{
  "error": "No file uploaded",
  "code": "NO_FILE_PROVIDED"
}
```

#### Unsupported file type
```bash
curl -X POST \
  -F "document=@/path/to/file.txt" \
  http://localhost:3000/documents
```
Response: 400 Bad Request
```json
{
  "error": "Unsupported file type: text/plain. Allowed types: PDF, JPEG, PNG, TIFF, BMP",
  "code": "UNSUPPORTED_FILE_TYPE"
}
```

#### File too large (>10MB)
Response: 413 Payload Too Large
```json
{
  "error": "File too large",
  "code": "FILE_SIZE_EXCEEDED",
  "details": {
    "maxSize": "10MB"
  }
}
```

## Supported File Types
- PDF: `application/pdf`
- JPEG: `image/jpeg`, `image/jpg`
- PNG: `image/png`
- TIFF: `image/tiff`
- BMP: `image/bmp`

## File Size Limit
- Maximum file size: 10MB
- Maximum files per request: 1