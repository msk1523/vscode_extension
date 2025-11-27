import * as vscode from "vscode";
import { Collection, Environment } from "../types/collection.types";
import { HttpRequest } from "../types/request.types";

export class StorageService {
    private context: vscode.ExtensionContext;
    private static readonly COLLECTIONS_KEY = "sparrow.collections";
    private static readonly ENVIRONMENTS_KEY = "sparrow.environments";
    private static readonly ACTIVE_ENV_KEY = "sparrow.activeEnvironment";

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    // Collection methods
    async saveCollections(collections: Collection[]): Promise<void> {
        await this.context.globalState.update(StorageService.COLLECTIONS_KEY, collections);
    }

    async loadCollections(): Promise<Collection[]> {
        return this.context.globalState.get<Collection[]>(StorageService.COLLECTIONS_KEY, []);
    }

    async addCollection(collection: Collection): Promise<void> {
        const collections = await this.loadCollections();
        collections.push(collection);
        await this.saveCollections(collections);
    }

    async updateCollection(collectionId: string, updatedCollection: Collection): Promise<void> {
        const collections = await this.loadCollections();
        const index = collections.findIndex((c) => c.id === collectionId);
        if (index !== -1) {
            collections[index] = updatedCollection;
            await this.saveCollections(collections);
        }
    }

    async deleteCollection(collectionId: string): Promise<void> {
        const collections = await this.loadCollections();
        const filtered = collections.filter((c) => c.id !== collectionId);
        await this.saveCollections(filtered);
    }

    async getCollection(collectionId: string): Promise<Collection | undefined> {
        const collections = await this.loadCollections();
        return collections.find((c) => c.id === collectionId);
    }

    // Request methods
    async addRequestToCollection(
        collectionId: string,
        request: HttpRequest,
        folderId?: string
    ): Promise<void> {
        const collections = await this.loadCollections();
        const collection = collections.find((c) => c.id === collectionId);

        if (!collection) {
            throw new Error("Collection not found");
        }

        if (folderId) {
            const folder = this.findFolder(collection.folders, folderId);
            if (folder) {
                folder.requests.push(request);
            }
        } else {
            collection.requests.push(request);
        }

        await this.saveCollections(collections);
    }

    async updateRequest(
        collectionId: string,
        requestId: string,
        updatedRequest: HttpRequest
    ): Promise<void> {
        const collections = await this.loadCollections();
        const collection = collections.find((c) => c.id === collectionId);

        if (!collection) {
            throw new Error("Collection not found");
        }

        // Search in collection root
        let requestIndex = collection.requests.findIndex((r) => r.id === requestId);
        if (requestIndex !== -1) {
            collection.requests[requestIndex] = updatedRequest;
            await this.saveCollections(collections);
            return;
        }

        // Search in folders
        const found = this.updateRequestInFolders(collection.folders, requestId, updatedRequest);
        if (found) {
            await this.saveCollections(collections);
        }
    }

    async deleteRequest(collectionId: string, requestId: string): Promise<void> {
        const collections = await this.loadCollections();
        const collection = collections.find((c) => c.id === collectionId);

        if (!collection) {
            throw new Error("Collection not found");
        }

        // Remove from collection root
        collection.requests = collection.requests.filter((r) => r.id !== requestId);

        // Remove from folders
        this.deleteRequestFromFolders(collection.folders, requestId);

        await this.saveCollections(collections);
    }

    // Environment methods
    async saveEnvironments(environments: Environment[]): Promise<void> {
        await this.context.globalState.update(StorageService.ENVIRONMENTS_KEY, environments);
    }

    async loadEnvironments(): Promise<Environment[]> {
        return this.context.globalState.get<Environment[]>(StorageService.ENVIRONMENTS_KEY, []);
    }

    async addEnvironment(environment: Environment): Promise<void> {
        const environments = await this.loadEnvironments();
        environments.push(environment);
        await this.saveEnvironments(environments);
    }

    async updateEnvironment(envId: string, updatedEnv: Environment): Promise<void> {
        const environments = await this.loadEnvironments();
        const index = environments.findIndex((e) => e.id === envId);
        if (index !== -1) {
            environments[index] = updatedEnv;
            await this.saveEnvironments(environments);
        }
    }

    async deleteEnvironment(envId: string): Promise<void> {
        const environments = await this.loadEnvironments();
        const filtered = environments.filter((e) => e.id !== envId);
        await this.saveEnvironments(filtered);
    }

    async getActiveEnvironment(): Promise<Environment | undefined> {
        const activeId = this.context.globalState.get<string>(StorageService.ACTIVE_ENV_KEY);
        if (!activeId) {
            return undefined;
        }
        const environments = await this.loadEnvironments();
        return environments.find((e) => e.id === activeId);
    }

    async setActiveEnvironment(envId: string | undefined): Promise<void> {
        await this.context.globalState.update(StorageService.ACTIVE_ENV_KEY, envId);

        // Update isActive flag on all environments
        const environments = await this.loadEnvironments();
        environments.forEach((env) => {
            env.isActive = env.id === envId;
        });
        await this.saveEnvironments(environments);
    }

    // Helper methods
    private findFolder(folders: any[], folderId: string): any {
        for (const folder of folders) {
            if (folder.id === folderId) {
                return folder;
            }
            if (folder.folders && folder.folders.length > 0) {
                const found = this.findFolder(folder.folders, folderId);
                if (found) {
                    return found;
                }
            }
        }
        return null;
    }

    private updateRequestInFolders(
        folders: any[],
        requestId: string,
        updatedRequest: HttpRequest
    ): boolean {
        for (const folder of folders) {
            const requestIndex = folder.requests.findIndex((r: HttpRequest) => r.id === requestId);
            if (requestIndex !== -1) {
                folder.requests[requestIndex] = updatedRequest;
                return true;
            }
            if (folder.folders && folder.folders.length > 0) {
                const found = this.updateRequestInFolders(folder.folders, requestId, updatedRequest);
                if (found) {
                    return true;
                }
            }
        }
        return false;
    }

    private deleteRequestFromFolders(folders: any[], requestId: string): void {
        for (const folder of folders) {
            folder.requests = folder.requests.filter((r: HttpRequest) => r.id !== requestId);
            if (folder.folders && folder.folders.length > 0) {
                this.deleteRequestFromFolders(folder.folders, requestId);
            }
        }
    }
}
