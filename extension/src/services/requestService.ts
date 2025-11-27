import axios, { AxiosRequestConfig, AxiosResponse } from "axios";
import * as vscode from "vscode";
import {
    HttpRequest,
    HttpResponse,
    RequestMethod,
    AuthType,
    KeyValuePair,
    RequestBodyType,
} from "../types/request.types";
import { Environment } from "../types/collection.types";

export class RequestService {
    /**
     * Send HTTP request and return response
     */
    async sendRequest(
        request: HttpRequest,
        environment?: Environment
    ): Promise<HttpResponse> {
        const startTime = Date.now();

        try {
            // Substitute environment variables
            const processedRequest = this.substituteEnvironmentVariables(request, environment);

            // Build axios config
            const config: AxiosRequestConfig = {
                method: processedRequest.method.toLowerCase(),
                url: processedRequest.url,
                headers: this.buildHeaders(processedRequest),
                params: this.buildQueryParams(processedRequest.queryParams),
                data: this.buildRequestBody(processedRequest),
                timeout: vscode.workspace.getConfiguration("sparrow").get("requestTimeout", 30000),
                maxRedirects: vscode.workspace
                    .getConfiguration("sparrow")
                    .get("followRedirects", true)
                    ? 5
                    : 0,
                validateStatus: () => true, // Accept all status codes
                maxContentLength: vscode.workspace
                    .getConfiguration("sparrow")
                    .get("maxResponseSize", 10485760),
            };

            // SSL validation
            const validateSSL = vscode.workspace.getConfiguration("sparrow").get("validateSSL", true);
            if (!validateSSL) {
                config.httpsAgent = new (require("https").Agent)({
                    rejectUnauthorized: false,
                });
            }

            // Send request
            const response: AxiosResponse = await axios(config);

            // Calculate metrics
            const endTime = Date.now();
            const responseTime = endTime - startTime;
            const responseSize = this.calculateResponseSize(response);

            // Build response object
            return {
                status: `${response.status} ${response.statusText}`,
                statusCode: response.status,
                headers: this.parseResponseHeaders(response.headers),
                body: this.formatResponseBody(response.data),
                time: responseTime,
                size: responseSize,
            };
        } catch (error: any) {
            const endTime = Date.now();
            const responseTime = endTime - startTime;

            // Handle errors
            if (error.response) {
                // Server responded with error status
                return {
                    status: `${error.response.status} ${error.response.statusText}`,
                    statusCode: error.response.status,
                    headers: this.parseResponseHeaders(error.response.headers),
                    body: this.formatResponseBody(error.response.data),
                    time: responseTime,
                    size: this.calculateResponseSize(error.response),
                };
            } else if (error.request) {
                // Request was made but no response received
                return {
                    status: "Error: No Response",
                    statusCode: 0,
                    headers: [],
                    body: JSON.stringify(
                        {
                            error: "No response received from server",
                            message: error.message,
                            code: error.code,
                        },
                        null,
                        2
                    ),
                    time: responseTime,
                    size: 0,
                };
            } else {
                // Error in request setup
                return {
                    status: "Error: Request Failed",
                    statusCode: 0,
                    headers: [],
                    body: JSON.stringify(
                        {
                            error: "Failed to send request",
                            message: error.message,
                        },
                        null,
                        2
                    ),
                    time: responseTime,
                    size: 0,
                };
            }
        }
    }

    /**
     * Substitute environment variables in request
     */
    private substituteEnvironmentVariables(
        request: HttpRequest,
        environment?: Environment
    ): HttpRequest {
        if (!environment) {
            return request;
        }

        const variables = environment.variables.filter((v) => v.enabled);
        const processedRequest = JSON.parse(JSON.stringify(request)); // Deep clone

        // Substitute in URL
        processedRequest.url = this.replaceVariables(processedRequest.url, variables);

        // Substitute in headers
        processedRequest.headers = processedRequest.headers.map((h: KeyValuePair) => ({
            ...h,
            key: this.replaceVariables(h.key, variables),
            value: this.replaceVariables(h.value, variables),
        }));

        // Substitute in query params
        processedRequest.queryParams = processedRequest.queryParams.map((p: KeyValuePair) => ({
            ...p,
            key: this.replaceVariables(p.key, variables),
            value: this.replaceVariables(p.value, variables),
        }));

        // Substitute in body
        if (processedRequest.body.raw) {
            processedRequest.body.raw = this.replaceVariables(processedRequest.body.raw, variables);
        }

        return processedRequest;
    }

    /**
     * Replace {{variable}} with actual values
     */
    private replaceVariables(text: string, variables: any[]): string {
        let result = text;
        variables.forEach((variable) => {
            const regex = new RegExp(`{{\\s*${variable.key}\\s*}}`, "g");
            result = result.replace(regex, variable.value);
        });
        return result;
    }

    /**
     * Build headers including authentication
     */
    private buildHeaders(request: HttpRequest): Record<string, string> {
        const headers: Record<string, string> = {};

        // Add custom headers
        request.headers
            .filter((h) => h.checked)
            .forEach((h) => {
                headers[h.key] = h.value;
            });

        // Add authentication headers
        if (request.auth.type === AuthType.BEARER && request.auth.bearerToken) {
            headers["Authorization"] = `Bearer ${request.auth.bearerToken}`;
        } else if (request.auth.type === AuthType.BASIC && request.auth.basicAuth) {
            const credentials = Buffer.from(
                `${request.auth.basicAuth.username}:${request.auth.basicAuth.password}`
            ).toString("base64");
            headers["Authorization"] = `Basic ${credentials}`;
        } else if (request.auth.type === AuthType.API_KEY && request.auth.apiKey) {
            if (request.auth.apiKey.addTo === "Header") {
                headers[request.auth.apiKey.authKey] = request.auth.apiKey.authValue;
            }
        }

        // Add content-type for body requests
        if (
            request.body.type !== RequestBodyType.NONE &&
            !headers["Content-Type"] &&
            !headers["content-type"]
        ) {
            if (request.body.type === RequestBodyType.JSON) {
                headers["Content-Type"] = "application/json";
            } else if (request.body.type === RequestBodyType.XML) {
                headers["Content-Type"] = "application/xml";
            } else if (request.body.type === RequestBodyType.URL_ENCODED) {
                headers["Content-Type"] = "application/x-www-form-urlencoded";
            } else if (request.body.type === RequestBodyType.FORM_DATA) {
                headers["Content-Type"] = "multipart/form-data";
            }
        }

        return headers;
    }

    /**
     * Build query parameters
     */
    private buildQueryParams(queryParams: KeyValuePair[]): Record<string, string> {
        const params: Record<string, string> = {};
        queryParams
            .filter((p) => p.checked)
            .forEach((p) => {
                params[p.key] = p.value;
            });

        // Add API key to query params if needed
        return params;
    }

    /**
     * Build request body
     */
    private buildRequestBody(request: HttpRequest): any {
        if (request.body.type === RequestBodyType.NONE) {
            return undefined;
        }

        if (request.body.type === RequestBodyType.JSON) {
            try {
                return JSON.parse(request.body.raw || "{}");
            } catch {
                return request.body.raw;
            }
        }

        if (request.body.type === RequestBodyType.URL_ENCODED) {
            const params = new URLSearchParams();
            request.body.urlencoded
                ?.filter((item) => item.checked)
                .forEach((item) => {
                    params.append(item.key, item.value);
                });
            return params.toString();
        }

        if (request.body.type === RequestBodyType.FORM_DATA) {
            const formData = new FormData();
            request.body.formdata
                ?.filter((item) => item.checked)
                .forEach((item) => {
                    if (item.type === "text") {
                        formData.append(item.key, item.value);
                    }
                    // File handling would require additional implementation
                });
            return formData;
        }

        return request.body.raw;
    }

    /**
     * Parse response headers
     */
    private parseResponseHeaders(headers: any): KeyValuePair[] {
        const result: KeyValuePair[] = [];
        for (const [key, value] of Object.entries(headers)) {
            result.push({
                key,
                value: String(value),
                checked: true,
            });
        }
        return result;
    }

    /**
     * Format response body
     */
    private formatResponseBody(data: any): string {
        if (typeof data === "string") {
            return data;
        }

        const prettyPrint = vscode.workspace
            .getConfiguration("sparrow")
            .get("prettyPrintResponse", true);

        if (prettyPrint) {
            try {
                return JSON.stringify(data, null, 2);
            } catch {
                return String(data);
            }
        }

        return JSON.stringify(data);
    }

    /**
     * Calculate response size in bytes
     */
    private calculateResponseSize(response: AxiosResponse): number {
        const bodySize = JSON.stringify(response.data).length;
        const headersSize = JSON.stringify(response.headers).length;
        return bodySize + headersSize;
    }
}
