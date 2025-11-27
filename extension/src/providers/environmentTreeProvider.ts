import * as vscode from "vscode";
import { Environment } from "../types/collection.types";
import { StorageService } from "../services/storageService";

export class EnvironmentTreeProvider implements vscode.TreeDataProvider<EnvironmentTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<
        EnvironmentTreeItem | undefined | null | void
    > = new vscode.EventEmitter<EnvironmentTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<EnvironmentTreeItem | undefined | null | void> =
        this._onDidChangeTreeData.event;

    constructor(private storageService: StorageService) { }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: EnvironmentTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: EnvironmentTreeItem): Promise<EnvironmentTreeItem[]> {
        if (element) {
            return [];
        }

        const environments = await this.storageService.loadEnvironments();
        return environments.map((env) => new EnvironmentTreeItem(env));
    }
}

export class EnvironmentTreeItem extends vscode.TreeItem {
    constructor(public environment: Environment) {
        super(environment.name, vscode.TreeItemCollapsibleState.None);
        this.contextValue = "environment";
        this.tooltip = this.buildTooltip();
        this.description = environment.isActive ? "Active" : "";
        this.iconPath = new vscode.ThemeIcon(
            environment.isActive ? "check" : "circle-outline"
        );
    }

    private buildTooltip(): string {
        const varCount = this.environment.variables.length;
        const enabledCount = this.environment.variables.filter((v) => v.enabled).length;
        return `${this.environment.name}\n${enabledCount}/${varCount} variables enabled`;
    }
}
