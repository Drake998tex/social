import fs from "fs";
import path from "path";
import sharp from "sharp";
import jsonController from "./jsonController.js";
import fileController from "./fileController.js";

// Tworzy blad z kodem HTTP, zeby router mogl go ladnie odeslac.
function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Sprawdza, czy zdjecie ma plik na dysku i zwraca jego sciezke.
function getPhotoFile(photo) {
  const photoPath = fileController.getAbsolutePath(photo.url);

  if (!fs.existsSync(photoPath)) {
    throw createError("photo file not found", 404);
  }

  return photoPath;
}

// Buduje nazwe pliku po filtrze, np. upload-tint.jpg.
function getTargetPath(sourcePath, filterName, format) {
  const parsed = path.parse(sourcePath);
  const extension = format ? `.${format}` : parsed.ext;
  return path.join(parsed.dir, `${parsed.name}-${filterName}${extension}`);
}

// (3) Metadata sharp dla zdjecia z model.photos.
async function getMetadata(id) {
  const photo = jsonController.getPhotoById(id);

  if (!photo) {
    throw createError(`photo with id ${id} not found`, 404);
  }

  const photoPath = getPhotoFile(photo);
  return sharp(photoPath).metadata();
}

// (3) Glowna funkcja filtrow - wybiera operacje sharp po lastChange.
async function patchFilter(data) {
  const id = data.id;
  const filterName = data.lastChange || data.status;
  const photo = jsonController.getPhotoById(id);

  if (!id || !filterName) {
    throw createError("id and lastChange are required", 400);
  }

  if (!photo) {
    throw createError(`photo with id ${id} not found`, 404);
  }

  const sourcePath = getPhotoFile(photo);
  const sourceMetadata = await sharp(sourcePath).metadata();
  let image = sharp(sourcePath);
  let format = null;

  // Filtry sa takie jak w przykladach ze SPEC.
  if (filterName === "rotate") {
    image = image.rotate(Number(data.angle) || 90);
  } else if (filterName === "resize") {
    image = image.resize({
      width: Number(data.width) || 150,
      height: Number(data.height) || 97,
    });
  } else if (filterName === "reformat") {
    format = data.format || "png";
    image = image.toFormat(format);
  } else if (filterName === "crop") {
    const maxWidth = sourceMetadata.width || 200;
    const maxHeight = sourceMetadata.height || 200;
    const width = Math.min(Number(data.width) || 200, maxWidth);
    const height = Math.min(Number(data.height) || 200, maxHeight);
    const left = Math.min(Number(data.left) || 20, maxWidth - width);
    const top = Math.min(Number(data.top) || 20, maxHeight - height);

    image = image.extract({
      width,
      height,
      left: Math.max(left, 0),
      top: Math.max(top, 0),
    });
  } else if (filterName === "grayscale") {
    image = image.grayscale();
  } else if (filterName === "flip") {
    image = image.flip();
  } else if (filterName === "flop") {
    image = image.flop();
  } else if (filterName === "negate") {
    image = image.negate();
  } else if (filterName === "tint") {
    const tint = data.tint || {};
    image = image.tint({
      r: Number(data.r ?? tint.r ?? 255),
      g: Number(data.g ?? tint.g ?? 0),
      b: Number(data.b ?? tint.b ?? 0),
    });
  } else {
    throw createError(`filter ${filterName} not supported`, 400);
  }

  // Po wykonaniu filtra zapisujemy nowy plik obok oryginalu.
  const targetPath = getTargetPath(sourcePath, filterName, format);
  await image.toFile(targetPath);

  // Historia zdjecia dostaje status filtra i url do nowego pliku.
  const relativeUrl = fileController.normalizeWindowsPath(path.relative(process.cwd(), targetPath));
  return jsonController.updatePhotoHistory(id, filterName, relativeUrl);
}

export default {
  getMetadata,
  patchFilter,
};
