// Collection and environment types

import { HttpRequest } from "./request.types";

export interface Folder {
    id: string;
    name: string;
    requests: HttpRequest[];
    folders: Folder[];
    createdAt: string;
}

export interface Collection {
    id: string;
    name: string;
    description?: string;
    requests: HttpRequest[];
    folders: Folder[];
    createdAt: string;
    updatedAt: string;
}

export interface EnvironmentVariable {
    key: string;
    value: string;
    enabled: boolean;
}

export interface Environment {
    id: string;
    name: string;
    variables: EnvironmentVariable[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
