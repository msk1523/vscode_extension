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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const storageService_1 = require("./services/storageService");
const requestService_1 = require("./services/requestService");
const collectionTreeProvider_1 = require("./providers/collectionTreeProvider");
const environmentTreeProvider_1 = require("./providers/environmentTreeProvider");
const requestCommands_1 = require("./commands/requestCommands");
const collectionCommands_1 = require("./commands/collectionCommands");
const environmentCommands_1 = require("./commands/environmentCommands");
function activate(context) {
    console.log('Sparrow API Client extension is now active');
    // Initialize services
    const storageService = new storageService_1.StorageService(context);
    const requestService = new requestService_1.RequestService();
    // Initialize tree view providers
    const collectionProvider = new collectionTreeProvider_1.CollectionTreeProvider(storageService);
    const environmentProvider = new environmentTreeProvider_1.EnvironmentTreeProvider(storageService);
    // Register tree views
    vscode.window.registerTreeDataProvider("sparrow-collections", collectionProvider);
    vscode.window.registerTreeDataProvider("sparrow-environments", environmentProvider);
    // Register commands
    (0, requestCommands_1.registerRequestCommands)(context, storageService, requestService, collectionProvider);
    (0, collectionCommands_1.registerCollectionCommands)(context, storageService, collectionProvider);
    (0, environmentCommands_1.registerEnvironmentCommands)(context, storageService, environmentProvider);
    // Show welcome message on first activation
    const hasShownWelcome = context.globalState.get("sparrow.hasShownWelcome", false);
    if (!hasShownWelcome) {
        vscode.window
            .showInformationMessage("Welcome to Sparrow API Client! Start by creating a new collection or request.", "Create Collection", "New Request")
            .then((selection) => {
            if (selection === "Create Collection") {
                vscode.commands.executeCommand("sparrow.newCollection");
            }
            else if (selection === "New Request") {
                vscode.commands.executeCommand("sparrow.newRequest");
            }
        });
        context.globalState.update("sparrow.hasShownWelcome", true);
    }
}
function deactivate() {
    console.log('Sparrow API Client extension is now deactivated');
}
//# sourceMappingURL=extension.js.map