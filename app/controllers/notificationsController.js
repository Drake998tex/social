import userController from "./userController.js";

let clients = [];

// Tworzy blad z kodem HTTP dla routera notyfikacji.
function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Czas dodawany do komunikatu, zeby w przegladarce bylo widac kiedy przyszedl.
function getCurrentTime() {
  return new Date().toLocaleTimeString("pl-PL", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// SSE wymaga formatu data: ... oraz podwojnego entera na koncu.
function sendEvent(client, payload) {
  if (client && client.writable) {
    client.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

// Token z query string zamieniamy na zwykly Authorization header.
function getUserFromToken(token) {
  if (!token) {
    throw createError("token required", 401);
  }

  const fakeReq = {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };

  return userController.getAuthorizedUser(fakeReq).user;
}

// (7) GET /api/notifications/subscribe?token=...
function subscribe(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const token = requestUrl.searchParams.get("token");
  const user = getUserFromToken(token);

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  // Padding odblokowuje bufor przegladarki przy pierwszej wiadomosci.
  res.write(`:${" ".repeat(1024)}\n\n`);

  res.userEmail = user.email;
  clients.push(res);

  sendEvent(res, {
    status: "connected",
    message: "Ustanowiono bezpieczny kanal powiadomien SocialApp",
    user: user.email,
  });

  req.on("close", () => {
    clients = clients.filter((client) => client !== res);
  });
}

// (7) POST /api/notifications/send - unicast do jednego usera po emailu.
function sendToUser(data) {
  if (!data.to || !data.msg) {
    throw createError("to and msg are required", 400);
  }

  const target = clients.find((client) => client.userEmail === data.to);

  if (!target || !target.writable) {
    throw createError(`user ${data.to} is not connected`, 404);
  }

  sendEvent(target, {
    type: "NOTIFICATION",
    timestamp: getCurrentTime(),
    message: data.msg,
  });

  return {
    status: "success",
    detail: `Powiadomienie wyslane do ${data.to}`,
  };
}

// (7) POST /api/notifications/send-to-all - broadcast do wszystkich kart.
function sendToAll(message) {
  const text = typeof message === "string" ? message : message?.msg;

  if (!text) {
    throw createError("message is required", 400);
  }

  clients.forEach((client) => {
    sendEvent(client, {
      type: "BROADCAST",
      timestamp: getCurrentTime(),
      message: text,
    });
  });

  return {
    status: "success",
    detail: "Wyslano do wszystkich",
  };
}

export default {
  subscribe,
  sendToUser,
  sendToAll,
};
