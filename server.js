const WebSocket = require("ws");
const readline = require("readline");

const wss = new WebSocket.Server({ port: 1031, host: "0.0.0.0" });

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let clients = [];

function safeSend(ws, message) {
    try {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(message);
        }
    } catch (e) {
        console.error(`[Server] Send error: ${e.message}`);
    }
}

function broadcast(message) {
    clients.forEach(ws => safeSend(ws, message));
}

wss.on("connection", (ws) => {
    ws.isCommandBar = false;

    ws.on("message", (msg) => {
        const messageStr = msg.toString().trim();

        if (messageStr === "CMDBAR") {
            ws.isCommandBar = true;
            console.log("[Server] Command bar connected");
            return;
        }

        console.log(`[Server] Broadcasting: "${messageStr}"`);
        broadcast(messageStr);
    });

    ws.on("close", () => {
        if (ws.isCommandBar) {
            console.log("[Server] Command bar disconnected");
            return;
        }

        clients = clients.filter(c => c !== ws);

        clients.forEach((client, i) => {
            client.botIndex = i + 1;
            safeSend(client, `SETINDEX:${i + 1}`);
        });

        broadcast(`BOTCOUNT:${clients.length}`);
        console.log(`[Server] Bot disconnected. Total: ${clients.length}`);
    });

    ws.on("error", (err) => {
        console.error(`[Server] Error: ${err.message}`);
    });

    setTimeout(() => {
        if (!ws.isCommandBar) {
            const botIndex = clients.length + 1;
            ws.botIndex = botIndex;
            clients.push(ws);

            console.log(`[Server] Bot connected. Index: ${botIndex}, Total: ${clients.length}`);

            safeSend(ws, `SETINDEX:${botIndex}`);
            broadcast(`BOTCOUNT:${clients.length}`);
        }
    }, 100);
});

rl.on("line", (input) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    if (clients.length > 0) {
        console.log(`[Server] Broadcasting: "${trimmed}"`);
        broadcast(trimmed);
    } else {
        console.log("[Server] No clients connected");
    }
});

console.log("[Server] WebSocket server running on port 1031");