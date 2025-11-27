import * as vscode from "vscode";
import { Collection, Folder } from "../types/collection.types";
import { HttpRequest } from "../types/request.types";
import { StorageService } from "../services/storageService";

export class CollectionTreeProvider implements vscode.TreeDataProvider<TreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<TreeItem | undefined | null | void> =
        new vscode.EventEmitter<TreeItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<TreeItem | undefined | null | void> =
        this._onDidChangeTreeData.event;

    constructor(private storageService: StorageService) { }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: TreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: TreeItem): Promise<TreeItem[]> {
        if (!element) {
            // Root level - show collections
            const collections = await this.storageService.loadCollections();
            return collections.map((c) => new CollectionTreeItem(c));
        }

        if (element instanceof CollectionTreeItem) {
            const items: TreeItem[] = [];

            // Add folders
            element.collection.folders.forEach((folder) => {
                items.push(new FolderTreeItem(folder, element.collection.id));
            });

            // Add requests
            element.collection.requests.forEach((request) => {
                items.push(new RequestTreeItem(request, element.collection.id));
            });

            return items;
        }

        if (element instanceof FolderTreeItem) {
            const items: TreeItem[] = [];

            // Add sub-folders
            element.folder.folders.forEach((folder) => {
                items.push(new FolderTreeItem(folder, element.collectionId, element.folder.id));
            });

            // Add requests
            element.folder.requests.forEach((request) => {
                items.push(new RequestTreeItem(request, element.collectionId, element.folder.id));
            });

            return items;
        }

        return [];
    }
}

type TreeItem = CollectionTreeItem | FolderTreeItem | RequestTreeItem;

export class CollectionTreeItem extends vscode.TreeItem {
    constructor(public collection: Collection) {
        super(collection.name, vscode.TreeItemCollapsibleState.Collapsed);
        this.contextValue = "collection";
        this.tooltip = collection.description || collection.name;
        this.iconPath = new vscode.ThemeIcon("folder-library");

        const requestCount = this.countRequests(collection);
        this.description = `${requestCount} request${requestCount !== 1 ? "s" : ""}`;
    }

    private countRequests(collection: Collection): number {
        let count = collection.requests.length;
        collection.folders.forEach((folder) => {
            count += this.countRequestsInFolder(folder);
        });
        return count;
    }

    private countRequestsInFolder(folder: Folder): number {
        let count = folder.requests.length;
        folder.folders.forEach((f) => {
            count += this.countRequestsInFolder(f);
        });
        return count;
    }
}

export class FolderTreeItem extends vscode.TreeItem {
    constructor(
        public folder: Folder,
        public collectionId: string,
        public parentFolderId?: string
    ) {
        super(folder.name, vscode.TreeItemCollapsibleState.Collapsed);
        this.contextValue = "folder";
        this.tooltip = folder.name;
        this.iconPath = new vscode.ThemeIcon("folder");

        const requestCount = this.countRequests(folder);
        this.description = `${requestCount} request${requestCount !== 1 ? "s" : ""}`;
    }

    private countRequests(folder: Folder): number {
        let count = folder.requests.length;
        folder.folders.forEach((f) => {
            count += this.countRequests(f);
        });
        return count;
    }
}

export class RequestTreeItem extends vscode.TreeItem {
    constructor(
        public request: HttpRequest,
        public collectionId: string,
        public folderId?: string
    ) {
        super(request.name, vscode.TreeItemCollapsibleState.None);
        this.contextValue = "request";
        this.tooltip = `${request.method} ${request.url}`;
        this.description = request.method;
        this.iconPath = this.getMethodIcon(request.method);

        // Make it clickable
        this.command = {
            command: "sparrow.openRequest",
            title: "Open Request",
            arguments: [this.request, this.collectionId, this.folderId],
        };
    }

    private getMethodIcon(method: string): vscode.ThemeIcon {
        const colorMap: Record<string, string> = {
            GET: "testing-passed-icon",
            POST: "testing-run-icon",
            PUT: "edit",
            DELETE: "trash",
            PATCH: "wrench",
            HEAD: "eye",
            OPTIONS: "settings-gear",
        };

        return new vscode.ThemeIcon(colorMap[method] || "symbol-method");
    }
}
