"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
// Main entry point for the document processing pipeline
const api_1 = require("./api");
Object.defineProperty(exports, "app", { enumerable: true, get: function () { return api_1.app; } });
const PORT = process.env.PORT || 3000;
// Start the server
api_1.app.listen(PORT, () => {
    console.log(`Document Processing Pipeline server running on port ${PORT}`);
    console.log(`Health check available at: http://localhost:${PORT}/health`);
    console.log(`Upload endpoint available at: http://localhost:${PORT}/documents`);
});
__exportStar(require("./types"), exports);
__exportStar(require("./models/Document"), exports);
__exportStar(require("./utils/validation"), exports);
__exportStar(require("./utils/ocrSimulation"), exports);
//# sourceMappingURL=index.js.map