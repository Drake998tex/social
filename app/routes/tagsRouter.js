import tagsController from "../controllers/tagsController.js";
import getRequestData from "../utils/getRequestData.js";

// (2) Router tagow z lekcji 2 - raw, stats, lista, jeden tag i dodawanie.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// /api/tags ma tylko prace na JSON-ie, bez plikow.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const idMatch = pathname.match(/^\/api\/tags\/(\d+)$/);

  // (2) GET /api/tags/raw - pobiera surowa liste tagow jako teksty.
  if (req.method === "GET" && pathname === "/api/tags/raw") {
    sendJson(res, 200, tagsController.getRawTags());
    return;
  }

  // (2) GET /api/tags/stats - statystyki tagow.
  if (req.method === "GET" && pathname === "/api/tags/stats") {
    sendJson(res, 200, tagsController.getTagsStats());
    return;
  }

  // (2) GET /api/tags - tagi jako obiekty z id i popularity.
  if (req.method === "GET" && pathname === "/api/tags") {
    sendJson(res, 200, tagsController.getTagObjects());
    return;
  }

  // (2) GET /api/tags/:id - jeden tag po id.
  if (req.method === "GET" && idMatch) {
    const tag = tagsController.getTagById(Number(idMatch[1]));

    if (!tag) {
      sendJson(res, 200, { message: "tag not found" });
      return;
    }

    sendJson(res, 200, tag);
    return;
  }

  // (2) POST /api/tags - dodaje nowy tag do listy.
  if (req.method === "POST" && pathname === "/api/tags") {
    try {
      const body = await getRequestData(req);
      const data = JSON.parse(body || "{}");

      if (!data.name) {
        sendJson(res, 400, { message: "name is required" });
        return;
      }

      if (tagsController.tagExists(data.name)) {
        sendJson(res, 200, { message: "tag exists" });
        return;
      }

      const newTag = tagsController.addTag({ name: data.name, popularity: data.popularity });
      sendJson(res, 200, newTag);
    } catch (error) {
      sendJson(res, 400, { message: "invalid json body" });
    }
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
