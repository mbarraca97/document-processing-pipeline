"use strict";
// Service exports - to be implemented in subsequent tasks
// This file will export all service implementations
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
exports.StorageService = exports.DocumentService = exports.ValidationService = exports.OCRService = void 0;
__exportStar(require("../types"), exports);
var OCRService_1 = require("./OCRService");
Object.defineProperty(exports, "OCRService", { enumerable: true, get: function () { return OCRService_1.OCRService; } });
var ValidationService_1 = require("./ValidationService");
Object.defineProperty(exports, "ValidationService", { enumerable: true, get: function () { return ValidationService_1.ValidationService; } });
var DocumentService_1 = require("./DocumentService");
Object.defineProperty(exports, "DocumentService", { enumerable: true, get: function () { return DocumentService_1.DocumentService; } });
var StorageService_1 = require("./StorageService");
Object.defineProperty(exports, "StorageService", { enumerable: true, get: function () { return StorageService_1.StorageService; } });
//# sourceMappingURL=index.js.map