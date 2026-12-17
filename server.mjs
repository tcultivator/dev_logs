const dev = process.argv.includes("--dev");
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = dev ? "development" : "production";
}

const envModule = await import("@next/env");
const loadEnvConfig =
  envModule.loadEnvConfig || envModule.default.loadEnvConfig;
loadEnvConfig(process.cwd(), dev);

const { createServer } = await import("node:http");
const { timingSafeEqual } = await import("node:crypto");
const { networkInterfaces } = await import("node:os");
const { parse } = await import("node:url");
const nextModule = await import("next");
const { Server } = await import("socket.io");
const { getToken } = await import("next-auth/jwt");

const next = nextModule.default;
// Listen on all interfaces so phones/PCs on the same Wi‑Fi can connect.
const hostname = process.env.HOST || "0.0.0.0";
const port = Number(process.env.PORT || 3000);

function lanAddresses() {
  const out = [];
  for (const nets of Object.values(networkInterfaces())) {
    for (const net of nets ?? []) {
      const family = String(net.family);
      if ((family === "IPv4" || family === "4") && !net.internal) {
        out.push(net.address);
      }
    }
  }
  return out;
}
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

function cookieHeader(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.join("; ");
  return "";
}

async function userIdFromSocket(socket) {
  const secret = process.env.AUTH_SECRET;
  const cookie = cookieHeader(socket.handshake.headers.cookie);
  if (!secret || !cookie) return null;
  const req = { headers: { cookie } };
  const secureFirst = cookie.includes("__Secure-authjs.session-token");
  let token = await getToken({ req, secret, secureCookie: secureFirst });
  if (!token?.sub) {
    token = await getToken({ req, secret, secureCookie: !secureFirst });
  }
  return typeof token?.sub === "string" && token.sub ? token.sub : null;
}

await app.prepare();
const upgrade = app.getUpgradeHandler();

if (!process.env.AUTH_SECRET) {
  console.error("AUTH_SECRET is missing; live tank updates cannot sign in.");
}

let io;

function isLocal(req) {
  const remote = req.socket.remoteAddress || "";
  return (
    remote === "127.0.0.1" ||
    remote === "::1" ||
    remote === "::ffff:127.0.0.1"
  );
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function publishFeed(req, res) {
  const secret = process.env.AUTH_SECRET || "";
  const header = cookieHeader(req.headers["x-tank-secret"]);
  const provided = Buffer.from(header);
  const expected = Buffer.from(secret);
  if (
    req.method !== "POST" ||
    !isLocal(req) ||
    !secret ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    res.statusCode = 404;
    res.end();
    return;
  }
  try {
    const feed = JSON.parse(await readBody(req));
    if (feed?.event === "tank:fish") {
      const tier = Number(feed.tier);
      if (
        typeof feed.userId !== "string" ||
        !feed.userId ||
        !Number.isInteger(tier) ||
        tier < 1 ||
        tier > 30
      ) {
        res.statusCode = 400;
        res.end();
        return;
      }
      const line =
        feed.line === "legend" ||
        feed.line === "reef" ||
        feed.line === "classic"
          ? feed.line
          : "classic";
      const choice =
        feed.choice == null ? null : Number(feed.choice);
      if (
        choice != null &&
        (!Number.isInteger(choice) || choice < 1 || choice > 10)
      ) {
        res.statusCode = 400;
        res.end();
        return;
      }
      io.emit("tank:fish", {
        userId: feed.userId,
        tier,
        line,
        choice,
        name: typeof feed.name === "string" ? feed.name : "Fish",
      });
      res.statusCode = 204;
      res.end();
      return;
    }
    if (feed?.event === "tank:catch") {
      if (
        typeof feed.userId !== "string" ||
        !feed.userId ||
        typeof feed.active !== "boolean"
      ) {
        res.statusCode = 400;
        res.end();
        return;
      }
      io.emit("tank:catch", {
        userId: feed.userId,
        name: typeof feed.name === "string" && feed.name ? feed.name : "Fish",
        active: feed.active,
      });
      res.statusCode = 204;
      res.end();
      return;
    }
    if (feed?.event === "tank:notice") {
      if (
        typeof feed.id !== "string" ||
        !feed.id ||
        typeof feed.userId !== "string" ||
        !feed.userId ||
        typeof feed.name !== "string" ||
        !feed.name ||
        typeof feed.text !== "string" ||
        !feed.text ||
        feed.text.length > 140
      ) {
        res.statusCode = 400;
        res.end();
        return;
      }
      const kind =
        feed.kind === "log" || feed.kind === "export" || feed.kind === "fish"
          ? feed.kind
          : "export";
      io.emit("tank:notice", {
        id: feed.id,
        name: feed.name,
        text: feed.text,
        kind,
      });
      res.statusCode = 204;
      res.end();
      return;
    }
    if (
      !feed ||
      typeof feed.id !== "string" ||
      typeof feed.title !== "string" ||
      typeof feed.userId !== "string" ||
      typeof feed.name !== "string" ||
      typeof feed.logs !== "number"
    ) {
      res.statusCode = 400;
      res.end();
      return;
    }
    io.emit("tank:feed", {
      id: feed.id,
      title: feed.title,
      userId: feed.userId,
      name: feed.name,
      logs: feed.logs,
    });
    res.statusCode = 204;
    res.end();
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.statusCode = 400;
    res.end();
  }
}

const httpServer = createServer((req, res) => {
  const url = req.url || "/";
  if (url.startsWith("/socket.io")) return;
  if ((url.split("?")[0] || "") === "/tank-live") {
    publishFeed(req, res).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    });
    return;
  }
  handle(req, res, parse(url, true)).catch((error) => {
    console.error(error);
    res.statusCode = 500;
    res.end("internal server error");
  });
});

io = new Server(httpServer, {
  path: "/socket.io",
  destroyUpgrade: false,
  cors: { origin: true, credentials: true },
});

io.use(async (socket, nextFn) => {
  try {
    const userId = await userIdFromSocket(socket);
    if (!userId) {
      nextFn(new Error("unauthorized"));
      return;
    }
    socket.data.userId = userId;
    nextFn();
  } catch (error) {
    console.error(error);
    nextFn(new Error("unauthorized"));
  }
});

httpServer.on("upgrade", (req, socket, head) => {
  const pathname = parse(req.url || "", false).pathname || "";
  if (pathname.startsWith("/socket.io")) return;
  if (!dev) {
    socket.destroy();
    return;
  }
  upgrade(req, socket, head).catch((error) => {
    console.error(error);
    socket.destroy();
  });
});

httpServer.listen(port, hostname, () => {
  const pad = (label) => label.padEnd(14, " ");
  const lans = lanAddresses();
  console.log("");
  console.log(`- ${pad("Local:")}http://localhost:${port}`);
  if (lans.length) {
    for (const ip of lans) {
      console.log(`- ${pad("Network:")}http://${ip}:${port}`);
    }
  } else {
    console.log(`- ${pad("Network:")}unavailable (no LAN IPv4)`);
  }
  console.log("");
});
