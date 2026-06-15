import bcryptjs from "bcryptjs";
import jsonwebtoken from "jsonwebtoken";
import model from "../models/model.js";

const { hash, compare } = bcryptjs;
const { sign, verify, decode } = jsonwebtoken;

const JWT_SECRET = process.env.JWT_SECRET || "verysecretkey";

// Tworzy blad z kodem HTTP dla routera.
function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// (5) Pomocnicze szukanie usera po emailu albo id.
function getUserByEmail(email) {
  return model.users.find((user) => user.email === email);
}

function getUserById(id) {
  return model.users.find((user) => String(user.id) === String(id));
}

// (5) Pobiera token z naglowka Authorization.
function getTokenFromRequest(req) {
  const header = req.headers.authorization;

  if (header && header.startsWith("Bearer ")) {
    return header.split(" ")[1];
  }

  return null;
}

// (5) Czysci wygasle tokeny z blacklisty.
function cleanBlacklist() {
  const now = Date.now();

  for (let i = model.blacklistedTokens.length - 1; i >= 0; i--) {
    const item = model.blacklistedTokens[i];

    if (item.expiresAt && new Date(item.expiresAt).getTime() < now) {
      model.blacklistedTokens.splice(i, 1);
    }
  }
}

// (5) Sprawdza, czy token zostal wylogowany.
function isTokenBlacklisted(token) {
  cleanBlacklist();
  return model.blacklistedTokens.some((item) => item.token === token);
}

// (5) Weryfikuje token JWT i zwraca jego payload.
function verifyRequestToken(req) {
  const token = getTokenFromRequest(req);

  if (!token) {
    throw createError("authorization token required", 401);
  }

  if (isTokenBlacklisted(token)) {
    throw createError("token is blacklisted", 401);
  }

  try {
    return verify(token, JWT_SECRET);
  } catch (error) {
    throw createError(error.message, 401);
  }
}

// (6) Zwraca zalogowanego usera na podstawie tokena JWT.
function getAuthorizedUser(req) {
  const decoded = verifyRequestToken(req);
  const user = getUserByEmail(decoded.email);

  if (!user) {
    throw createError("user not found", 404);
  }

  return {
    decoded,
    user,
  };
}

// (5) Rejestracja: walidacja, hash hasla, zapis usera i token confirm.
async function register(data, req) {
  if (!data.name || !data.lastName || !data.email || !data.password) {
    throw createError("name, lastName, email and password are required", 400);
  }

  if (getUserByEmail(data.email)) {
    throw createError("user with this email already exists", 409);
  }

  const id = Date.now();
  const encryptedPassword = await hash(data.password, 10);
  const user = {
    id,
    name: data.name,
    lastName: data.lastName,
    email: data.email,
    confirmed: false,
    password: encryptedPassword,
  };

  model.users.push(user);

  const token = sign(
    { id: user.id, email: user.email, type: "confirm" },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

  const host = req?.headers?.host || `localhost:${process.env.APP_PORT || 3000}`;
  const confirmLink = `http://${host}/api/user/confirm/${token}`;

  return {
    message: "skopiuj link do przegladarki w celu potwierdzenia konta",
    confirmLink,
    user,
  };
}

// (5) Confirm: token z linka zmienia user.confirmed na true.
function confirmUser(token) {
  let decoded;

  try {
    decoded = verify(token, JWT_SECRET);
  } catch (error) {
    throw createError("token wygasl albo jest niepoprawny", 400);
  }

  if (decoded.type !== "confirm") {
    throw createError("wrong token type", 400);
  }

  const user = getUserById(decoded.id);

  if (!user) {
    throw createError("user not found", 404);
  }

  user.confirmed = true;

  return {
    message: "konto potwierdzone",
    user,
  };
}

// (5) Login: porownanie hasla bcrypt i wydanie tokena JWT.
async function login(data, req) {
  if (!data.email || !data.password) {
    throw createError("email and password are required", 400);
  }

  const user = getUserByEmail(data.email);

  if (!user) {
    throw createError("user not found", 404);
  }

  if (!user.confirmed) {
    throw createError("user not confirmed", 403);
  }

  const passwordOk = await compare(data.password, user.password);

  if (!passwordOk) {
    throw createError("wrong password", 401);
  }

  const token = sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "1h" }
  );

  const host = req?.headers?.host || `localhost:${process.env.APP_PORT || 3000}`;

  return {
    title: "logowanie usera",
    content: "dane poprawne",
    token,
    sse_stream_test_link: `http://${host}/api/notifications/subscribe?token=${token}`,
  };
}

// (5) Testowy endpoint autoryzacji tokenem.
function auth(req) {
  const decoded = verifyRequestToken(req);

  return {
    message: "request authorized",
    decoded,
  };
}

// (5) Logout: token trafia na czarna liste.
function logout(req) {
  const token = getTokenFromRequest(req);

  if (!token) {
    throw createError("authorization token required", 401);
  }

  const decoded = decode(token);
  const expiresAt = decoded && decoded.exp ? new Date(decoded.exp * 1000).toISOString() : null;

  model.blacklistedTokens.push({
    token,
    expiresAt,
  });

  return {
    message: "logged out",
    expiresAt,
  };
}

// (5) Pomocniczy podglad zarejestrowanych userow.
function getAllUsers() {
  return model.users;
}

// (5) Pomocniczy podglad blacklisty.
function getBlacklist() {
  cleanBlacklist();
  return model.blacklistedTokens;
}

export default {
  register,
  confirmUser,
  login,
  auth,
  logout,
  getAuthorizedUser,
  getAllUsers,
  getBlacklist,
};
