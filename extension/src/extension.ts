import * as vscode from "vscode";
import { StorageService } from "./services/storageService";
import { RequestService } from "./services/requestService";
import { CollectionTreeProvider } from "./providers/collectionTreeProvider";
import { EnvironmentTreeProvider } from "./providers/environmentTreeProvider";
import { registerRequestCommands } from "./commands/requestCommands";
import { registerCollectionCommands } from "./commands/collectionCommands";
import { registerEnvironmentCommands } from "./commands/environmentCommands";

export function activate(context: vscode.ExtensionContext) {
    console.log('Sparrow API Client extension is now active');

    // Initialize services
    const storageService = new StorageService(context);
    const requestService = new RequestService();

    // Initialize tree view providers
    const collectionProvider = new CollectionTreeProvider(storageService);
    const environmentProvider = new EnvironmentTreeProvider(storageService);

    // Register tree views
    vscode.window.registerTreeDataProvider("sparrow-collections", collectionProvider);
    vscode.window.registerTreeDataProvider("sparrow-environments", environmentProvider);

    // Register commands
    registerRequestCommands(context, storageService, requestService, collectionProvider);
    registerCollectionCommands(context, storageService, collectionProvider);
    registerEnvironmentCommands(context, storageService, environmentProvider);

    // Show welcome message on first activation
    const hasShownWelcome = context.globalState.get("sparrow.hasShownWelcome", false);
    if (!hasShownWelcome) {
        vscode.window
            .showInformationMessage(
                "Welcome to Sparrow API Client! Start by creating a new collection or request.",
                "Create Collection",
                "New Request"
            )
            .then((selection) => {
                if (selection === "Create Collection") {
                    vscode.commands.executeCommand("sparrow.newCollection");
                } else if (selection === "New Request") {
                    vscode.commands.executeCommand("sparrow.newRequest");
                }
            });
        context.globalState.update("sparrow.hasShownWelcome", true);
    }
}

export function deactivate() {
    console.log('Sparrow API Client extension is now deactivated');
}
