import fs from "fs";
import * as mm from "music-metadata";
import jsonController from "./jsonController.js";
import fileController from "./fileController.js";

// Helper do odpowiedzi JSON w Audio API.
function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

// (4) POST /api/audios - upload mp3 i odczyt ID3 przez music-metadata.
async function handlePostAudios(req, res) {
  try {
    const savedFile = await fileController.saveUploadedFile(req);
    const metadata = await mm.parseFile(savedFile.absolutePath);
    const audioTags = {
      title: metadata.common.title || null,
      artist: metadata.common.artist || null,
      duration: metadata.format.duration || null,
    };

    const hasCover = Array.isArray(metadata.common.picture) && metadata.common.picture.length > 0;
    const id = Date.now();
    const audio = jsonController.createAudioRecord({
      id,
      album: savedFile.album,
      originalName: savedFile.originalName,
      url: savedFile.url,
      timestamp: id,
      audioTags,
      hasCover,
      absolutePath: savedFile.absolutePath,
    });

    jsonController.addAudio(audio);
    sendJson(res, 200, audio);
  } catch (error) {
    sendJson(res, error.statusCode || 500, {
      message: error.message || "internal server error",
    });
  }
}

// (4) GET /api/audios - lista audio w pamieci.
function handleGetAudios(res) {
  sendJson(res, 200, jsonController.getAllAudios());
}

// (4) GET /api/audios/:id - pojedynczy obiekt audio.
function handleGetAudioById(res, id) {
  const audio = jsonController.getAudioById(id);

  if (!audio) {
    sendJson(res, 404, { message: `audio with id ${id} not found` });
    return;
  }

  sendJson(res, 200, audio);
}

// (4) GET /api/audios/stream/:id - streaming z obsluga naglowka Range.
function handleStreamAudio(req, res, id) {
  const audio = jsonController.getAudioById(id);

  if (!audio) {
    sendJson(res, 404, { message: `audio with id ${id} not found` });
    return;
  }

  const filePath = audio.absolutePath;

  if (!filePath || !fs.existsSync(filePath)) {
    sendJson(res, 404, { message: "audio file not found" });
    return;
  }

  const total = fs.statSync(filePath).size;
  const range = req.headers.range;

  if (!range) {
    res.writeHead(200, {
      "Content-Type": "audio/mpeg",
      "Content-Length": total,
    });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  const parts = range.replace(/bytes=/, "").split("-");
  const start = parseInt(parts[0], 10);
  const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
  const chunkSize = end - start + 1;

  res.writeHead(206, {
    "Content-Range": `bytes ${start}-${end}/${total}`,
    "Accept-Ranges": "bytes",
    "Content-Length": chunkSize,
    "Content-Type": "audio/mpeg",
  });

  fs.createReadStream(filePath, { start, end }).pipe(res);
}

// (4) GET /api/audios/cover/:id - zwraca okladke z ID3, jesli istnieje.
async function handleGetAudioCover(req, res, id) {
  const audio = jsonController.getAudioById(id);

  if (!audio) {
    sendJson(res, 404, { message: `audio with id ${id} not found` });
    return;
  }

  const filePath = audio.absolutePath;

  if (!filePath || !fs.existsSync(filePath)) {
    sendJson(res, 404, { message: "audio file not found" });
    return;
  }

  try {
    const metadata = await mm.parseFile(filePath);
    const picture = metadata.common.picture && metadata.common.picture[0];

    if (!picture || !picture.data) {
      sendJson(res, 404, { message: "cover not found" });
      return;
    }

    res.writeHead(200, { "Content-Type": picture.format });
    res.end(picture.data);
  } catch (error) {
    sendJson(res, 500, { message: "cannot read audio metadata" });
  }
}

export default {
  handlePostAudios,
  handleGetAudios,
  handleGetAudioById,
  handleStreamAudio,
  handleGetAudioCover,
  sendJson,
};
