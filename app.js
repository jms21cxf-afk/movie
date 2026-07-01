const API_KEY = window.TMDB_API_KEY;
const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

const moviesGrid = document.getElementById('movies-grid');
const heroSection = document.getElementById('hero');
const heroTitle = document.getElementById('hero-title');
const heroGenres = document.getElementById('hero-genres');
const heroRuntime = document.getElementById('hero-runtime');
const heroReleaseDate = document.getElementById('hero-release-date');
const heroOverview = document.getElementById('hero-overview');

let genreMap = {};

async function fetchGenres() {
  const res = await fetch(
    `${API_BASE}/genre/movie/list?api_key=${API_KEY}&language=ko-KR`
  );
  const data = await res.json();
  genreMap = Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
}

async function fetchPopularMovies() {
  const res = await fetch(
    `${API_BASE}/movie/popular?api_key=${API_KEY}&language=ko-KR&page=1`
  );
  const data = await res.json();
  return data.results;
}

async function fetchMovieDetails(movieId) {
  const res = await fetch(
    `${API_BASE}/movie/${movieId}?api_key=${API_KEY}&language=ko-KR`
  );
  const data = await res.json();
  return { runtime: data.runtime };
}

async function enrichMoviesWithDetails(movies) {
  const details = await Promise.all(
    movies.map((movie) => fetchMovieDetails(movie.id))
  );
  return movies.map((movie, i) => ({ ...movie, runtime: details[i].runtime }));
}

function formatRuntime(minutes) {
  if (!minutes) return '상영시간 정보 없음';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0) return `${hours}시간 ${mins}분`;
  return `${mins}분`;
}

function formatReleaseDate(dateString) {
  if (!dateString) return '개봉일: 정보 없음';
  const [year, month, day] = dateString.split('-');
  return `개봉일: ${year}/${month}/${day}`;
}

function formatTodayAsOf() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `오늘 날짜 기준: ${year}/${month}/${day}`;
}

function getGenreNames(genreIds) {
  return genreIds
    .map((id) => genreMap[id])
    .filter(Boolean)
    .join(' · ');
}

function getPosterUrl(posterPath, size = 'w500') {
  if (!posterPath) return null;
  return `${IMAGE_BASE}/${size}${posterPath}`;
}

function getBackdropUrl(backdropPath) {
  if (!backdropPath) return null;
  return `${IMAGE_BASE}/w1280${backdropPath}`;
}

function createPosterElement(posterPath, title) {
  const url = getPosterUrl(posterPath);
  if (url) {
    const img = document.createElement('img');
    img.className = 'movie-card__poster';
    img.src = url;
    img.alt = title;
    img.loading = 'lazy';
    return img;
  }

  const placeholder = document.createElement('div');
  placeholder.className = 'movie-card__poster movie-card__poster--placeholder';
  placeholder.textContent = '포스터 없음';
  return placeholder;
}

function createMovieCard(movie, rank) {
  const card = document.createElement('article');
  card.className = 'movie-card';

  const rankBadge = document.createElement('span');
  rankBadge.className = 'movie-card__rank';
  rankBadge.textContent = rank;

  const posterWrap = document.createElement('div');
  posterWrap.className = 'movie-card__poster-wrap';
  posterWrap.appendChild(createPosterElement(movie.poster_path, movie.title));

  const info = document.createElement('div');
  info.className = 'movie-card__info';

  const title = document.createElement('h3');
  title.className = 'movie-card__title';
  title.textContent = movie.title;

  const genres = document.createElement('p');
  genres.className = 'movie-card__genres';
  genres.textContent = getGenreNames(movie.genre_ids) || '장르 정보 없음';

  const runtime = document.createElement('p');
  runtime.className = 'movie-card__runtime';
  runtime.textContent = formatRuntime(movie.runtime);

  const releaseDate = document.createElement('p');
  releaseDate.className = 'movie-card__release-date';
  releaseDate.textContent = formatReleaseDate(movie.release_date);

  const overview = document.createElement('p');
  overview.className = 'movie-card__overview';
  overview.textContent = movie.overview || '줄거리 정보가 없습니다.';

  info.append(title, genres, runtime, releaseDate, overview);
  card.append(rankBadge, posterWrap, info);

  card.addEventListener('click', () => setHero(movie, rank));

  return card;
}

function setHero(movie, rank) {
  const backdrop = getBackdropUrl(movie.backdrop_path) || getPosterUrl(movie.poster_path, 'w1280');
  if (backdrop) {
    heroSection.style.backgroundImage = `url(${backdrop})`;
  }

  heroTitle.textContent = movie.title;
  heroGenres.innerHTML = `<span>${getGenreNames(movie.genre_ids)}</span>`;
  heroRuntime.textContent = formatRuntime(movie.runtime);
  heroReleaseDate.textContent = formatReleaseDate(movie.release_date);
  heroOverview.textContent = movie.overview || '줄거리 정보가 없습니다.';

  const badge = heroSection.querySelector('.hero__badge');
  badge.textContent = `#${rank} 인기 영화`;

  heroSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showError(message) {
  moviesGrid.innerHTML = `<div class="error">${message}</div>`;
}

function initHeaderScroll() {
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('header--scrolled', window.scrollY > 50);
  });
}

async function init() {
  initHeaderScroll();
  document.getElementById('hero-as-of').textContent = formatTodayAsOf();

  if (!API_KEY) {
    showError('config.js 파일이 없습니다. config.example.js 를 복사해 config.js 를 만들고 API 키를 입력하세요.');
    heroTitle.textContent = '설정 필요';
    return;
  }

  try {
    await fetchGenres();
    const movies = await enrichMoviesWithDetails(await fetchPopularMovies());

    if (!movies.length) {
      showError('표시할 영화가 없습니다.');
      return;
    }

    moviesGrid.innerHTML = '';
    movies.forEach((movie, index) => {
      const rank = index + 1;
      moviesGrid.appendChild(createMovieCard(movie, rank));
    });

    setHero(movies[0], 1);
  } catch {
    showError('영화 데이터를 불러오는 데 실패했습니다. API 키와 네트워크 연결을 확인해 주세요.');
    heroTitle.textContent = '오류 발생';
  }
}

init();
