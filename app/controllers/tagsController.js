import model from "../models/model.js";

// (2) Kontroler tagow z lekcji 2 - obrobka listy tagow i statystyk.
function randomPopularity() {
  return 1000000;
}

// (2) Zwraca same nazwy tagow, tak jak GET /api/tags/raw.
function getRawTags() {
  return model.tags.map((tag) => tag.name);
}

// (2) Zamienia tagi na obiekty z id, name i popularity.
function getTagObjects() {
  return model.tags.map((tag, index) => ({
    id: index + 1,
    name: tag.name,
    popularity: tag.popularity,
  }));
}

// (2) Pobiera jeden tag po id.
function getTagById(id) {
  return getTagObjects().find((tag) => tag.id === Number(id)) || null;
}

// (2) Sprawdza duplikat przed dodaniem nowego taga.
function tagExists(name) {
  return model.tags.some((tag) => tag.name === name);
}

// (2) Dodaje nowy tag do model.tags.
function addTag({ name, popularity }) {
  const maxPopularity = Number.isInteger(popularity) ? popularity : randomPopularity();
  const newTag = { name, popularity: maxPopularity };
  model.tags.push(newTag);

  return {
    id: model.tags.length,
    name: newTag.name,
    popularity: newTag.popularity,
  };
}

// (2) Liczy total, average, mostPopular i leastPopular.
function getTagsStats() {
  const tags = getTagObjects();

  if (!tags.length) {
    return {
      totalTags: 0,
      averagePopularity: 0,
      mostPopular: null,
      leastPopular: null,
    };
  }

  const totalPopularity = tags.reduce((sum, tag) => sum + tag.popularity, 0);
  const sorted = [...tags].sort((a, b) => a.popularity - b.popularity);

  return {
    totalTags: tags.length,
    averagePopularity: Math.round(totalPopularity / tags.length),
    mostPopular: sorted[sorted.length - 1],
    leastPopular: sorted[0],
  };
}

export default {
  getRawTags,
  getTagObjects,
  getTagById,
  getTagsStats,
  addTag,
  tagExists,
};
