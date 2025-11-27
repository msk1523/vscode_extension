// Request types based on Sparrow's data models

export enum RequestMethod {
    GET = "GET",
    POST = "POST",
    PUT = "PUT",
    DELETE = "DELETE",
    PATCH = "PATCH",
    HEAD = "HEAD",
    OPTIONS = "OPTIONS",
}

export enum AuthType {
    NONE = "None",
    BEARER = "Bearer Token",
    BASIC = "Basic Auth",
    API_KEY = "API Key",
}

export enum RequestBodyType {
    NONE = "None",
    JSON = "JSON",
    XML = "XML",
    FORM_DATA = "Form Data",
    URL_ENCODED = "URL Encoded",
    RAW = "Raw",
    BINARY = "Binary",
}

export enum AuthAddTo {
    HEADER = "Header",
    QUERY_PARAM = "Query Parameter",
}

export interface KeyValuePair {
    key: string;
    value: string;
    checked: boolean;
}

export interface FormDataItem extends KeyValuePair {
    type: "text" | "file";
    base?: string; // For file data
}

export interface BasicAuth {
    username: string;
    password: string;
}

export interface ApiKey {
    authKey: string;
    authValue: string;
    addTo: AuthAddTo;
}

export interface Auth {
    type: AuthType;
    bearerToken?: string;
    basicAuth?: BasicAuth;
    apiKey?: ApiKey;
}

export interface RequestBody {
    type: RequestBodyType;
    raw?: string;
    urlencoded?: KeyValuePair[];
    formdata?: FormDataItem[];
}

export interface HttpResponse {
    status: string;
    statusCode: number;
    headers: KeyValuePair[];
    body: string;
    time: number; // milliseconds
    size: number; // bytes
}

export interface HttpRequest {
    id: string;
    name: string;
    method: RequestMethod;
    url: string;
    headers: KeyValuePair[];
    queryParams: KeyValuePair[];
    auth: Auth;
    body: RequestBody;
    response?: HttpResponse;
    description?: string;
    createdAt: string;
    updatedAt: string;
}
