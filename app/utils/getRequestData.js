// (1) Funkcja z lekcji 1 - czyta body requestu i zwraca tekst.
function getRequestData(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      resolve(body);
    });

    req.on("error", (error) => {
      reject(error);
    });
  });
}

export default getRequestData;
