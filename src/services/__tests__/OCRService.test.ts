import { OCRService } from '../OCRService';
import { simulateOCR } from '../../utils/ocrSimulation';

// Mock the simulateOCR function
jest.mock('../../utils/ocrSimulation');
const mockSimulateOCR = simulateOCR as jest.MockedFunction<typeof simulateOCR>;

describe('OCRService', () => {
  let ocrService: OCRService;

  beforeEach(() => {
    ocrService = new OCRService(5000); // 5 second timeout for tests
    jest.clearAllMocks();
  });

  describe('extractText', () => {
    it('should successfully extract text from buffer', async () => {
      const mockResult = {
        text: 'INVOICE #INV-001\nBill To: Test Customer\nTotal: $100.00',
        confidence: 0.95,
        processingTime: 1000
      };
      
      mockSimulateOCR.mockResolvedValue(mockResult);
      
      const buffer = Buffer.from('test document');
      const result = await ocrService.extractText(buffer);
      
      expect(result).toEqual(mockResult);
      expect(mockSimulateOCR).toHaveBeenCalledWith(buffer);
    });

    it('should handle OCR processing errors', async () => {
      mockSimulateOCR.mockRejectedValue(new Error('OCR failed'));
      
      const buffer = Buffer.from('test document');
      
      await expect(ocrService.extractText(buffer)).rejects.toThrow('OCR extraction failed: OCR failed');
    });

    it('should timeout after specified duration', async () => {
      // Create service with very short timeout
      const shortTimeoutService = new OCRService(100);
      
      // Mock a long-running OCR process
      mockSimulateOCR.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          text: 'test',
          confidence: 0.9,
          processingTime: 200
        }), 200))
      );
      
      const buffer = Buffer.from('test document');
      
      await expect(shortTimeoutService.extractText(buffer)).rejects.toThrow('OCR processing timed out after 100ms');
    });
  });

  describe('parseMetadata', () => {
    it('should detect and parse invoice metadata', () => {
      const ocrResult = {
        text: 'INVOICE #INV-2024-001\nBill To: Acme Corporation\nDate: 12/15/2024\nTotal: $1,500.00',
        confidence: 0.9,
        processingTime: 1000
      };

      const metadata = ocrService.parseMetadata(ocrResult);

      expect(metadata.documentType).toBe('invoice');
      expect(metadata.extractedFields.invoiceNumber).toBe('INV-2024-001');
      expect(metadata.extractedFields.customer).toBe('Acme Corporation');
      expect(metadata.extractedFields.amount).toBe(1500);
      expect(metadata.extractedFields.date).toBe('12/15/2024');
      expect(metadata.confidence).toBeGreaterThan(0);
    });

    it('should detect and parse receipt metadata', () => {
      const ocrResult = {
        text: 'RECEIPT\nQuickMart Store\nDate: 12/15/2024\nMilk $3.99\nBread $2.49\nTotal: $6.48',
        confidence: 0.85,
        processingTime: 800
      };

      const metadata = ocrService.parseMetadata(ocrResult);

      expect(metadata.documentType).toBe('receipt');
      expect(metadata.extractedFields.vendor).toBe('QuickMart Store');
      expect(metadata.extractedFields.amount).toBe(6.48);
      expect(metadata.extractedFields.date).toBe('12/15/2024');
      expect(metadata.extractedFields.items).toBeDefined();
      expect(metadata.confidence).toBeGreaterThan(0);
    });

    it('should detect and parse contract metadata', () => {
      const ocrResult = {
        text: 'SERVICE AGREEMENT\nThis agreement is entered into on 12/15/2024\nbetween TechCorp Solutions ("Provider") and Business LLC ("Client")\nTerm of twelve (12) months\nCompensation: $75,000',
        confidence: 0.88,
        processingTime: 1200
      };

      const metadata = ocrService.parseMetadata(ocrResult);

      expect(metadata.documentType).toBe('contract');
      expect(metadata.extractedFields.contractType).toBe('SERVICE AGREEMENT');
      expect(metadata.extractedFields.parties).toEqual(['TechCorp Solutions', 'Business LLC']);
      expect(metadata.extractedFields.date).toBe('12/15/2024');
      expect(metadata.extractedFields.compensation).toBe(75000);
      expect(metadata.confidence).toBeGreaterThan(0);
    });

    it('should handle parsing errors gracefully', () => {
      const ocrResult = {
        text: '', // Empty text that might cause parsing issues
        confidence: 0.1,
        processingTime: 500
      };

      expect(() => ocrService.parseMetadata(ocrResult)).not.toThrow();
      
      const metadata = ocrService.parseMetadata(ocrResult);
      expect(metadata.documentType).toBeDefined();
      expect(metadata.extractedFields).toBeDefined();
      expect(metadata.confidence).toBeGreaterThan(0);
    });
  });
});