# Document Processing Pipeline
Author: Miguel Moura
A multi-stage document processing pipeline that handles invoices, receipts, and contracts. Built as a prototype to demonstrate clean architecture and practical engineering decisions. 

## What It Does

Upload a document → Extract text with OCR → Parse metadata → Validate data → Store everything

The system processes documents asynchronously, tracking status throughout the pipeline and providing a REST API to check progress and retrieve results. You can use Postman for testing purposes. 

## Architecture Decisions

### Tech Stack
- **Node.js + TypeScript + Express**: What i'm the most proefficient and believe is the best stack for this simple problem. 
- **Redis**: Stores the data and metadata. Can be used later
- **Docker**:  Just `docker-compose up` or instal redis-cli locally and run it

### Why These Choices?

**REST API over message queues**: For a prototype, an HTTP endpoint is easier to test and demonstrate. The architecture supports switching to Redis queues or RabbitMQ later without major refactoring.

**Keyword-based extraction over ML**: Real OCR would use trained models, but for demonstration purposes, regex patterns show the concept without the complexity. The `OCRService` is designed to swap implementations easily.

**In-memory processing**: Documents process in the API process for simplicity. In production, this would be a separate worker pool consuming from a queue.

**No authentication**: Focused on core functionality. Adding JWT or API keys is straightforward when needed.

## How It Works

### 1. Document Upload
```bash
POST /documents
```
- Accepts PDF, JPG, PNG files (max 10MB)
- Generates unique document ID
- Returns immediately while processing runs async
- Validates file type and size before acceptance

### 2. OCR Processing
Uses the provided `simulateOCR` function wrapped with:
- 30-second timeout handling
- Error recovery and logging
- Confidence scoring

Then extracts metadata based on document type:
- **Invoices**: customer, amount, date, invoice number
- **Receipts**: vendor, amount, date, items
- **Contracts**: parties, date, contract type, terms

### 3. Validation
Checks required fields per document type:
- Invoice must have: customer, amount, date, invoice number
- Receipt must have: vendor, amount, date
- Contract must have: parties (min 2), date, contract type

Also validates:
- Amounts are positive numbers
- Dates are properly formatted
- Confidence score > 0.5

### 4. Storage & Status
Everything persists to Redis with status tracking:
- `uploaded` → `processing` → `processed` → `validated`
- If anything fails: → `failed` (with error details)

Status updates at each stage, queryable via:
```bash
GET /documents/:id        # Check status
GET /documents/:id/data   # Get extracted metadata
```

## Setup

**Quick Start (Docker)**:
```bash
docker-compose up -d
```
Done. API runs at `http://localhost:3000`

**Local Development**:
```bash
# Start Redis
brew install redis && brew services start redis
# Or: docker run -d -p 6379:6379 redis:7-alpine

# Start API
npm install
npm run dev
```

## API Examples

**Upload a document**:
```bash
curl -X POST http://localhost:3000/documents \
  -F "document=@invoice.pdf"
```

**Check status**:
```bash
curl http://localhost:3000/documents/{documentId}
```

**Get extracted data**:
```bash
curl http://localhost:3000/documents/{documentId}/data
```

## Project Structure

```
src/
├── api/              # Express routes and middleware
├── services/         # Business logic (OCR, validation, storage)
├── models/           # Data models and interfaces
├── types/            # TypeScript definitions
└── utils/            # Error handling, helpers
```

Clean separation between API layer, service layer, and data layer. Each service has a single responsibility and can be tested independently.

## Error Handling

Built to handle common failure scenarios:
- **Upload errors**: Invalid file types, size limits
- **Processing errors**: OCR timeouts, parsing failures
- **Validation errors**: Missing fields, invalid formats
- **Storage errors**: Redis connection issues

All errors log structured JSON with context and return meaningful HTTP responses.

## Trade-offs & What I'd Change

**What I kept simple for the prototype**:
- Basic regex extraction instead of ML models
- In-memory processing instead of queue workers
- Single Redis instance instead of cluster
- No retry logic or dead letter queue
- No rate limiting or authentication

**What I'd add for production**:
- Real OCR service (AWS Textract, Google Vision)
- Redis Queue (Bull/BullMQ) for job processing
- Retry logic with exponential backoff
- Database for complex queries (metadata search)
- Monitoring and metrics (Prometheus)
- Cloud storage for documents (S3)
- Proper logging infrastructure

The architecture supports all these additions without major refactoring - that was the goal.

## Testing

```bash
npm test              # Run test suite
npm run test:watch   # Watch mode
```

Tests cover:
- Upload validation and error cases
- Metadata extraction accuracy
- Validation rules per document type
- Status tracking through pipeline

## Why This Approach?

**Modularity**: Each service (OCR, Validation, Storage) is independent. Swap Redis for Postgres? Just change `StorageService`. Want real OCR? Replace `OCRService` implementation.

**Simplicity**: No over-engineering. Used familiar tools that solve the problem without unnecessary complexity.

**Extensibility**: The pipeline pattern makes it easy to add stages (e.g., duplicate detection, data enrichment) without touching existing code.

**Pragmatism**: Focused on demonstrating architectural thinking rather than building production-ready features. Comments in code explain where real implementations would differ.

## Tech Decisions Summary

| Decision | Why |
|----------|-----|
| Express.js | Simple, well-understood REST framework |
| Redis | Fast, simple, can grow into queue system |
| TypeScript | Type safety without overhead |
| Docker | Consistent dev/test environment |
| Jest | Good TypeScript support, familiar |
| Keyword extraction | Demonstrate concept without ML complexity |
| Async processing | Shows understanding of pipeline patterns |

---

Built in ~6 hours to demonstrate architecture and decision-making, not production completeness. The code prioritizes clarity and maintainability over optimization.
