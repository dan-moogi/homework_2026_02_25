/**
 * NUNA FLIX - TMDB API 연동 스크립트
 * UTF-8 인코딩 기준
 *
 * - TMDB 'Now Playing' API 사용
 * - 2페이지 호출 후 총 30개 영화 추출
 * - 이미지: https://image.tmdb.org/t/p/w500/
 */

// TMDB API 설정
const API_KEY = '1bad3d3715487a8099202f2fb1a6957f';
const BASE_IMAGE_URL = 'https://image.tmdb.org/t/p/w500/';
const NOW_PLAYING_URL = 'https://api.themoviedb.org/3/movie/now_playing';

// DOM 요소
const movieGrid = document.getElementById('movieGrid');
const loadingEl = document.getElementById('loading');

/**
 * TMDB Now Playing API에서 한 페이지 데이터 fetch
 * @param {number} page - 페이지 번호 (1 또는 2)
 * @returns {Promise<Object>} API 응답 JSON
 */
async function fetchNowPlayingPage(page) {
    const url = `${NOW_PLAYING_URL}?api_key=${API_KEY}&language=ko-KR&page=${page}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`API 오류: ${response.status}`);
    return response.json();
}

/**
 * 2페이지까지 호출하여 최대 30개 영화 데이터 수집
 * @returns {Array} 영화 객체 배열 (최대 30개)
 */
async function fetchMovies() {
    const [data1, data2] = await Promise.all([
        fetchNowPlayingPage(1),
        fetchNowPlayingPage(2)
    ]);
    const all = [...(data1.results || []), ...(data2.results || [])];
    return all.slice(0, 30);  // 정확히 30개만 사용
}

/**
 * 영화 포스터 이미지 URL 생성 (poster_path가 없을 경우 대체 처리)
 * @param {string|null} posterPath - TMDB poster_path
 * @returns {string} 이미지 URL
 */
function getPosterUrl(posterPath) {
    if (!posterPath) return '';  // placeholder 처리 시 사용
    return `${BASE_IMAGE_URL}${posterPath}`;
}

/**
 * 단일 영화 카드 HTML 생성
 * @param {Object} movie - TMDB 영화 객체
 * @returns {string} 카드 HTML 문자열
 */
function createMovieCard(movie) {
    const title = movie.title || '제목 없음';
    const rating = movie.vote_average != null ? movie.vote_average.toFixed(1) : '-';
    const posterUrl = getPosterUrl(movie.poster_path);
    const imgSrc = posterUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><rect fill="%23333" width="300" height="450"/><text x="50%25" y="50%25" fill="%23666" text-anchor="middle" dy=".3em" font-size="18">No Image</text></svg>';

    return `
        <article class="movie-card">
            <img class="movie-card-poster" src="${imgSrc}" alt="${escapeHtml(title)}" loading="lazy">
            <div class="movie-card-info">
                <h3 class="movie-card-title">${escapeHtml(title)}</h3>
                <p class="movie-card-rating">⭐ ${rating}</p>
            </div>
        </article>
    `;
}

/**
 * HTML 이스케이프 (XSS 방지)
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * 그리드에 영화 카드 렌더링
 * @param {Array} movies - 영화 배열
 */
function renderMovies(movies) {
    loadingEl.remove();
    const html = movies.map(createMovieCard).join('');
    movieGrid.insertAdjacentHTML('beforeend', html);
}

/**
 * 에러 메시지 표시
 * @param {string} message
 */
function showError(message) {
    loadingEl.textContent = `오류: ${message}`;
    loadingEl.style.color = '#e50914';
}

/**
 * 초기화: API 호출 후 30개 영화 렌더링
 */
async function init() {
    try {
        const movies = await fetchMovies();
        if (!movies.length) {
            showError('불러온 영화가 없습니다.');
            return;
        }
        renderMovies(movies);
    } catch (err) {
        console.error(err);
        showError(err.message || '영화 목록을 불러오지 못했습니다.');
    }
}

// DOM 준비 후 실행
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
