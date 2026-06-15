import audioController from "../controllers/audioController.js";

// (4) Router audio - upload mp3, JSON, stream i cover.
async function routeRequest(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
  const pathname = requestUrl.pathname;
  const audioIdMatch = pathname.match(/^\/api\/audios\/([^/]+)$/);
  const streamMatch = pathname.match(/^\/api\/audios\/stream\/([^/]+)$/);
  const coverMatch = pathname.match(/^\/api\/audios\/cover\/([^/]+)$/);

  // (4) POST /api/audios - upload mp3 + odczyt ID3.
  if (req.method === "POST" && pathname === "/api/audios") {
    await audioController.handlePostAudios(req, res);
    return;
  }

  // (4) GET /api/audios - lista wszystkich plikow audio.
  if (req.method === "GET" && pathname === "/api/audios") {
    audioController.handleGetAudios(res);
    return;
  }

  // (4) GET /api/audios/:id - jeden obiekt audio.
  if (req.method === "GET" && audioIdMatch) {
    audioController.handleGetAudioById(res, audioIdMatch[1]);
    return;
  }

  // (4) GET /api/audios/stream/:id - streaming z Range.
  if (req.method === "GET" && streamMatch) {
    audioController.handleStreamAudio(req, res, streamMatch[1]);
    return;
  }

  // (4) GET /api/audios/cover/:id - binarna okladka z mp3.
  if (req.method === "GET" && coverMatch) {
    await audioController.handleGetAudioCover(req, res, coverMatch[1]);
    return;
  }

  audioController.sendJson(res, 404, { message: "route not found" });
}

export default routeRequest;
