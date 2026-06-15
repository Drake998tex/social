import fs from "fs";
import path from "path";
import jsonController from "../controllers/jsonController.js";
import fileController from "../controllers/fileController.js";

// Helper do odpowiedzi JSON przy bledach pobierania obrazka.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// Content-Type zalezy od rozszerzenia zapisanego pliku.
function getContentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".png") {
    return "image/png";
  }

  if (extension === ".webp") {
    return "image/webp";
  }

  return "image/jpeg";
}

// Wysyla prawdziwy plik obrazka, a nie JSON.
function sendImageFile(res, relativePath) {
  const absolutePath = fileController.getAbsolutePath(relativePath);

  if (!fs.existsSync(absolutePath)) {
    sendJson(res, 404, { message: "image file not found" });
    return;
  }

  res.writeHead(200, {
    "Content-Type": getContentType(absolutePath),
  });

  fs.createReadStream(absolutePath).pipe(res);
}

// (3) /api/getimage - pobieranie oryginalu albo wersji z filtrem.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const profileMatch = pathname.match(/^\/api\/getimage\/profile\/([^/]+)\/([^/]+)$/);
  const imageMatch = pathname.match(/^\/api\/getimage\/([^/]+)$/);
  const filteredMatch = pathname.match(/^\/api\/getimage\/([^/]+)\/filter\/([^/]+)$/);

  if (req.method === "GET" && profileMatch) {
    const email = decodeURIComponent(profileMatch[1]).replace(/[\\/]/g, "_");
    const fileName = path.basename(decodeURIComponent(profileMatch[2]));
    const relativePath = path.join("uploads", email, "profile", fileName);

    sendImageFile(res, relativePath);
    return;
  }

  if (req.method === "GET" && filteredMatch) {
    const photoId = filteredMatch[1];
    const filterName = filteredMatch[2];
    const filteredUrl = jsonController.getPhotoFilteredUrl(photoId, filterName);

    if (!filteredUrl) {
      sendJson(res, 404, { message: "filtered image not found" });
      return;
    }

    sendImageFile(res, filteredUrl);
    return;
  }

  if (req.method === "GET" && imageMatch) {
    const photo = jsonController.getPhotoById(imageMatch[1]);

    if (!photo) {
      sendJson(res, 404, { message: `photo with id ${imageMatch[1]} not found` });
      return;
    }

    sendImageFile(res, photo.url);
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
