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
exports.RequestPanel = void 0;
const vscode = __importStar(require("vscode"));
class RequestPanel {
    constructor(panel, extensionUri, request, storageService, requestService, collectionId, folderId) {
        this.storageService = storageService;
        this.requestService = requestService;
        this._disposables = [];
        this._panel = panel;
        this._request = request;
        this._collectionId = collectionId;
        this._folderId = folderId;
        this._panel.webview.html = this._getHtmlForWebview(this._panel.webview, extensionUri);
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case "sendRequest":
                    await this.handleSendRequest(message.request);
                    break;
                case "updateRequest":
                    this._request = message.request;
                    break;
            }
        }, null, this._disposables);
        // Send initial request data to webview
        this._panel.webview.postMessage({
            command: "loadRequest",
            request: this._request,
        });
    }
    static createOrShow(extensionUri, request, storageService, requestService, collectionId, folderId) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;
        if (RequestPanel.currentPanel) {
            RequestPanel.currentPanel._panel.reveal(column);
            RequestPanel.currentPanel._request = request;
            RequestPanel.currentPanel._collectionId = collectionId;
            RequestPanel.currentPanel._folderId = folderId;
            RequestPanel.currentPanel._panel.webview.postMessage({
                command: "loadRequest",
                request: request,
            });
            return;
        }
        const panel = vscode.window.createWebviewPanel("sparrowRequest", request.name || "New Request", column || vscode.ViewColumn.One, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [extensionUri],
        });
        RequestPanel.currentPanel = new RequestPanel(panel, extensionUri, request, storageService, requestService, collectionId, folderId);
    }
    async sendRequest() {
        const environment = await this.storageService.getActiveEnvironment();
        this._panel.webview.postMessage({
            command: "requestStarted",
        });
        try {
            const response = await this.requestService.sendRequest(this._request, environment);
            this._request.response = response;
            this._panel.webview.postMessage({
                command: "requestCompleted",
                response: response,
            });
        }
        catch (error) {
            this._panel.webview.postMessage({
                command: "requestError",
                error: error.message,
            });
        }
    }
    getCurrentRequest() {
        return this._request;
    }
    async handleSendRequest(request) {
        this._request = request;
        await this.sendRequest();
    }
    dispose() {
        RequestPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }
    _getHtmlForWebview(webview, extensionUri) {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sparrow Request</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }
        
        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 0;
            height: 100vh;
            display: flex;
            flex-direction: column;
        }
        
        .request-header {
            padding: 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
            background: var(--vscode-editor-background);
        }
        
        .url-bar {
            display: flex;
            gap: 8px;
            margin-bottom: 12px;
        }
        
        select, input, button, textarea {
            font-family: var(--vscode-font-family);
            font-size: 13px;
        }
        
        select {
            padding: 6px 8px;
            background: var(--vscode-dropdown-background);
            color: var(--vscode-dropdown-foreground);
            border: 1px solid var(--vscode-dropdown-border);
            cursor: pointer;
        }
        
        input[type="text"] {
            flex: 1;
            padding: 6px 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
        }
        
        button {
            padding: 6px 16px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            cursor: pointer;
            font-weight: 500;
        }
        
        button:hover {
            background: var(--vscode-button-hoverBackground);
        }
        
        button.secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        
        .tabs {
            display: flex;
            gap: 2px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        
        .tab {
            padding: 8px 16px;
            background: transparent;
            border: none;
            cursor: pointer;
            color: var(--vscode-foreground);
            opacity: 0.7;
        }
        
        .tab.active {
            opacity: 1;
            border-bottom: 2px solid var(--vscode-focusBorder);
        }
        
        .tab-content {
            display: none;
            padding: 16px;
            overflow-y: auto;
        }
        
        .tab-content.active {
            display: block;
        }
        
        .content-area {
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        
        .key-value-table {
            width: 100%;
            border-collapse: collapse;
        }
        
        .key-value-table th {
            text-align: left;
            padding: 8px;
            background: var(--vscode-editor-background);
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        
        .key-value-table td {
            padding: 4px 8px;
        }
        
        .key-value-table input[type="text"] {
            width: 100%;
        }
        
        .key-value-table input[type="checkbox"] {
            cursor: pointer;
        }
        
        textarea {
            width: 100%;
            min-height: 200px;
            padding: 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            font-family: 'Courier New', monospace;
            resize: vertical;
        }
        
        .response-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
        
        .response-meta {
            padding: 12px 16px;
            background: var(--vscode-editor-background);
            border-bottom: 1px solid var(--vscode-panel-border);
            display: flex;
            gap: 24px;
        }
        
        .response-meta-item {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        
        .response-meta-label {
            font-size: 11px;
            opacity: 0.7;
            text-transform: uppercase;
        }
        
        .response-meta-value {
            font-weight: 600;
        }
        
        .status-success {
            color: #4CAF50;
        }
        
        .status-error {
            color: #F44336;
        }
        
        .response-body {
            flex: 1;
            overflow: auto;
            padding: 16px;
            background: var(--vscode-editor-background);
        }
        
        pre {
            margin: 0;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
        
        .loading {
            text-align: center;
            padding: 40px;
            opacity: 0.7;
        }
        
        .add-row-btn {
            margin-top: 8px;
            padding: 4px 12px;
            font-size: 12px;
        }
        
        .auth-section {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        
        .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        
        .form-group label {
            font-size: 12px;
            font-weight: 500;
        }
        
        .split-container {
            display: flex;
            flex-direction: column;
            height: 100%;
        }
        
        .request-section {
            flex: 0 0 50%;
            display: flex;
            flex-direction: column;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        
        .response-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }
    </style>
</head>
<body>
    <div class="request-header">
        <div class="url-bar">
            <select id="method">
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
                <option value="PATCH">PATCH</option>
                <option value="HEAD">HEAD</option>
                <option value="OPTIONS">OPTIONS</option>
            </select>
            <input type="text" id="url" placeholder="Enter request URL">
            <button id="sendBtn">Send</button>
            <button class="secondary" id="saveBtn">Save</button>
        </div>
    </div>
    
    <div class="split-container">
        <div class="request-section">
            <div class="tabs">
                <button class="tab active" data-tab="params">Params</button>
                <button class="tab" data-tab="auth">Authorization</button>
                <button class="tab" data-tab="headers">Headers</button>
                <button class="tab" data-tab="body">Body</button>
            </div>
            
            <div class="content-area">
                <div id="params-tab" class="tab-content active">
                    <table class="key-value-table" id="paramsTable">
                        <thead>
                            <tr>
                                <th style="width: 30px;"></th>
                                <th>Key</th>
                                <th>Value</th>
                            </tr>
                        </thead>
                        <tbody id="paramsBody"></tbody>
                    </table>
                    <button class="add-row-btn secondary" onclick="addParam()">+ Add Parameter</button>
                </div>
                
                <div id="auth-tab" class="tab-content">
                    <div class="auth-section">
                        <div class="form-group">
                            <label>Auth Type</label>
                            <select id="authType">
                                <option value="None">No Auth</option>
                                <option value="Bearer Token">Bearer Token</option>
                                <option value="Basic Auth">Basic Auth</option>
                                <option value="API Key">API Key</option>
                            </select>
                        </div>
                        <div id="authFields"></div>
                    </div>
                </div>
                
                <div id="headers-tab" class="tab-content">
                    <table class="key-value-table" id="headersTable">
                        <thead>
                            <tr>
                                <th style="width: 30px;"></th>
                                <th>Key</th>
                                <th>Value</th>
                            </tr>
                        </thead>
                        <tbody id="headersBody"></tbody>
                    </table>
                    <button class="add-row-btn secondary" onclick="addHeader()">+ Add Header</button>
                </div>
                
                <div id="body-tab" class="tab-content">
                    <div class="form-group">
                        <label>Body Type</label>
                        <select id="bodyType">
                            <option value="None">None</option>
                            <option value="JSON">JSON</option>
                            <option value="XML">XML</option>
                            <option value="Raw">Raw</option>
                            <option value="Form Data">Form Data</option>
                            <option value="URL Encoded">URL Encoded</option>
                        </select>
                    </div>
                    <div id="bodyContent" style="margin-top: 12px;">
                        <textarea id="bodyRaw" placeholder="Enter request body"></textarea>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="response-section">
            <div class="tabs">
                <button class="tab active" data-tab="response">Response</button>
                <button class="tab" data-tab="response-headers">Headers</button>
            </div>
            
            <div id="response-meta" class="response-meta" style="display: none;">
                <div class="response-meta-item">
                    <span class="response-meta-label">Status</span>
                    <span class="response-meta-value" id="responseStatus"></span>
                </div>
                <div class="response-meta-item">
                    <span class="response-meta-label">Time</span>
                    <span class="response-meta-value" id="responseTime"></span>
                </div>
                <div class="response-meta-item">
                    <span class="response-meta-label">Size</span>
                    <span class="response-meta-value" id="responseSize"></span>
                </div>
            </div>
            
            <div class="content-area">
                <div id="response-tab" class="tab-content active">
                    <div id="responseBody" class="response-body">
                        <div class="loading">Send a request to see the response</div>
                    </div>
                </div>
                
                <div id="response-headers-tab" class="tab-content">
                    <div id="responseHeaders" class="response-body">
                        <div class="loading">No response headers</div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        let currentRequest = null;

        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.dataset.tab;
                const parentTabs = tab.parentElement;
                const contentArea = parentTabs.nextElementSibling;
                
                parentTabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                contentArea.querySelectorAll('.tab-content').forEach(content => {
                    content.classList.remove('active');
                });
                contentArea.querySelector('#' + tabName + '-tab').classList.add('active');
            });
        });

        // Send request
        document.getElementById('sendBtn').addEventListener('click', () => {
            const request = collectRequestData();
            vscode.postMessage({
                command: 'sendRequest',
                request: request
            });
        });

        // Save request
        document.getElementById('saveBtn').addEventListener('click', () => {
            const request = collectRequestData();
            currentRequest = request;
            vscode.postMessage({
                command: 'updateRequest',
                request: request
            });
            vscode.postMessage({
                command: 'save'
            });
        });

        function collectRequestData() {
            const method = document.getElementById('method').value;
            const url = document.getElementById('url').value;
            
            // Collect params
            const params = [];
            document.querySelectorAll('#paramsBody tr').forEach(row => {
                const checkbox = row.querySelector('input[type="checkbox"]');
                const key = row.querySelector('.param-key').value;
                const value = row.querySelector('.param-value').value;
                if (key) {
                    params.push({ key, value, checked: checkbox.checked });
                }
            });
            
            // Collect headers
            const headers = [];
            document.querySelectorAll('#headersBody tr').forEach(row => {
                const checkbox = row.querySelector('input[type="checkbox"]');
                const key = row.querySelector('.header-key').value;
                const value = row.querySelector('.header-value').value;
                if (key) {
                    headers.push({ key, value, checked: checkbox.checked });
                }
            });
            
            // Collect auth
            const authType = document.getElementById('authType').value;
            const auth = { type: authType };
            
            if (authType === 'Bearer Token') {
                auth.bearerToken = document.getElementById('bearerToken')?.value || '';
            } else if (authType === 'Basic Auth') {
                auth.basicAuth = {
                    username: document.getElementById('basicUsername')?.value || '',
                    password: document.getElementById('basicPassword')?.value || ''
                };
            } else if (authType === 'API Key') {
                auth.apiKey = {
                    authKey: document.getElementById('apiKeyName')?.value || '',
                    authValue: document.getElementById('apiKeyValue')?.value || '',
                    addTo: document.getElementById('apiKeyAddTo')?.value || 'Header'
                };
            }
            
            // Collect body
            const bodyType = document.getElementById('bodyType').value;
            const body = { type: bodyType };
            
            if (bodyType !== 'None') {
                body.raw = document.getElementById('bodyRaw').value;
            }
            
            return {
                ...currentRequest,
                method,
                url,
                queryParams: params,
                headers,
                auth,
                body
            };
        }

        function addParam() {
            const tbody = document.getElementById('paramsBody');
            const row = tbody.insertRow();
            row.innerHTML = \`
                <td><input type="checkbox" checked></td>
                <td><input type="text" class="param-key" placeholder="Key"></td>
                <td><input type="text" class="param-value" placeholder="Value"></td>
            \`;
        }

        function addHeader() {
            const tbody = document.getElementById('headersBody');
            const row = tbody.insertRow();
            row.innerHTML = \`
                <td><input type="checkbox" checked></td>
                <td><input type="text" class="header-key" placeholder="Key"></td>
                <td><input type="text" class="header-value" placeholder="Value"></td>
            \`;
        }

        // Auth type change handler
        document.getElementById('authType').addEventListener('change', (e) => {
            const authType = e.target.value;
            const authFields = document.getElementById('authFields');
            
            if (authType === 'Bearer Token') {
                authFields.innerHTML = \`
                    <div class="form-group">
                        <label>Token</label>
                        <input type="text" id="bearerToken" placeholder="Enter bearer token">
                    </div>
                \`;
            } else if (authType === 'Basic Auth') {
                authFields.innerHTML = \`
                    <div class="form-group">
                        <label>Username</label>
                        <input type="text" id="basicUsername" placeholder="Username">
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="basicPassword" placeholder="Password">
                    </div>
                \`;
            } else if (authType === 'API Key') {
                authFields.innerHTML = \`
                    <div class="form-group">
                        <label>Key</label>
                        <input type="text" id="apiKeyName" placeholder="API Key Name">
                    </div>
                    <div class="form-group">
                        <label>Value</label>
                        <input type="text" id="apiKeyValue" placeholder="API Key Value">
                    </div>
                    <div class="form-group">
                        <label>Add to</label>
                        <select id="apiKeyAddTo">
                            <option value="Header">Header</option>
                            <option value="Query Parameter">Query Parameter</option>
                        </select>
                    </div>
                \`;
            } else {
                authFields.innerHTML = '';
            }
        });

        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            
            switch (message.command) {
                case 'loadRequest':
                    loadRequest(message.request);
                    break;
                case 'requestStarted':
                    document.getElementById('responseBody').innerHTML = '<div class="loading">Sending request...</div>';
                    break;
                case 'requestCompleted':
                    displayResponse(message.response);
                    break;
                case 'requestError':
                    document.getElementById('responseBody').innerHTML = \`<div class="loading status-error">Error: \${message.error}</div>\`;
                    break;
            }
        });

        function loadRequest(request) {
            currentRequest = request;
            
            document.getElementById('method').value = request.method || 'GET';
            document.getElementById('url').value = request.url || '';
            
            // Load params
            const paramsBody = document.getElementById('paramsBody');
            paramsBody.innerHTML = '';
            (request.queryParams || []).forEach(param => {
                const row = paramsBody.insertRow();
                row.innerHTML = \`
                    <td><input type="checkbox" \${param.checked ? 'checked' : ''}></td>
                    <td><input type="text" class="param-key" value="\${param.key}"></td>
                    <td><input type="text" class="param-value" value="\${param.value}"></td>
                \`;
            });
            
            // Load headers
            const headersBody = document.getElementById('headersBody');
            headersBody.innerHTML = '';
            (request.headers || []).forEach(header => {
                const row = headersBody.insertRow();
                row.innerHTML = \`
                    <td><input type="checkbox" \${header.checked ? 'checked' : ''}></td>
                    <td><input type="text" class="header-key" value="\${header.key}"></td>
                    <td><input type="text" class="header-value" value="\${header.value}"></td>
                \`;
            });
            
            // Load auth
            if (request.auth) {
                document.getElementById('authType').value = request.auth.type || 'None';
                document.getElementById('authType').dispatchEvent(new Event('change'));
                
                setTimeout(() => {
                    if (request.auth.type === 'Bearer Token' && request.auth.bearerToken) {
                        document.getElementById('bearerToken').value = request.auth.bearerToken;
                    } else if (request.auth.type === 'Basic Auth' && request.auth.basicAuth) {
                        document.getElementById('basicUsername').value = request.auth.basicAuth.username || '';
                        document.getElementById('basicPassword').value = request.auth.basicAuth.password || '';
                    } else if (request.auth.type === 'API Key' && request.auth.apiKey) {
                        document.getElementById('apiKeyName').value = request.auth.apiKey.authKey || '';
                        document.getElementById('apiKeyValue').value = request.auth.apiKey.authValue || '';
                        document.getElementById('apiKeyAddTo').value = request.auth.apiKey.addTo || 'Header';
                    }
                }, 50);
            }
            
            // Load body
            if (request.body) {
                document.getElementById('bodyType').value = request.body.type || 'None';
                if (request.body.raw) {
                    document.getElementById('bodyRaw').value = request.body.raw;
                }
            }
            
            // Load response if exists
            if (request.response) {
                displayResponse(request.response);
            }
        }

        function displayResponse(response) {
            document.getElementById('response-meta').style.display = 'flex';
            
            const statusClass = response.statusCode >= 200 && response.statusCode < 300 ? 'status-success' : 'status-error';
            document.getElementById('responseStatus').innerHTML = \`<span class="\${statusClass}">\${response.status}</span>\`;
            document.getElementById('responseTime').textContent = \`\${response.time}ms\`;
            document.getElementById('responseSize').textContent = formatBytes(response.size);
            
            document.getElementById('responseBody').innerHTML = \`<pre>\${escapeHtml(response.body)}</pre>\`;
            
            // Display headers
            const headersHtml = response.headers.map(h => \`<div><strong>\${h.key}:</strong> \${h.value}</div>\`).join('');
            document.getElementById('responseHeaders').innerHTML = headersHtml || '<div class="loading">No headers</div>';
        }

        function formatBytes(bytes) {
            if (bytes === 0) return '0 B';
            const k = 1024;
            const sizes = ['B', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }
    </script>
</body>
</html>`;
    }
}
exports.RequestPanel = RequestPanel;
//# sourceMappingURL=requestPanel.js.map