# Sparrow API Client for VS Code

A powerful API testing tool integrated directly into Visual Studio Code. Test, debug, and manage your APIs without leaving your editor.

![Sparrow Logo](images/icon.png)

## Features

### 🚀 HTTP Request Testing
- Support for all HTTP methods: GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS
- Intuitive request builder with URL, headers, query parameters, and body configuration
- Real-time response viewing with status codes, headers, and formatted body
- Response time and size metrics

### 📁 Collection Management
- Organize requests into collections and folders
- Import/export collections as JSON
- Hierarchical folder structure for better organization
- Quick access to all your saved requests

### 🔐 Authentication Support
- Bearer Token authentication
- Basic Auth (username/password)
- API Key authentication (header or query parameter)
- No Auth option

### 🌍 Environment Variables
- Create multiple environments (Development, Staging, Production)
- Use variables in URLs, headers, and request bodies with `{{variableName}}` syntax
- Switch between environments with one click
- Enable/disable individual variables

### 💾 Request Body Types
- JSON with syntax highlighting
- XML
- Raw text
- Form Data
- URL Encoded
- Binary (coming soon)

## Installation

1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X / Cmd+Shift+X)
3. Search for "Sparrow API Client"
4. Click Install

Or install from VSIX:
```bash
code --install-extension sparrow-api-client-0.1.0.vsix
```

## Usage

### Creating Your First Request

1. Click the Sparrow icon in the Activity Bar
2. Click "New Request" or use command palette: `Sparrow: New Request`
3. Enter your API URL
4. Select HTTP method
5. Add headers, query parameters, or request body as needed
6. Click "Send"

### Managing Collections

1. Click "+ New Collection" in the Collections view
2. Give your collection a name
3. Save requests to collections for reuse
4. Organize requests into folders

### Using Environment Variables

1. Create an environment: `Sparrow: New Environment`
2. Add variables (e.g., `baseUrl`, `apiKey`)
3. Set the environment as active
4. Use variables in requests: `{{baseUrl}}/api/users`

## Keyboard Shortcuts

- `Ctrl+Shift+P` (Cmd+Shift+P on Mac) → Type "Sparrow" to see all commands
- Send Request: Click "Send" button in request panel
- Save Request: Click "Save" button in request panel

## Configuration

Access settings via `File > Preferences > Settings` and search for "Sparrow":

- `sparrow.requestTimeout`: Request timeout in milliseconds (default: 30000)
- `sparrow.followRedirects`: Follow HTTP redirects automatically (default: true)
- `sparrow.validateSSL`: Validate SSL certificates (default: true)
- `sparrow.maxResponseSize`: Maximum response size in bytes (default: 10MB)
- `sparrow.prettyPrintResponse`: Automatically format JSON/XML responses (default: true)

## Examples

### Simple GET Request
```
Method: GET
URL: https://jsonplaceholder.typicode.com/posts/1
```

### POST Request with JSON Body
```
Method: POST
URL: https://jsonplaceholder.typicode.com/posts
Headers:
  Content-Type: application/json
Body (JSON):
{
  "title": "My Post",
  "body": "This is the content",
  "userId": 1
}
```

### Using Environment Variables
```
Environment: Development
Variables:
  baseUrl = https://api.example.com
  apiKey = your-api-key-here

Request:
  URL: {{baseUrl}}/users
  Headers:
    Authorization: Bearer {{apiKey}}
```

## Importing from Postman

You can import Postman collections:

1. Export your Postman collection as JSON
2. In Sparrow, click "Import Collection"
3. Select the exported JSON file

## Tips & Tricks

- **Quick Save**: After sending a request, click "Save" to add it to a collection
- **Duplicate Requests**: Right-click any request and select "Duplicate" to create a copy
- **Environment Switching**: Keep different API keys/URLs for dev/staging/prod environments
- **Response Formatting**: JSON and XML responses are automatically formatted for readability

## Troubleshooting

### Request times out
- Increase timeout in settings: `sparrow.requestTimeout`
- Check your network connection
- Verify the API endpoint is accessible

### SSL Certificate errors
- For development/testing, you can disable SSL validation: `sparrow.validateSSL: false`
- For production, ensure your certificates are valid

### Variables not substituting
- Ensure the environment is set as active
- Check variable names match exactly (case-sensitive)
- Verify variables are enabled in the environment

## Contributing

Found a bug or have a feature request? Please open an issue on our [GitHub repository](https://github.com/sparrowapp-dev/sparrow-vscode-extension).

## License

Apache-2.0

## Credits

Inspired by the [Sparrow API Testing Platform](https://sparrowapp.dev)

---

**Enjoy testing your APIs! 🐦**
