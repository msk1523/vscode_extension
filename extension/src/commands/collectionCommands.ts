import * as vscode from "vscode";
import { v4 as uuidv4 } from "uuid";
import { Collection, Folder } from "../types/collection.types";
import { StorageService } from "../services/storageService";
import { CollectionTreeProvider } from "../providers/collectionTreeProvider";

export function registerCollectionCommands(
    context: vscode.ExtensionContext,
    storageService: StorageService,
    collectionProvider: CollectionTreeProvider
): void {
    // New Collection
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.newCollection", async () => {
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

            const newCollection: Collection = {
                id: uuidv4(),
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
        })
    );

    // New Folder
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.newFolder", async (item: any) => {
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

            const newFolder: Folder = {
                id: uuidv4(),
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
        })
    );

    // Import Collection
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.importCollection", async () => {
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
                const collection: Collection = JSON.parse(fileContent.toString());

                // Validate basic structure
                if (!collection.name || !collection.id) {
                    throw new Error("Invalid collection format");
                }

                // Generate new IDs to avoid conflicts
                collection.id = uuidv4();
                collection.createdAt = new Date().toISOString();
                collection.updatedAt = new Date().toISOString();

                await storageService.addCollection(collection);
                collectionProvider.refresh();
                vscode.window.showInformationMessage(`Collection "${collection.name}" imported`);
            } catch (error: any) {
                vscode.window.showErrorMessage(`Failed to import collection: ${error.message}`);
            }
        })
    );

    // Export Collection
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.exportCollection", async (item: any) => {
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
            } catch (error: any) {
                vscode.window.showErrorMessage(`Failed to export collection: ${error.message}`);
            }
        })
    );

    // Delete Collection
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.deleteCollection", async (item: any) => {
            const confirm = await vscode.window.showWarningMessage(
                `Delete collection "${item.collection.name}"? This will delete all requests and folders.`,
                { modal: true },
                "Delete"
            );

            if (confirm === "Delete") {
                await storageService.deleteCollection(item.collection.id);
                collectionProvider.refresh();
                vscode.window.showInformationMessage("Collection deleted");
            }
        })
    );

    // Refresh Collections
    context.subscriptions.push(
        vscode.commands.registerCommand("sparrow.refreshCollections", () => {
            collectionProvider.refresh();
        })
    );
}
