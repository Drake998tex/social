import model from "../models/model.js";

// (1) Tworzy podstawowy obiekt zdjecia po uploadzie.
function createPhotoRecord({ id, album, originalName, url, timestamp }) {
  const photo = {
    id,
    album,
    originalName,
    url,
    lastChange: "original",
    history: [
      {
        status: "original",
        timestamp,
      },
    ],
  };

  return photo;
}

// (4) Tworzy obiekt audio podobny do zdjecia, ale z danymi ID3.
function createAudioRecord({ id, album, originalName, url, timestamp, audioTags, hasCover, absolutePath }) {
  const audio = {
    id,
    album,
    originalName,
    url,
    lastChange: "original",
    history: [
      {
        status: "original",
        timestamp,
      },
    ],
    tags: [],
    audioTags,
    hasCover,
  };

  Object.defineProperty(audio, "absolutePath", {
    value: absolutePath,
    enumerable: false,
    writable: true,
  });

  return audio;
}

// (1/4) Proste dodawanie obiektow do tablic w modelu.
function addPhoto(photo) {
  model.photos.push(photo);
  return photo;
}

function addAudio(audio) {
  model.audios.push(audio);
  return audio;
}

// (1/4) Pobieranie list zapisanych plikow.
function getAllPhotos() {
  return model.photos;
}

function getAllAudios() {
  return model.audios;
}

// (1/4) Szukanie jednego obiektu po id z URL-a.
function getPhotoById(id) {
  return model.photos.find((photo) => String(photo.id) === String(id));
}

function getAudioById(id) {
  return model.audios.find((audio) => String(audio.id) === String(id));
}

// (1/3) Dopisuje zmiane do historii zdjecia albo filtra.
function updatePhotoHistory(id, status, url) {
  const photo = getPhotoById(id);

  if (!photo) {
    return null;
  }

  const historyElement = {
    status,
    timestamp: Date.now(),
  };

  if (url) {
    historyElement.url = url;
  }

  photo.lastChange = status;
  photo.history.push(historyElement);

  return photo;
}

// (2) Dodaje jeden tag do konkretnego zdjecia.
function addPhotoTag(id, tagName) {
  const photo = getPhotoById(id);

  if (!photo) {
    return null;
  }

  if (!photo.tags) {
    photo.tags = [];
  }

  const exists = photo.tags.some((tag) => tag.name === tagName);

  if (!exists) {
    photo.tags.push({
      name: tagName,
      popularity: photo.tags.length,
    });
  }

  return photo;
}

// (2) Dodaje wiele tagow do konkretnego zdjecia.
function addPhotoTags(id, tagNames) {
  const photo = getPhotoById(id);

  if (!photo || !Array.isArray(tagNames)) {
    return null;
  }

  tagNames.forEach((tagName) => {
    if (typeof tagName === "string") {
      addPhotoTag(id, tagName);
    }
  });

  return photo;
}

// (2) Zwraca same tagi przypisane do zdjecia.
function getPhotoTags(id) {
  const photo = getPhotoById(id);

  if (!photo) {
    return null;
  }

  return photo.tags || [];
}

// (3) Szuka URL-a wersji zdjecia po uzytym filtrze.
function getPhotoFilteredUrl(id, filterName) {
  const photo = getPhotoById(id);

  if (!photo || !Array.isArray(photo.history)) {
    return null;
  }

  const filtered = [...photo.history]
    .reverse()
    .find((item) => item.status === filterName && item.url);

  if (!filtered) {
    return null;
  }

  return filtered.url;
}

// (1) Usuwa obiekt zdjecia z tablicy model.photos.
function deletePhoto(id) {
  const index = model.photos.findIndex((photo) => String(photo.id) === String(id));

  if (index === -1) {
    return null;
  }

  const removed = model.photos.splice(index, 1);
  return removed[0];
}

export default {
  createPhotoRecord,
  createAudioRecord,
  addPhoto,
  addAudio,
  getAllPhotos,
  getAllAudios,
  getPhotoById,
  getAudioById,
  updatePhotoHistory,
  addPhotoTag,
  addPhotoTags,
  getPhotoTags,
  getPhotoFilteredUrl,
  deletePhoto,
};
