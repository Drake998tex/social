import filtersController from "../controllers/filtersController.js";
import getRequestData from "../utils/getRequestData.js";

// Helper do odpowiedzi JSON w Filters API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// (3) GET /api/filters/metadata/:id - odczyt metadata sharp.
async function handleGetMetadata(res, id) {
  try {
    const metadata = await filtersController.getMetadata(id);
    sendJson(res, 200, metadata);
  } catch (error) {
    sendJson(res, error.statusCode || 500, {
      message: error.message || "internal server error",
    });
  }
}

// (3) PATCH /api/filters - wykonanie filtra i dopisanie historii.
async function handlePatchFilter(req, res) {
  try {
    const body = await getRequestData(req);
    const data = JSON.parse(body || "{}");
    const photo = await filtersController.patchFilter(data);
    sendJson(res, 200, photo);
  } catch (error) {
    sendJson(res, error.statusCode || 400, {
      message: error.message || "invalid json body",
    });
  }
}

// Router filtrow: metadata oraz uzycie filtra z body JSON.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const metadataMatch = pathname.match(/^\/api\/filters\/metadata\/([^/]+)$/);

  if (req.method === "GET" && metadataMatch) {
    await handleGetMetadata(res, metadataMatch[1]);
    return;
  }

  if (req.method === "PATCH" && pathname === "/api/filters") {
    await handlePatchFilter(req, res);
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
