// Prosty model w pamieci RAM - bez bazy danych, zgodnie z lekcjami SPEC.
const photos = [];

// (2) Startowa lista tagow na potrzeby Tags API.
const tags = [
  { name: "#newmusic", popularity: 86 },
  { name: "#music", popularity: 555 },
  { name: "#hiphop", popularity: 749 },
  { name: "#rap", popularity: 918 },
  { name: "#artist", popularity: 700 },
  { name: "#producer", popularity: 800 },
  { name: "#rapper", popularity: 650 },
  { name: "#musician", popularity: 770 },
  { name: "#spotify", popularity: 810 },
  { name: "#singer", popularity: 13 },
  { name: "#love", popularity: 750 },
  { name: "#soundcloud", popularity: 700 },
  { name: "#beats", popularity: 819 },
];

const audios = [];
const users = [];
const blacklistedTokens = [];

// Jeden wspolny obiekt eksportowany do kontrolerow.
const model=  {
  photos,
  tags,
  audios,
  users,
  blacklistedTokens,
};

export default model;
