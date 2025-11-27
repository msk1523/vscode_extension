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
exports.registerEnvironmentCommands = registerEnvironmentCommands;
const vscode = __importStar(require("vscode"));
const uuid_1 = require("uuid");
function registerEnvironmentCommands(context, storageService, environmentProvider) {
    // New Environment
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.newEnvironment", async () => {
        const name = await vscode.window.showInputBox({
            prompt: "Enter environment name",
            placeHolder: "Development",
        });
        if (!name) {
            return;
        }
        const newEnvironment = {
            id: (0, uuid_1.v4)(),
            name,
            variables: [],
            isActive: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        await storageService.addEnvironment(newEnvironment);
        environmentProvider.refresh();
        vscode.window.showInformationMessage(`Environment "${name}" created`);
    }));
    // Switch Environment
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.switchEnvironment", async (item) => {
        await storageService.setActiveEnvironment(item.environment.id);
        environmentProvider.refresh();
        vscode.window.showInformationMessage(`Switched to "${item.environment.name}" environment`);
    }));
    // Edit Environment
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.editEnvironment", async (item) => {
        const environment = item.environment;
        // Create a webview panel for editing environment variables
        const panel = vscode.window.createWebviewPanel("sparrowEnvironmentEditor", `Edit Environment: ${environment.name}`, vscode.ViewColumn.One, {
            enableScripts: true,
        });
        panel.webview.html = getEnvironmentEditorHtml(environment);
        // Handle messages from webview
        panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case "save":
                    environment.variables = message.variables;
                    environment.updatedAt = new Date().toISOString();
                    await storageService.updateEnvironment(environment.id, environment);
                    environmentProvider.refresh();
                    vscode.window.showInformationMessage("Environment updated");
                    panel.dispose();
                    break;
                case "cancel":
                    panel.dispose();
                    break;
            }
        }, undefined, context.subscriptions);
    }));
    // Delete Environment
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.deleteEnvironment", async (item) => {
        const confirm = await vscode.window.showWarningMessage(`Delete environment "${item.environment.name}"?`, { modal: true }, "Delete");
        if (confirm === "Delete") {
            await storageService.deleteEnvironment(item.environment.id);
            environmentProvider.refresh();
            vscode.window.showInformationMessage("Environment deleted");
        }
    }));
    // Refresh Environments
    context.subscriptions.push(vscode.commands.registerCommand("sparrow.refreshEnvironments", () => {
        environmentProvider.refresh();
    }));
}
function getEnvironmentEditorHtml(environment) {
    const variablesJson = JSON.stringify(environment.variables);
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Environment</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            padding: 20px;
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
        }
        h2 {
            margin-top: 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th, td {
            padding: 8px;
            text-align: left;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        th {
            background-color: var(--vscode-editor-background);
            font-weight: 600;
        }
        input[type="text"] {
            width: 100%;
            padding: 4px 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
        }
        input[type="checkbox"] {
            cursor: pointer;
        }
        button {
            padding: 6px 14px;
            margin-right: 8px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            cursor: pointer;
        }
        button:hover {
            background: var(--vscode-button-hoverBackground);
        }
        button.secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        .actions {
            margin-top: 20px;
        }
        .add-btn {
            margin-bottom: 10px;
        }
    </style>
</head>
<body>
    <h2>Environment Variables</h2>
    <button class="add-btn" onclick="addVariable()">+ Add Variable</button>
    <table id="variablesTable">
        <thead>
            <tr>
                <th style="width: 30px;">Enabled</th>
                <th style="width: 30%;">Key</th>
                <th style="width: 50%;">Value</th>
                <th style="width: 60px;">Actions</th>
            </tr>
        </thead>
        <tbody id="variablesBody">
        </tbody>
    </table>
    <div class="actions">
        <button onclick="save()">Save</button>
        <button class="secondary" onclick="cancel()">Cancel</button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        let variables = ${variablesJson};

        function renderVariables() {
            const tbody = document.getElementById('variablesBody');
            tbody.innerHTML = '';
            
            variables.forEach((variable, index) => {
                const row = tbody.insertRow();
                row.innerHTML = \`
                    <td><input type="checkbox" \${variable.enabled ? 'checked' : ''} onchange="toggleVariable(\${index})"></td>
                    <td><input type="text" value="\${variable.key}" onchange="updateKey(\${index}, this.value)"></td>
                    <td><input type="text" value="\${variable.value}" onchange="updateValue(\${index}, this.value)"></td>
                    <td><button class="secondary" onclick="deleteVariable(\${index})">Delete</button></td>
                \`;
            });
        }

        function addVariable() {
            variables.push({ key: '', value: '', enabled: true });
            renderVariables();
        }

        function deleteVariable(index) {
            variables.splice(index, 1);
            renderVariables();
        }

        function toggleVariable(index) {
            variables[index].enabled = !variables[index].enabled;
        }

        function updateKey(index, value) {
            variables[index].key = value;
        }

        function updateValue(index, value) {
            variables[index].value = value;
        }

        function save() {
            vscode.postMessage({
                command: 'save',
                variables: variables
            });
        }

        function cancel() {
            vscode.postMessage({
                command: 'cancel'
            });
        }

        renderVariables();
    </script>
</body>
</html>`;
}
//# sourceMappingURL=environmentCommands.js.map