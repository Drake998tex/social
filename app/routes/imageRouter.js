import jsonController from "../controllers/jsonController.js";
import fileController from "../controllers/fileController.js";
import userController from "../controllers/userController.js";
import notificationsController from "../controllers/notificationsController.js";
import getRequestData from "../utils/getRequestData.js";

// Helper do odpowiedzi JSON w Photos API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// Jesli request ma token, przypinamy akcje do zalogowanego usera.
function getOptionalUser(req) {
  if (!req.headers.authorization) {
    return null;
  }

  return userController.getAuthorizedUser(req).user;
}

// Zdjecie moze byc zwykle albo nalezec do usera, zalezy od tego czy byl token.
function addOwnerToPhoto(photo, user) {
  if (!user) {
    return;
  }

  photo.userId = user.id;
  photo.userEmail = user.email;
}

// (7/ocena) Po otagowaniu cudzego zdjecia wysylamy unicast do wlasciciela.
function notifyOwnerAfterTag(photo, user) {
  if (!photo || !user || !photo.userEmail || photo.userEmail === user.email) {
    return;
  }

  try {
    notificationsController.sendToUser({
      to: photo.userEmail,
      msg: `user o ${user.id} otagowal Twoje zdjecie`,
    });
  } catch (error) {
    // Brak otwartej karty SSE nie psuje samego tagowania zdjecia.
  }
}

// (1) POST /api/photos - upload zdjecia i zapis obiektu JSON.
async function handlePostPhotos(req, res) {
  try {
    const user = getOptionalUser(req);
    const savedFile = await fileController.saveUploadedPhoto(req);
    const id = Date.now();
    const photo = jsonController.createPhotoRecord({
      id,
      album: savedFile.album,
      originalName: savedFile.originalName,
      url: savedFile.url,
      timestamp: id,
    });

    addOwnerToPhoto(photo, user);
    jsonController.addPhoto(photo);
    sendJson(res, 201, photo);
  } catch (error) {
    sendJson(res, error.statusCode || 500, {
      message: error.message || "internal server error",
    });
  }
}

// (1) GET /api/photos - lista wszystkich zdjec.
function handleGetPhotos(res) {
  sendJson(res, 200, jsonController.getAllPhotos());
}

// (1) GET /api/photos/:id - jedno zdjecie po id.
function handleGetPhotoById(res, id) {
  const photo = jsonController.getPhotoById(id);

  if (!photo) {
    sendJson(res, 200, { message: "not found" });
    return;
  }

  sendJson(res, 200, photo);
}

// (2) GET /api/photos/tags/:id - tagi przypisane do zdjecia.
function handleGetPhotoTags(res, id) {
  const tags = jsonController.getPhotoTags(id);

  if (!tags) {
    sendJson(res, 200, { message: "not found" });
    return;
  }

  sendJson(res, 200, tags);
}

// (1) PATCH /api/photos/:id albo PATCH /api/photos - dopisanie statusu do historii.
async function handlePatchPhotoStatus(req, res, idFromUrl) {
  try {
    const body = await getRequestData(req);
    const data = JSON.parse(body || "{}");
    const id = idFromUrl || data.id;
    const status = data.status || data.lastChange;

    if (!id || !status) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    const updatedPhoto = jsonController.updatePhotoHistory(id, status);

    if (!updatedPhoto) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    sendJson(res, 200, updatedPhoto);
  } catch (error) {
    sendJson(res, 200, { message: "nothing to update" });
  }
}

// (2) PATCH /api/photos/tags - dodanie jednego taga do zdjecia.
async function handlePatchPhotoTag(req, res) {
  try {
    const user = getOptionalUser(req);
    const body = await getRequestData(req);
    const data = JSON.parse(body || "{}");

    if (!data.id || !data.tag) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    const updatedPhoto = jsonController.addPhotoTag(data.id, data.tag);

    if (!updatedPhoto) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    notifyOwnerAfterTag(updatedPhoto, user);
    sendJson(res, 200, updatedPhoto);
  } catch (error) {
    sendJson(res, 200, { message: "nothing to update" });
  }
}

// (2) PATCH /api/photos/tags/mass - dodanie tablicy tagow.
async function handlePatchPhotoTagsMass(req, res) {
  try {
    const user = getOptionalUser(req);
    const body = await getRequestData(req);
    const data = JSON.parse(body || "{}");

    if (!data.id || !Array.isArray(data.tags)) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    const updatedPhoto = jsonController.addPhotoTags(data.id, data.tags);

    if (!updatedPhoto) {
      sendJson(res, 200, { message: "nothing to update" });
      return;
    }

    notifyOwnerAfterTag(updatedPhoto, user);
    sendJson(res, 200, updatedPhoto);
  } catch (error) {
    sendJson(res, 200, { message: "nothing to update" });
  }
}

// (1) DELETE /api/photos/:id - usuniecie JSON-a i pliku z dysku.
function handleDeletePhoto(res, id) {
  const removedPhoto = jsonController.deletePhoto(id);

  if (!removedPhoto) {
    sendJson(res, 200, { message: "nothing to update" });
    return;
  }

  fileController.deletePhotoFile(removedPhoto.url);
  sendJson(res, 200, { message: `photo with id ${id} deleted` });
}

// Router zdjec - kolejnosc ma znaczenie, bo /tags musi byc przed /:id.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const photoIdMatch = pathname.match(/^\/api\/photos\/([^/]+)$/);
  const photoTagsMatch = pathname.match(/^\/api\/photos\/tags\/([^/]+)$/);

  if (req.method === "POST" && pathname === "/api/photos") {
    await handlePostPhotos(req, res);
    return;
  }

  if (req.method === "GET" && pathname === "/api/photos") {
    handleGetPhotos(res);
    return;
  }

  if (req.method === "GET" && photoTagsMatch) {
    handleGetPhotoTags(res, photoTagsMatch[1]);
    return;
  }

  if (req.method === "GET" && photoIdMatch) {
    handleGetPhotoById(res, photoIdMatch[1]);
    return;
  }

  if (req.method === "PATCH" && pathname === "/api/photos/tags/mass") {
    await handlePatchPhotoTagsMass(req, res);
    return;
  }

  if (req.method === "PATCH" && pathname === "/api/photos/tags") {
    await handlePatchPhotoTag(req, res);
    return;
  }

  if (req.method === "PATCH" && photoIdMatch) {
    await handlePatchPhotoStatus(req, res, photoIdMatch[1]);
    return;
  }

  if (req.method === "PATCH" && pathname === "/api/photos") {
    await handlePatchPhotoStatus(req, res);
    return;
  }

  if (req.method === "DELETE" && photoIdMatch) {
    handleDeletePhoto(res, photoIdMatch[1]);
    return;
  }

  sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
