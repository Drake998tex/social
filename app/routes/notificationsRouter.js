import notificationsController from "../controllers/notificationsController.js";
import getRequestData from "../utils/getRequestData.js";

// Helper do odpowiedzi JSON w Notifications API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// Body moze byc JSON-em albo zwyklym tekstem dla broadcastu.
function parseBody(body) {
  if (!body) {
    return {};
  }

  try {
    return JSON.parse(body);
  } catch (error) {
    return body.replace(/^"|"$/g, "");
  }
}

// (7) Router SSE - subscribe, unicast i broadcast.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;

  if (req.method === "GET" && pathname === "/api/notifications/subscribe") {
    try {
      notificationsController.subscribe(req, res);
    } catch (error) {
      sendJson(res, error.statusCode || 401, { message: error.message });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/notifications/send") {
    try {
      const body = await getRequestData(req);
      const data = JSON.parse(body || "{}");
      const result = notificationsController.sendToUser(data);
      sendJson(res, 200, result);
    } catch (error) {
      sendJson(res, error.statusCode || 400, {
        message: error.message || "invalid json body",
      });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/notifications/send-to-all") {
    try {
      const body = await getRequestData(req);
      const data = parseBody(body);
      const result = notificationsController.sendToAll(data);
      sendJson(res, 200, result);
    } catch (error) {
      sendJson(res, error.statusCode || 400, {
        message: error.message || "invalid body",
      });
    }
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
