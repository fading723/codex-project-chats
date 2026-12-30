"use strict";

// Loaded only by the isolated extension host.
exports.activate = async context => {
    const vscode = require("vscode");
    await vscode.commands.executeCommand("setContext", "chatgpt.doesNotSupportSecondarySidebar", true);
    const api = {};
    context.subscriptions.push(vscode.window.registerUriHandler({
        handleUri(uri) { api.sidebarRoute = uri.path; }
    }));
    for (const id of ["chatgpt.sidebarView", "chatgpt.sidebarSecondaryView"]) {
        context.subscriptions.push(vscode.window.registerWebviewViewProvider(id, {
            resolveWebviewView(view) {
                api[id] = view;
                view.webview.html = "<p>Codex test chat</p>";
            }
        }));
    }
    context.subscriptions.push(vscode.window.registerCustomEditorProvider("chatgpt.conversationEditor", {
        openCustomDocument: uri => ({ uri, dispose() {} }),
        resolveCustomEditor(document) {
            api.opened = document.uri.toString();
        }
    }));
    return api;
};
