// Main entry point for the document processing pipeline
import { app } from './api';

const PORT = process.env.PORT || 3000;

// Start the server
app.listen(PORT, () => {
  console.log(`Document Processing Pipeline server running on port ${PORT}`);
  console.log(`Health check available at: http://localhost:${PORT}/health`);
  console.log(`Upload endpoint available at: http://localhost:${PORT}/documents`);
});

// Export for testing
export { app };
export * from './types';
export * from './models/Document';
export * from './utils/validation';
export * from './utils/ocrSimulation';