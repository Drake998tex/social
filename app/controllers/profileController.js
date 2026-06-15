import fs from "fs";
import path from "path";
import sharp from "sharp";
import fileController from "./fileController.js";
import userController from "./userController.js";

const profileFiles = [
  "profile-cropped-rounded-with-border.png",
  "profile-cropped-rounded.png",
  "profile-cropped-square-with-gradient.png",
  "profile-cropped-square-with-letters.png",
  "profile-cropped-square-with-pattern.png",
  "profile-cropped-square.png",
  "profile.png",
];

// Tworzy pelne URL-e do obrazkow profilu.
function createProfileArray(req, email) {
  const host = req.headers.host || "localhost:3000";
  const baseUrl = `http://${host}/api/getimage/profile/${email}`;

  return profileFiles.map((name) => ({
    name,
    http: `${baseUrl}/${name}`,
  }));
}

// Dane usera do profilu, token jest w naglowku.
function getProfile(req) {
  const { user } = userController.getAuthorizedUser(req);
  return user;
}

// Aktualizacja danych profilu, ale bez emaila i hasla.
function updateProfile(req, data) {
  const { user } = userController.getAuthorizedUser(req);
  const forbiddenFields = ["id", "email", "password", "confirmed", "profileArray"];

  Object.keys(data).forEach((key) => {
    if (!forbiddenFields.includes(key)) {
      user[key] = data[key];
    }
  });

  return {
    message: "profile updated",
    user,
  };
}

function getSquareData(metadata) {
  const { width, height } = metadata;
  const squareSize = Math.min(width, height);
  const left = Math.floor((width - squareSize) / 2);
  const top = Math.floor((height - squareSize) / 2);

  return {
    squareSize,
    extractOptions: {
      left,
      top,
      width: squareSize,
      height: squareSize,
    },
  };
}

function getRoundedMask(squareSize) {
  return Buffer.from(
    `<svg width="${squareSize}" height="${squareSize}">
      <rect x="0" y="0" width="${squareSize}" height="${squareSize}" rx="${squareSize / 2}" ry="${squareSize / 2}" />
    </svg>`
  );
}

function getLettersSvg(squareSize, user) {
  const fontSize = Math.floor(squareSize * 0.7);
  const firstLetter = user.name ? user.name[0].toUpperCase() : "O";
  const secondLetter = user.lastName ? user.lastName[0].toUpperCase() : "K";
  const letters = `${firstLetter}${secondLetter}`;

  return Buffer.from(
    `<svg width="${squareSize}" height="${squareSize}" viewBox="0 0 ${squareSize} ${squareSize}">
      <rect x="0" y="0" width="100%" height="100%" fill="rgba(255,0,0,0.5)" />
      <text x="50%" y="50%" alignment-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" fill="yellow">${letters}</text>
    </svg>`
  );
}

function getGradientSvg(squareSize) {
  const borderRadius = squareSize / 2;

  return Buffer.from(
    `<svg width="${squareSize}" height="${squareSize}">
      <defs>
        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#f00" />
          <stop offset="100%" stop-color="#00f" />
        </linearGradient>
      </defs>
      <circle cx="${squareSize / 2}" cy="${squareSize / 2}" r="${borderRadius - 25}" fill="none" stroke="url(#gradient)" stroke-width="50" />
    </svg>`
  );
}

function getPatternSvg(squareSize) {
  return Buffer.from(
    `<svg width="${squareSize}" height="${squareSize}">
      <defs>
        <pattern id="stripes" width="10" height="20" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="white" />
          <rect y="10" width="10" height="10" fill="black" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="${squareSize}" height="${squareSize}" fill="url(#stripes)" />
    </svg>`
  );
}

function getBorderSvg(squareSize) {
  const strokeWidth = Math.max(8, Math.floor(squareSize / 10));
  const borderRadius = squareSize / 2 - strokeWidth / 2;

  return Buffer.from(
    `<svg width="${squareSize}" height="${squareSize}">
      <rect x="0" y="0" width="100%" height="100%" fill="rgba(0,0,0,0)" />
      <circle cx="${squareSize / 2}" cy="${squareSize / 2}" r="${borderRadius}" fill="none" stroke="yellow" stroke-width="${strokeWidth}" />
    </svg>`
  );
}

// Upload profilu i wygenerowanie wszystkich wersji ze SPEC.
async function uploadProfilePhoto(req) {
  const { user } = userController.getAuthorizedUser(req);
  const savedFile = await fileController.saveUploadedProfilePhoto(req, user.email);
  const inputImagePath = savedFile.tempFilePath;
  const profileDir = savedFile.profileDir;
  const profilePath = path.join(profileDir, "profile.png");

  try {
    await sharp(inputImagePath).png().toFile(profilePath);

    const metadata = await sharp(profilePath).metadata();
    const { squareSize, extractOptions } = getSquareData(metadata);
    const roundedMask = getRoundedMask(squareSize);
    const lettersSvg = getLettersSvg(squareSize, user);
    const gradientSvg = getGradientSvg(squareSize);
    const patternSvg = getPatternSvg(squareSize);
    const borderSvg = getBorderSvg(squareSize);

    await sharp(profilePath)
      .extract(extractOptions)
      .png()
      .toFile(path.join(profileDir, "profile-cropped-square.png"));

    await sharp(profilePath)
      .extract(extractOptions)
      .composite([{ input: roundedMask, blend: "dest-in" }])
      .png()
      .toFile(path.join(profileDir, "profile-cropped-rounded.png"));

    await sharp(profilePath)
      .extract(extractOptions)
      .composite([
        { input: lettersSvg, blend: "over" },
      ])
      .png()
      .toFile(path.join(profileDir, "profile-cropped-square-with-letters.png"));

    await sharp(profilePath)
      .extract(extractOptions)
      .composite([{ input: gradientSvg, blend: "over" }])
      .png()
      .toFile(path.join(profileDir, "profile-cropped-square-with-gradient.png"));

    await sharp(profilePath)
      .extract(extractOptions)
      .composite([
        { input: patternSvg, blend: "overlay" },
      ])
      .png()
      .toFile(path.join(profileDir, "profile-cropped-square-with-pattern.png"));

    await sharp(profilePath)
      .extract(extractOptions)
      .composite([
        { input: roundedMask, blend: "dest-in" },
        { input: borderSvg, blend: "over" },
      ])
      .png()
      .toFile(path.join(profileDir, "profile-cropped-rounded-with-border.png"));

    user.profileArray = createProfileArray(req, user.email);

    return {
      message: "profile image uploaded",
      user,
    };
  } finally {
    if (fs.existsSync(inputImagePath)) {
      fs.unlinkSync(inputImagePath);
    }
  }
}

function logout(req) {
  return userController.logout(req);
}

export default {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  logout,
};
