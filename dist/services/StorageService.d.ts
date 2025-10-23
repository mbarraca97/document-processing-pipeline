import { ProcessedDocument, DocumentStatus, IStorageService } from '../types';
export declare class StorageService implements IStorageService {
    private readonly DOCUMENT_PREFIX;
    private readonly STATUS_PREFIX;
    private readonly METADATA_PREFIX;
    private readonly DOCUMENT_TTL;
    private getClient;
    store(document: ProcessedDocument): Promise<string>;
    retrieve(id: string): Promise<ProcessedDocument | null>;
    updateStatus(id: string, status: DocumentStatus): Promise<void>;
    getStatus(id: string): Promise<DocumentStatus | null>;
    exists(id: string): Promise<boolean>;
    delete(id: string): Promise<boolean>;
    listDocuments(limit?: number, offset?: number): Promise<string[]>;
}
//# sourceMappingURL=StorageService.d.ts.map