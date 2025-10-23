"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.simulateOCR = simulateOCR;
/**
 * Simulates OCR processing for the prototype
 * This function simulates the OCR extraction process that would normally
 * be handled by a real OCR service like Tesseract, AWS Textract, etc.
 */
function simulateOCR(buffer) {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        // Simulate processing time (500ms to 2s)
        const processingTime = Math.random() * 1500 + 500;
        setTimeout(() => {
            try {
                // Simulate different document types based on buffer characteristics
                const documentType = detectDocumentType(buffer);
                const mockText = generateMockOCRText(documentType);
                const confidence = Math.random() * 0.3 + 0.7; // 70-100% confidence
                const result = {
                    text: mockText,
                    confidence: Math.round(confidence * 100) / 100,
                    processingTime: Date.now() - startTime
                };
                // Simulate occasional failures (5% chance)
                if (Math.random() < 0.05) {
                    reject(new Error('OCR processing failed: Unable to extract text from document'));
                    return;
                }
                resolve(result);
            }
            catch (error) {
                reject(new Error(`OCR simulation error: ${error instanceof Error ? error.message : 'Unknown error'}`));
            }
        }, processingTime);
    });
}
function detectDocumentType(buffer) {
    // Simple heuristic based on buffer size and characteristics
    const size = buffer.length;
    const hash = buffer.reduce((acc, byte, index) => acc + byte * (index + 1), 0) % 3;
    if (size > 500000)
        return 'contract'; // Larger files tend to be contracts
    if (hash === 0)
        return 'invoice';
    if (hash === 1)
        return 'receipt';
    return 'contract';
}
function generateMockOCRText(documentType) {
    const templates = {
        invoice: [
            `INVOICE #INV-2024-001
      
      Bill To:
      Acme Corporation
      123 Business Street
      New York, NY 10001
      
      Date: ${new Date().toLocaleDateString()}
      Due Date: ${new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}
      
      Description                    Qty    Rate      Amount
      Professional Services           40    $150.00   $6,000.00
      Consulting Fee                   1    $500.00     $500.00
      
      Subtotal:                                      $6,500.00
      Tax (8.25%):                                     $536.25
      Total:                                         $7,036.25
      
      Payment Terms: Net 30 days`,
            `INVOICE
      
      From: TechSolutions LLC
      456 Innovation Drive
      San Francisco, CA 94105
      
      To: Global Enterprises Inc
      Customer ID: CUST-789
      
      Invoice Number: TS-2024-0156
      Invoice Date: ${new Date().toLocaleDateString()}
      
      Software License               1    $2,500.00   $2,500.00
      Support Package               12      $200.00   $2,400.00
      
      Total Amount Due: $4,900.00`
        ],
        receipt: [
            `RECEIPT
      
      Store: QuickMart #247
      Address: 789 Main Street, Anytown, ST 12345
      Phone: (555) 123-4567
      
      Date: ${new Date().toLocaleDateString()}
      Time: ${new Date().toLocaleTimeString()}
      Transaction: TXN-${Math.floor(Math.random() * 100000)}
      
      Items:
      Milk 2% Gallon                 $3.99
      Bread Whole Wheat              $2.49
      Eggs Large Dozen               $4.29
      Bananas (2.5 lbs)              $1.87
      
      Subtotal:                     $12.64
      Tax:                           $1.01
      Total:                        $13.65
      
      Payment Method: Credit Card
      Card: ****1234
      
      Thank you for shopping with us!`,
            `RESTAURANT RECEIPT
      
      The Gourmet Bistro
      321 Culinary Avenue
      Foodie City, FC 67890
      
      Server: Sarah M.
      Table: 12
      Date: ${new Date().toLocaleDateString()}
      
      Caesar Salad                   $12.95
      Grilled Salmon                 $28.50
      House Wine (Glass)              $8.00
      Chocolate Cake                 $7.95
      
      Subtotal:                     $57.40
      Tax (7.5%):                    $4.31
      Total:                        $61.71
      
      Tip: $12.34
      Final Total: $74.05`
        ],
        contract: [
            `SERVICE AGREEMENT
      
      This Service Agreement ("Agreement") is entered into on ${new Date().toLocaleDateString()}
      between TechCorp Solutions ("Provider") and Business Enterprises LLC ("Client").
      
      1. SCOPE OF SERVICES
      Provider agrees to deliver software development services including:
      - Web application development
      - Database design and implementation  
      - Quality assurance testing
      - Technical documentation
      
      2. TERM
      This agreement shall commence on ${new Date().toLocaleDateString()} and continue
      for a period of twelve (12) months, unless terminated earlier.
      
      3. COMPENSATION
      Client agrees to pay Provider $75,000 for the services described herein,
      payable in monthly installments of $6,250.
      
      4. DELIVERABLES
      Provider shall deliver all work products by ${new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toLocaleDateString()}.
      
      IN WITNESS WHEREOF, the parties have executed this Agreement.
      
      Provider: _________________    Client: _________________
      Date: ___________             Date: ___________`,
            `EMPLOYMENT CONTRACT
      
      AGREEMENT between DataTech Inc. ("Company") and John Smith ("Employee")
      
      Position: Senior Software Engineer
      Start Date: ${new Date().toLocaleDateString()}
      Salary: $95,000 annually
      
      TERMS AND CONDITIONS:
      
      1. Employment is at-will and may be terminated by either party
      2. Employee agrees to maintain confidentiality of proprietary information
      3. Standard benefits package includes health insurance and 401(k)
      4. Two weeks paid vacation annually
      
      This contract is governed by the laws of California.
      
      Company Representative: ________________
      Employee Signature: ________________
      Date: ${new Date().toLocaleDateString()}`
        ]
    };
    const typeTemplates = templates[documentType];
    return typeTemplates[Math.floor(Math.random() * typeTemplates.length)];
}
//# sourceMappingURL=ocrSimulation.js.map