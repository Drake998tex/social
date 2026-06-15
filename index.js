import http from "http";
import "dotenv/config";

import imageRouter from "./app/routes/imageRouter.js";
import tagsRouter from "./app/routes/tagsRouter.js";
import filtersRouter from "./app/routes/filtersRouter.js";
import getImageRouter from "./app/routes/getImagesRouter.js";
import audioRouter from "./app/routes/audioRouter.js";
import userRouter from "./app/routes/userRouter.js";
import profileRouter from "./app/routes/profileRouter.js";
import notificationsRouter from "./app/routes/notificationsRouter.js";

const PORT = Number(process.env.APP_PORT) || 3000;

// Glowny helper do odpowiedzi JSON w razie braku route'a.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// (1-6) Glowny serwer - rozdziela requesty na routery z kolejnych czesci SPEC.
const server = http.createServer(async (req, res) => {
  const url = req.url;

  // dla przegladarki, zeby nie blokowala requestow z frontu/SSE
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Request-Method", "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "OPTIONS, GET, POST, PATCH, PUT, DELETE");
  res.setHeader("Access-Control-Allow-Headers", "*, Authorization");

  // czasem przegladarka najpierw pyta OPTIONS, czy moze wyslac prawdziwy request
  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // (1/2) Zdjecia i tagowanie zdjec.
  if (url.startsWith("/api/photos")) {
    await imageRouter(req, res);
    return;
  }

  // (2) Slownik tagow.
  if (url.startsWith("/api/tags")) {
    await tagsRouter(req, res);
    return;
  }

  // (3) Filtry sharp i metadata obrazka.
  if (url.startsWith("/api/filters")) {
    await filtersRouter(req, res);
    return;
  }

  // (3) Pobieranie plikow obrazkow, nie JSON-a.
  if (url.startsWith("/api/getimage")) {
    await getImageRouter(req, res);
    return;
  }

  // (4) Upload mp3, ID3, streaming i cover.
  if (url.startsWith("/api/audios")) {
    await audioRouter(req, res);
    return;
  }

  // (5) Rejestracja, logowanie, JWT i dane usera.
  if (url.startsWith("/api/user")) {
    await userRouter(req, res);
    return;
  }

  if (url.startsWith("/api/profile")) {
    await profileRouter(req, res);
    return;
  }
  if (url.startsWith("/api/notifications")) {
    await notificationsRouter(req, res);
    return;
  }

  // Jesli nic nie pasuje, zwracamy zwykle 404.
  sendJson(res, 404, { message: "route not found" });
});

server.listen(PORT, () => console.log(`listen on ${PORT}`));
