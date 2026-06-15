import userController from "../controllers/userController.js";
import getRequestData from "../utils/getRequestData.js";

// Helper do odpowiedzi JSON w User API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// Czyta body requestu i zamienia tekst JSON na obiekt.
async function getJsonBody(req) {
  const body = await getRequestData(req);
  return JSON.parse(body || "{}");
}

// (5) POST /api/user/register - rejestracja i link confirm.
async function handleRegister(req, res) {
  try {
    const data = await getJsonBody(req);
    const result = await userController.register(data, req);
    sendJson(res, 201, result);
  } catch (error) {
    sendJson(res, error.statusCode || 400, {
      message: error.message || "invalid json body",
    });
  }
}

// (5) GET /api/user/confirm/:token - potwierdzenie konta.
function handleConfirm(res, token) {
  try {
    const result = userController.confirmUser(token);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 400, {
      message: error.message,
    });
  }
}

// (5) POST /api/user/login - login i token JWT.
async function handleLogin(req, res) {
  try {
    const data = await getJsonBody(req);
    const result = await userController.login(data, req);

    res.setHeader("Authorization", `Bearer ${result.token}`);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 400, {
      message: error.message || "invalid json body",
    });
  }
}

// (5) POST /api/user/auth - test autoryzacji tokenem.
function handleAuth(req, res) {
  try {
    const result = userController.auth(req);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 401, {
      message: error.message,
    });
  }
}

// (5) POST /api/user/logout - dodanie tokena na blacklist.
function handleLogout(req, res) {
  try {
    const result = userController.logout(req);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 401, {
      message: error.message,
    });
  }
}

// Router userow - tylko endpointy z czesci 5 SPEC.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const confirmMatch = pathname.match(/^\/api\/user\/confirm\/(.+)$/);

  if (req.method === "POST" && pathname === "/api/user/register") {
    await handleRegister(req, res);
    return;
  }

  if (req.method === "GET" && confirmMatch) {
    handleConfirm(res, confirmMatch[1]);
    return;
  }

  if (req.method === "POST" && pathname === "/api/user/login") {
    await handleLogin(req, res);
    return;
  }

  if (req.method === "POST" && pathname === "/api/user/auth") {
    handleAuth(req, res);
    return;
  }

  if (req.method === "POST" && pathname === "/api/user/logout") {
    handleLogout(req, res);
    return;
  }

  if (req.method === "GET" && pathname === "/api/user/blacklist") {
    sendJson(res, 200, userController.getBlacklist());
    return;
  }

  if (req.method === "GET" && pathname === "/api/user") {
    sendJson(res, 200, userController.getAllUsers());
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
