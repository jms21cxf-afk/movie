export default async function handler(request, response) {
  const { path, ...query } = request.query;

  if (!path || typeof path !== "string") {
    return response.status(400).json({ error: "Missing path parameter" });
  }

  const allowedPaths = ["genre/movie/list", "movie/popular"];
  const isMovieDetail = /^movie\/\d+$/.test(path);

  if (!allowedPaths.includes(path) && !isMovieDetail) {
    return response.status(403).json({ error: "Forbidden path" });
  }

  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return response.status(500).json({ error: "TMDB_API_KEY is not configured" });
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") {
      params.set(key, value);
    }
  }
  params.set("api_key", apiKey);

  const url = `https://api.themoviedb.org/3/${path}?${params.toString()}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    return response.status(res.status).json(data);
  } catch {
    return response.status(502).json({ error: "Failed to fetch from TMDB" });
  }
}
