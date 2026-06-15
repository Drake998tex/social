import profileController from "../controllers/profileController.js";
import getRequestData from "../utils/getRequestData.js";

// Helper do odpowiedzi JSON w Profile API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// Czyta body requestu i zamienia tekst JSON na obiekt.
async function getJsonBody(req) {
  const body = await getRequestData(req);
  return JSON.parse(body || "{}");
}

// (6) GET /api/profile - pobranie danych zalogowanego usera.
function handleGetProfile(req, res) {
  try {
    const result = profileController.getProfile(req);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 401, { message: error.message });
  }
}

// (6) PATCH /api/profile - aktualizacja wybranych danych profilu.
async function handlePatchProfile(req, res) {
  try {
    const data = await getJsonBody(req);
    const result = profileController.updateProfile(req, data);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 400, { message: error.message || "invalid json body" });
  }
}

// (6) POST /api/profile - upload zdjecia profilowego.
async function handlePostProfile(req, res) {
  try {
    const result = await profileController.uploadProfilePhoto(req);
    sendJson(res, 201, result);
  } catch (error) {
    sendJson(res, error.statusCode || 400, { message: error.message });
  }
}

// (6) POST /api/profile/logout - wylogowanie tokena.
function handleLogout(req, res) {
  try {
    const result = profileController.logout(req);
    sendJson(res, 200, result);
  } catch (error) {
    sendJson(res, error.statusCode || 401, { message: error.message });
  }
}

// Router profilu - wszystkie akcje wymagaja tokena.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;

  if (req.method === "GET" && pathname === "/api/profile") {
    handleGetProfile(req, res);
    return;
  }

  if (req.method === "PATCH" && pathname === "/api/profile") {
    await handlePatchProfile(req, res);
    return;
  }

  if (req.method === "POST" && pathname === "/api/profile") {
    await handlePostProfile(req, res);
    return;
  }

  if (req.method === "POST" && pathname === "/api/profile/logout") {
    handleLogout(req, res);
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
