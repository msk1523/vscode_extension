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
exports.registerRequestCommands = registerRequestCommands;
const vscode = __importStar(require("vscode"));
const uuid_1 = require("uuid");
const request_types_1 = require("../types/request.types");
const requestPanel_1 = require("../webview/requestPanel");
function registerRequestCommands(context, storageService, requestService, collectionProvider) {
    // New Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.newRequest", async () => {
        const newRequest = createEmptyRequest();
        requestPanel_1.RequestPanel.createOrShow(context.extensionUri, newRequest, storageService, requestService);
    }));
    // Open Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.openRequest", async (request, collectionId, folderId) => {
        requestPanel_1.RequestPanel.createOrShow(context.extensionUri, request, storageService, requestService, collectionId, folderId);
    }));
    // Send Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.sendRequest", async () => {
        if (requestPanel_1.RequestPanel.currentPanel) {
            await requestPanel_1.RequestPanel.currentPanel.sendRequest();
        }
        else {
            vscode.window.showWarningMessage("No active request to send");
        }
    }));
    // Save Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.saveRequest", async () => {
        if (!requestPanel_1.RequestPanel.currentPanel) {
            vscode.window.showWarningMessage("No active request to save");
            return;
        }
        const request = requestPanel_1.RequestPanel.currentPanel.getCurrentRequest();
        const collections = await storageService.loadCollections();
        if (collections.length === 0) {
            const createCollection = await vscode.window.showInformationMessage("No collections found. Create one?", "Create Collection", "Cancel");
            if (createCollection === "Create Collection") {
                await vscode.commands.executeCommand("sparrow.newCollection");
            }
            return;
        }
        // Select collection
        const collectionItems = collections.map((c) => ({
            label: c.name,
            description: c.description,
            id: c.id,
        }));
        const selectedCollection = await vscode.window.showQuickPick(collectionItems, {
            placeHolder: "Select a collection",
        });
        if (!selectedCollection) {
            return;
        }
        // Get request name
        const requestName = await vscode.window.showInputBox({
            prompt: "Enter request name",
            value: request.name || "New Request",
        });
        if (!requestName) {
            return;
        }
        request.name = requestName;
        request.updatedAt = new Date().toISOString();
        await storageService.addRequestToCollection(selectedCollection.id, request);
        collectionProvider.refresh();
        vscode.window.showInformationMessage(`Request "${requestName}" saved successfully`);
    }));
    // Delete Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.deleteRequest", async (item) => {
        const confirm = await vscode.window.showWarningMessage(`Delete request "${item.request.name}"?`, { modal: true }, "Delete");
        if (confirm === "Delete") {
            await storageService.deleteRequest(item.collectionId, item.request.id);
            collectionProvider.refresh();
            vscode.window.showInformationMessage("Request deleted");
        }
    }));
    // Duplicate Request
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.duplicateRequest", async (item) => {
        const duplicatedRequest = {
            ...JSON.parse(JSON.stringify(item.request)),
            id: (0, uuid_1.v4)(),
            name: `${item.request.name} (Copy)`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        await storageService.addRequestToCollection(item.collectionId, duplicatedRequest, item.folderId);
        collectionProvider.refresh();
        vscode.window.showInformationMessage("Request duplicated");
    }));
}
function createEmptyRequest() {
    return {
        id: (0, uuid_1.v4)(),
        name: "New Request",
        method: request_types_1.RequestMethod.GET,
        url: "",
        headers: [],
        queryParams: [],
        auth: {
            type: request_types_1.AuthType.NONE,
        },
        body: {
            type: request_types_1.RequestBodyType.NONE,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}
//# sourceMappingURL=requestCommands.js.map