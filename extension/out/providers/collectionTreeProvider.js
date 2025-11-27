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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestTreeItem = exports.FolderTreeItem = exports.CollectionTreeItem = exports.CollectionTreeProvider = void 0;
const vscode = __importStar(require("vscode"));
class CollectionTreeProvider {
    constructor(storageService) {
        this.storageService = storageService;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren(element) {
        if (!element) {
            // Root level - show collections
            const collections = await this.storageService.loadCollections();
            return collections.map((c) => new CollectionTreeItem(c));
        }
        if (element instanceof CollectionTreeItem) {
            const items = [];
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
            const items = [];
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
exports.CollectionTreeProvider = CollectionTreeProvider;
class CollectionTreeItem extends vscode.TreeItem {
    constructor(collection) {
        super(collection.name, vscode.TreeItemCollapsibleState.Collapsed);
        this.collection = collection;
        this.contextValue = "collection";
        this.tooltip = collection.description || collection.name;
        this.iconPath = new vscode.ThemeIcon("folder-library");
        const requestCount = this.countRequests(collection);
        this.description = `${requestCount} request${requestCount !== 1 ? "s" : ""}`;
    }
    countRequests(collection) {
        let count = collection.requests.length;
        collection.folders.forEach((folder) => {
            count += this.countRequestsInFolder(folder);
        });
        return count;
    }
    countRequestsInFolder(folder) {
        let count = folder.requests.length;
        folder.folders.forEach((f) => {
            count += this.countRequestsInFolder(f);
        });
        return count;
    }
}
exports.CollectionTreeItem = CollectionTreeItem;
class FolderTreeItem extends vscode.TreeItem {
    constructor(folder, collectionId, parentFolderId) {
        super(folder.name, vscode.TreeItemCollapsibleState.Collapsed);
        this.folder = folder;
        this.collectionId = collectionId;
        this.parentFolderId = parentFolderId;
        this.contextValue = "folder";
        this.tooltip = folder.name;
        this.iconPath = new vscode.ThemeIcon("folder");
        const requestCount = this.countRequests(folder);
        this.description = `${requestCount} request${requestCount !== 1 ? "s" : ""}`;
    }
    countRequests(folder) {
        let count = folder.requests.length;
        folder.folders.forEach((f) => {
            count += this.countRequests(f);
        });
        return count;
    }
}
exports.FolderTreeItem = FolderTreeItem;
class RequestTreeItem extends vscode.TreeItem {
    constructor(request, collectionId, folderId) {
        super(request.name, vscode.TreeItemCollapsibleState.None);
        this.request = request;
        this.collectionId = collectionId;
        this.folderId = folderId;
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
    getMethodIcon(method) {
        const colorMap = {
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
exports.RequestTreeItem = RequestTreeItem;
//# sourceMappingURL=collectionTreeProvider.js.map