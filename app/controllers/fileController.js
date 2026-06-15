import fs from "fs";
import path from "path";
import formidable from "formidable";

const uploadsRoot = path.join(process.cwd(), "uploads");

// Tworzy katalog, jesli jeszcze go nie ma.
function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

// wiec zapisujemy backslashe.
function normalizeWindowsPath(filePath) {
  return filePath.split(path.sep).join("\\");
}

// Zamienia sciezke z JSON-a na sciezke dyskowa.
function getAbsolutePath(relativePath) {
  return path.join(process.cwd(), relativePath);
}

// Album nie powinien tworzyc przypadkowych podkatalogow.
function clearAlbumName(album) {
  return String(album).replace(/[\\/]/g, "_");
}

// (1/4) Parsowanie multipart/form-data przez formidable.
function parseForm(req) {
  ensureDirectory(uploadsRoot);

  const form = new formidable.IncomingForm();
  form.multiples = false;
  form.uploadDir = uploadsRoot;
  form.keepExtensions = true;

  return new Promise((resolve, reject) => {
    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error);
        return;
      }

      resolve({ fields, files });
    });
  });
}

// Formidable czasem zwraca tablice, wiec bierzemy pierwsza wartosc.
function getSingleValue(value) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

// (1/4) Wspolny zapis uploadowanego pliku do katalogu uploads.
async function saveUploadedFile(req, defaultAlbum, albumRequired = true) {
  const { fields, files } = await parseForm(req);
  const fieldAlbum = getSingleValue(fields.album);
  const album = fieldAlbum || defaultAlbum;
  const uploadedFile = getSingleValue(files.file);
  const tempFilePath = uploadedFile ? uploadedFile.filepath || uploadedFile.path : null;
  const originalName = uploadedFile ? uploadedFile.originalFilename || uploadedFile.name : null;

  if ((!album && albumRequired) || !uploadedFile) {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    const error = new Error("file and album are required");
    error.statusCode = 400;
    throw error;
  }

  const safeAlbum = clearAlbumName(album || "album");
  const albumDir = path.join(uploadsRoot, safeAlbum);
  ensureDirectory(albumDir);

  const extension = path.extname(originalName || tempFilePath || "");
  const uniqueFilename = `upload_${Date.now()}_${Math.random().toString(16).slice(2)}${extension}`;
  const targetPath = path.join(albumDir, uniqueFilename);

  fs.renameSync(tempFilePath, targetPath);

  return {
    album: safeAlbum,
    originalName,
    url: normalizeWindowsPath(path.relative(process.cwd(), targetPath)),
    absolutePath: targetPath,
  };
}

// (1) Upload zdjecia z wymaganym polem album.
async function saveUploadedPhoto(req) {
  return saveUploadedFile(req, null, true);
}

// (6) Upload profilu: folder bierzemy z tokena, nie z pola album.
async function saveUploadedProfilePhoto(req, email) {
  const { files } = await parseForm(req);
  const uploadedFile = getSingleValue(files.file);
  const tempFilePath = uploadedFile ? uploadedFile.filepath || uploadedFile.path : null;
  const originalName = uploadedFile ? uploadedFile.originalFilename || uploadedFile.name : null;

  if (!uploadedFile || !tempFilePath) {
    const error = new Error("file is required");
    error.statusCode = 400;
    throw error;
  }

  const safeEmail = clearAlbumName(email);
  const profileDir = path.join(uploadsRoot, safeEmail, "profile");
  ensureDirectory(profileDir);

  return {
    originalName,
    tempFilePath,
    profileDir,
  };
}

// (1) Usuwanie pliku zdjecia po DELETE /api/photos/:id.
function deletePhotoFile(relativePath) {
  const absolutePath = getAbsolutePath(relativePath);

  if (fs.existsSync(absolutePath)) {
    fs.unlinkSync(absolutePath);
    return true;
  }

  return false;
}

export default {
  ensureDirectory,
  normalizeWindowsPath,
  getAbsolutePath,
  saveUploadedPhoto,
  saveUploadedFile,
  saveUploadedProfilePhoto,
  deletePhotoFile,
};
