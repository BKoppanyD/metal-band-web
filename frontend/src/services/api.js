import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^(https?:\/\/|blob:|data:)/i.test(url)) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function getEpkDownloadUrl(assetId) {
  return `${API_BASE_URL}/epk/assets/${assetId}/download`;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

// Oldalbeállítások (Hero videó, Visszaszámláló, EPK bio)
export const getSettings = async () => {
  const { data } = await api.get('/settings');
  return data;
};

export const updateSettings = async (settingsData) => {
  const { data } = await api.put('/settings', settingsData);
  return data;
};

export const uploadHeroVideo = async (videoFile) => {
  const formData = new FormData();
  formData.append('video', videoFile);
  const { data } = await api.post('/settings/hero-video', formData);
  return data;
};

export const deleteHeroVideo = async () => {
  const { data } = await api.delete('/settings/hero-video');
  return data;
};

// Publikus és admin koncertek + jegykattintás követés
export const getConcerts = async () => {
  const { data } = await api.get('/concerts');
  return data;
};

export const trackConcertClick = async (id) => {
  const { data } = await api.post(`/concerts/${id}/click`);
  return data;
};

export const createConcert = async (concertData) => {
  const { data } = await api.post('/concerts', concertData);
  return data;
};

export const updateConcert = async (id, concertData) => {
  const { data } = await api.put(`/concerts/${id}`, concertData);
  return data;
};

export const deleteConcert = async (id) => {
  const { data } = await api.delete(`/concerts/${id}`);
  return data;
};

// Diszkográfia
export const getReleases = async () => {
  const { data } = await api.get('/releases');
  return data;
};

export const createRelease = async (releaseData) => {
  const { data } = await api.post('/releases', releaseData);
  return data;
};

export const deleteRelease = async (id) => {
  const { data } = await api.delete(`/releases/${id}`);
  return data;
};

// Dalok & Dalszövegek (Lyrics Vault)
export const getTracks = async (releaseId = null) => {
  const url = releaseId ? `/tracks?release_id=${releaseId}` : '/tracks';
  const { data } = await api.get(url);
  return data;
};

export const getTracksByRelease = async (releaseId) => {
  const { data } = await api.get(`/tracks/release/${releaseId}`);
  return data;
};

export const createTrack = async (trackFormData) => {
  const { data } = await api.post('/tracks', trackFormData);
  return data;
};

export const updateTrack = async (id, trackFormData) => {
  const { data } = await api.put(`/tracks/${id}`, trackFormData);
  return data;
};

export const deleteTrack = async (id) => {
  const { data } = await api.delete(`/tracks/${id}`);
  return data;
};

// Merch katalógus (külső vásárlási linkekkel)
export const getProducts = async (includeAll = false) => {
  const url = includeAll ? '/products?all=true' : '/products';
  const { data } = await api.get(url);
  return data;
};

export const createProduct = async (productFormData) => {
  const { data } = await api.post('/products', productFormData);
  return data;
};

export const updateProduct = async (id, productFormData) => {
  const { data } = await api.put(`/products/${id}`, productFormData);
  return data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};

// Koncert- és Stúdió Galéria
export const getGalleryImages = async (category = null) => {
  const url = category ? `/gallery?category=${encodeURIComponent(category)}` : '/gallery';
  const { data } = await api.get(url);
  return data;
};

export const uploadGalleryImages = async (galleryFormData) => {
  const { data } = await api.post('/gallery', galleryFormData);
  return data;
};

export const deleteGalleryImage = async (id) => {
  const { data } = await api.delete(`/gallery/${id}`);
  return data;
};

// Szervezői EPK letölthető anyagok
export const getEpkAssets = async () => {
  const { data } = await api.get('/epk/assets');
  return data;
};

export const createEpkAsset = async (epkFormData) => {
  const { data } = await api.post('/epk/assets', epkFormData);
  return data;
};

export const deleteEpkAsset = async (id) => {
  const { data } = await api.delete(`/epk/assets/${id}`);
  return data;
};

// Setlist Szavazás (Fan Poll)
export const getPoll = async () => {
  const { data } = await api.get('/poll');
  return data;
};

export const votePoll = async (optionId) => {
  const { data } = await api.post('/poll/vote', { option_id: optionId });
  return data;
};

export const addPollOption = async (optionData) => {
  const { data } = await api.post('/poll/options', optionData);
  return data;
};

export const deletePollOption = async (id) => {
  const { data } = await api.delete(`/poll/options/${id}`);
  return data;
};

export const resetPollVotes = async () => {
  const { data } = await api.post('/poll/reset');
  return data;
};

export const updatePollQuestion = async (questionData) => {
  const { data } = await api.put('/poll/question', questionData);
  return data;
};

// VIP Drop-értesítő / Hírlevél
export const subscribeNewsletter = async (email, language = 'hu') => {
  const { data } = await api.post('/subscribers', { email, language });
  return data;
};

export const getSubscribers = async () => {
  const { data } = await api.get('/subscribers');
  return data;
};

export const deleteSubscriber = async (id) => {
  const { data } = await api.delete(`/subscribers/${id}`);
  return data;
};

export const exportSubscribersCsvBlob = async () => {
  const response = await api.get('/subscribers/export', {
    responseType: 'blob'
  });
  return response.data;
};

// Kapcsolat / Booking üzenetek
export const sendMessage = async (messageData) => {
  const { data } = await api.post('/messages', messageData);
  return data;
};

export const getMessages = async () => {
  const { data } = await api.get('/messages');
  return data;
};

export const updateMessageReadStatus = async (id, isRead) => {
  const { data } = await api.patch(`/messages/${id}/read`, { is_read: isRead });
  return data;
};

export const deleteMessage = async (id) => {
  const { data } = await api.delete(`/messages/${id}`);
  return data;
};

// Analitika és E-mail diagnosztika
export const getAnalyticsOverview = async () => {
  const { data } = await api.get('/analytics/overview');
  return data;
};

export const sendTestEmail = async () => {
  const { data } = await api.post('/analytics/test-email');
  return data;
};

// Admin hitelesítés
export const loginAdmin = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const getAdminProfile = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export default api;