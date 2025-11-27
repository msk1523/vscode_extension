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
exports.registerCollectionCommands = registerCollectionCommands;
const vscode = __importStar(require("vscode"));
const uuid_1 = require("uuid");
function registerCollectionCommands(context, storageService, collectionProvider) {
    // New Collection
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.newCollection", async () => {
        const name = await vscode.window.showInputBox({
            prompt: "Enter collection name",
            placeHolder: "My API Collection",
        });
        if (!name) {
            return;
        }
        const description = await vscode.window.showInputBox({
            prompt: "Enter collection description (optional)",
            placeHolder: "Collection for testing APIs",
        });
        const newCollection = {
            id: (0, uuid_1.v4)(),
            name,
            description,
            requests: [],
            folders: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        await storageService.addCollection(newCollection);
        collectionProvider.refresh();
        vscode.window.showInformationMessage(`Collection "${name}" created`);
    }));
    // New Folder
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.newFolder", async (item) => {
        const name = await vscode.window.showInputBox({
            prompt: "Enter folder name",
            placeHolder: "Authentication",
        });
        if (!name) {
            return;
        }
        const collection = await storageService.getCollection(item.collection.id);
        if (!collection) {
            return;
        }
        const newFolder = {
            id: (0, uuid_1.v4)(),
            name,
            requests: [],
            folders: [],
            createdAt: new Date().toISOString(),
        };
        collection.folders.push(newFolder);
        collection.updatedAt = new Date().toISOString();
        await storageService.updateCollection(collection.id, collection);
        collectionProvider.refresh();
        vscode.window.showInformationMessage(`Folder "${name}" created`);
    }));
    // Import Collection
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.importCollection", async () => {
        const fileUri = await vscode.window.showOpenDialog({
            canSelectFiles: true,
            canSelectFolders: false,
            canSelectMany: false,
            filters: {
                JSON: ["json"],
            },
            title: "Import Collection",
        });
        if (!fileUri || fileUri.length === 0) {
            return;
        }
        try {
            const fileContent = await vscode.workspace.fs.readFile(fileUri[0]);
            const collection = JSON.parse(fileContent.toString());
            // Validate basic structure
            if (!collection.name || !collection.id) {
                throw new Error("Invalid collection format");
            }
            // Generate new IDs to avoid conflicts
            collection.id = (0, uuid_1.v4)();
            collection.createdAt = new Date().toISOString();
            collection.updatedAt = new Date().toISOString();
            await storageService.addCollection(collection);
            collectionProvider.refresh();
            vscode.window.showInformationMessage(`Collection "${collection.name}" imported`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to import collection: ${error.message}`);
        }
    }));
    // Export Collection
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.exportCollection", async (item) => {
        const collection = await storageService.getCollection(item.collection.id);
        if (!collection) {
            return;
        }
        const fileUri = await vscode.window.showSaveDialog({
            defaultUri: vscode.Uri.file(`${collection.name}.json`),
            filters: {
                JSON: ["json"],
            },
            title: "Export Collection",
        });
        if (!fileUri) {
            return;
        }
        try {
            const content = JSON.stringify(collection, null, 2);
            await vscode.workspace.fs.writeFile(fileUri, Buffer.from(content, "utf8"));
            vscode.window.showInformationMessage(`Collection exported to ${fileUri.fsPath}`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to export collection: ${error.message}`);
        }
    }));
    // Delete Collection
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.deleteCollection", async (item) => {
        const confirm = await vscode.window.showWarningMessage(`Delete collection "${item.collection.name}"? This will delete all requests and folders.`, { modal: true }, "Delete");
        if (confirm === "Delete") {
            await storageService.deleteCollection(item.collection.id);
            collectionProvider.refresh();
            vscode.window.showInformationMessage("Collection deleted");
        }
    }));
    // Refresh Collections
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.refreshCollections", () => {
        collectionProvider.refresh();
    }));
}
//# sourceMappingURL=collectionCommands.js.map