import * as vscode from "vscode";
import { v4 as uuidv4 } from "uuid";
import { HttpRequest, RequestMethod, AuthType, RequestBodyType } from "../types/request.types";
import { StorageService } from "../services/storageService";
import { RequestService } from "../services/requestService";
import { CollectionTreeProvider } from "../providers/collectionTreeProvider";
import { RequestPanel } from "../webview/requestPanel";

export function registerRequestCommands(
    context: vscode.ExtensionContext,
    storageService: StorageService,
    requestService: RequestService,
    collectionProvider: CollectionTreeProvider
): void {
    // New Request
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.newRequest", async () => {
            const newRequest = createEmptyRequest();
            RequestPanel.createOrShow(context.extensionUri, newRequest, storageService, requestService);
        })
    );

    // Open Request
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "sparrow.openRequest",
            async (request: HttpRequest, collectionId: string, folderId?: string) => {
                RequestPanel.createOrShow(context.extensionUri, request, storageService, requestService, collectionId, folderId);
            }
        )
    );

    // Send Request
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.sendRequest", async () => {
            if (RequestPanel.currentPanel) {
                await RequestPanel.currentPanel.sendRequest();
            } else {
                vscode.window.showWarningMessage("No active request to send");
            }
        })
    );

    // Save Request
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.saveRequest", async () => {
            if (!RequestPanel.currentPanel) {
                vscode.window.showWarningMessage("No active request to save");
                return;
            }

            const request = RequestPanel.currentPanel.getCurrentRequest();
            const collections = await storageService.loadCollections();

            if (collections.length === 0) {
                const createCollection = await vscode.window.showInformationMessage(
                    "No collections found. Create one?",
                    "Create Collection",
                    "Cancel"
                );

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
        })
    );

    // Delete Request
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "sparrow.deleteRequest",
            async (item: any) => {
                const confirm = await vscode.window.showWarningMessage(
                    `Delete request "${item.request.name}"?`,
                    { modal: true },
                    "Delete"
                );

                if (confirm === "Delete") {
                    await storageService.deleteRequest(item.collectionId, item.request.id);
                    collectionProvider.refresh();
                    vscode.window.showInformationMessage("Request deleted");
                }
            }
        )
    );

    // Duplicate Request
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "sparrow.duplicateRequest",
            async (item: any) => {
                const duplicatedRequest: HttpRequest = {
                    ...JSON.parse(JSON.stringify(item.request)),
                    id: uuidv4(),
                    name: `${item.request.name} (Copy)`,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };

                await storageService.addRequestToCollection(
                    item.collectionId,
                    duplicatedRequest,
                    item.folderId
                );
                collectionProvider.refresh();
                vscode.window.showInformationMessage("Request duplicated");
            }
        )
    );
}

function createEmptyRequest(): HttpRequest {
    return {
        id: uuidv4(),
        name: "New Request",
        method: RequestMethod.GET,
        url: "",
        headers: [],
        queryParams: [],
        auth: {
            type: AuthType.NONE,
        },
        body: {
            type: RequestBodyType.NONE,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}
