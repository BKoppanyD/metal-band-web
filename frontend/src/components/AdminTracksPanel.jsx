import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  FileAudio,
  Link2,
  Music2,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import {
  createTrack,
  deleteTrack,
  getTracksByRelease,
  resolveAssetUrl,
  updateTrack
} from '../services/api';

const EMPTY_TRACK_FORM = {
  track_number: '1',
  title: '',
  duration: '03:45',
  tuning: '',
  credits: '',
  story: '',
  lyrics: '',
  audio_url: ''
};

function AdminTracksPanel({
  release,
  onClose,
  onNotice,
  onUnauthorized,
  onTracksCountChange
}) {
  const { playTrack } = useAudioPlayer();
  const audioInputRef = useRef(null);

  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingTrackId, setEditingTrackId] = useState(null);
  const [existingAudioUrl, setExistingAudioUrl] = useState('');
  const [removeExistingAudio, setRemoveExistingAudio] = useState(false);

  const [audioMode, setAudioMode] = useState('file');
  const [audioFile, setAudioFile] = useState(null);
  const [form, setForm] = useState(EMPTY_TRACK_FORM);

  const loadTracks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getTracksByRelease(release.id);
      setTracks(data);
      if (onTracksCountChange) {
        onTracksCountChange(release.id, data.length);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült betölteni a kiadvány dalait.');
    } finally {
      setLoading(false);
    }
  }, [onNotice, onTracksCountChange, onUnauthorized, release.id]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const resetForm = (nextTrackNum = tracks.length + 1) => {
    setEditingTrackId(null);
    setExistingAudioUrl('');
    setRemoveExistingAudio(false);
    setAudioFile(null);
    setAudioMode('file');
    if (audioInputRef.current) {
      audioInputRef.current.value = '';
    }
    setForm({
      ...EMPTY_TRACK_FORM,
      track_number: String(nextTrackNum)
    });
  };

  useEffect(() => {
    if (!editingTrackId) {
      setForm((prev) => ({
        ...prev,
        track_number: String(tracks.length + 1)
      }));
    }
  }, [editingTrackId, tracks.length]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAudioFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      onNotice('error', 'A hangfájl túl nagy (maximum 25 MB).');
      event.target.value = '';
      return;
    }

    setAudioFile(file);
    setRemoveExistingAudio(false);
  };

  const startEdit = (track) => {
    setEditingTrackId(track.id);
    setExistingAudioUrl(track.audio_url || '');
    setRemoveExistingAudio(false);
    setAudioFile(null);
    if (audioInputRef.current) {
      audioInputRef.current.value = '';
    }

    const isExternal =
      track.audio_url && /^https?:\/\//i.test(track.audio_url);
    setAudioMode(isExternal ? 'url' : 'file');

    setForm({
      track_number: String(track.track_number || 1),
      title: track.title || '',
      duration: track.duration || '03:45',
      tuning: track.tuning || '',
      credits: track.credits || '',
      story: track.story || '',
      lyrics: track.lyrics ? String(track.lyrics).replace(/\\n/g, '\n') : '',
      audio_url: isExternal ? track.audio_url : ''
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      onNotice('error', 'A dal címe kötelező.');
      return;
    }

    const formData = new FormData();
    formData.append('release_id', String(release.id));
    formData.append('track_number', String(form.track_number || 1));
    formData.append('title', form.title.trim());
    formData.append('duration', form.duration.trim() || '03:45');
    formData.append('tuning', form.tuning.trim());
    formData.append('credits', form.credits.trim());
    formData.append('story', form.story.trim());
    formData.append('lyrics', form.lyrics);

    if (audioMode === 'file' && audioFile) {
      formData.append('audio', audioFile);
    } else if (audioMode === 'url') {
      formData.append('audio_url', form.audio_url.trim());
    } else if (editingTrackId && removeExistingAudio) {
      formData.append('remove_audio', 'true');
    }

    try {
      setSaving(true);
      if (editingTrackId) {
        const updated = await updateTrack(editingTrackId, formData);
        const nextList = tracks
          .map((item) => (item.id === editingTrackId ? updated : item))
          .sort((a, b) => a.track_number - b.track_number || a.id - b.id);
        setTracks(nextList);
        onNotice('success', `"${updated.title}" sikeresen frissítve.`);
        resetForm(nextList.length + 1);
      } else {
        const created = await createTrack(formData);
        const nextList = [...tracks, created].sort(
          (a, b) => a.track_number - b.track_number || a.id - b.id
        );
        setTracks(nextList);
        if (onTracksCountChange) {
          onTracksCountChange(release.id, nextList.length);
        }
        onNotice('success', `"${created.title}" hozzáadva a kiadványhoz.`);
        resetForm(nextList.length + 1);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice(
        'error',
        err.response?.data?.message || 'Hiba történt a dal mentése közben.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (track) => {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a dalt?\n#${track.track_number} – ${track.title}`
    );
    if (!confirmed) return;

    try {
      await deleteTrack(track.id);
      const nextList = tracks.filter((item) => item.id !== track.id);
      setTracks(nextList);
      if (onTracksCountChange) {
        onTracksCountChange(release.id, nextList.length);
      }
      if (editingTrackId === track.id) {
        resetForm(nextList.length + 1);
      }
      onNotice('success', 'Dal sikeresen törölve.');
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized();
        return;
      }
      onNotice('error', 'Nem sikerült törölni a dalt.');
    }
  };

  const handlePreviewPlay = (track) => {
    const mapped = tracks.map((item) => ({
      id: `track-${item.id}`,
      title: item.title,
      artist: 'ASHEN VEIL',
      releaseTitle: `${release.title} (${release.release_year})`,
      coverUrl: release.cover_url,
      audioUrl: item.audio_url || null,
      isDemo: !item.audio_url
    }));
    const target = mapped.find((item) => item.id === `track-${track.id}`);
    if (target) {
      playTrack(target, mapped);
    }
  };

  return (
    <div className="admin-tracks-wrapper">
      <div className="admin-tracks-banner">
        <div className="admin-release-left">
          <img
            src={resolveAssetUrl(release.cover_url)}
            alt={release.title}
            className="admin-release-thumb"
          />
          <div>
            <span className="section-eyebrow">
              LYRICS VAULT • {release.release_type} ({release.release_year})
            </span>
            <h2 className="admin-tracks-release-title">{release.title}</h2>
          </div>
        </div>

        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
          <ArrowLeft size={15} />
          <span>Vissza a kiadványokhoz</span>
        </button>
      </div>

      <section className="admin-concerts-layout">
        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>{editingTrackId ? 'Dal szerkesztése' : 'Új dal hozzáadása'}</h2>
            {editingTrackId && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => resetForm(tracks.length + 1)}
              >
                <X size={15} />
                <span>Mégse</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="track_number">Sorszám *</label>
                <input
                  id="track_number"
                  name="track_number"
                  type="number"
                  min="1"
                  max="99"
                  required
                  value={form.track_number}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="duration">Hossz *</label>
                <input
                  id="duration"
                  name="duration"
                  type="text"
                  required
                  placeholder="03:45"
                  value={form.duration}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="track-title">Dal címe *</label>
              <input
                id="track-title"
                name="title"
                type="text"
                required
                placeholder="Pl. Hollow Frequencies"
                value={form.title}
                onChange={handleChange}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="tuning">Hangolás (opcionális)</label>
                <input
                  id="tuning"
                  name="tuning"
                  type="text"
                  placeholder="Pl. Drop F# / Drop G"
                  value={form.tuning}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="credits">Kreditek (opcionális)</label>
                <input
                  id="credits"
                  name="credits"
                  type="text"
                  placeholder="Pl. Mix & Master: ..."
                  value={form.credits}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Hangfájl a Mini Audio Playerhez (opcionális)</label>
              <div className="cover-mode-toggle">
                <button
                  type="button"
                  className={`cover-mode-btn ${audioMode === 'file' ? 'active' : ''}`}
                  onClick={() => setAudioMode('file')}
                >
                  <Upload size={15} />
                  <span>MP3 / WAV feltöltés</span>
                </button>
                <button
                  type="button"
                  className={`cover-mode-btn ${audioMode === 'url' ? 'active' : ''}`}
                  onClick={() => {
                    setAudioMode('url');
                    setAudioFile(null);
                  }}
                >
                  <Link2 size={15} />
                  <span>Külső URL</span>
                </button>
              </div>
            </div>

            {audioMode === 'file' ? (
              <div className="form-group">
                <label htmlFor="track-audio-file" className="file-upload-zone">
                  <FileAudio size={22} className="accent-text" />
                  <span className="file-upload-title">
                    {audioFile
                      ? audioFile.name
                      : existingAudioUrl && !removeExistingAudio
                      ? 'Jelenlegi hangfájl cseréje (kattints)'
                      : 'Kattints MP3 / WAV / OGG / M4A kiválasztásához'}
                  </span>
                  <span className="field-hint">Maximum 25 MB • Teaser vagy teljes dal</span>
                </label>
                <input
                  ref={audioInputRef}
                  id="track-audio-file"
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a"
                  className="file-input-hidden"
                  onChange={handleAudioFileChange}
                />

                {editingTrackId && existingAudioUrl && !removeExistingAudio && !audioFile && (
                  <div className="existing-audio-row">
                    <span className="field-hint">Feltöltve: {existingAudioUrl}</span>
                    <button
                      type="button"
                      className="remove-file-btn"
                      onClick={() => setRemoveExistingAudio(true)}
                    >
                      Hangfájl törlése
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="form-group">
                <label htmlFor="track-audio-url">Hangfájl URL</label>
                <input
                  id="track-audio-url"
                  name="audio_url"
                  type="url"
                  placeholder="https://.../song.mp3"
                  value={form.audio_url}
                  onChange={handleChange}
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="story">Háttérsztori / Megjegyzés</label>
              <textarea
                id="story"
                name="story"
                rows="3"
                placeholder="Rövid történet a dal születéséről..."
                value={form.story}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lyrics">Dalszöveg</label>
              <textarea
                id="lyrics"
                name="lyrics"
                rows="8"
                placeholder="[Verse 1]&#10;Ide írd a dalszöveget..."
                value={form.lyrics}
                onChange={handleChange}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={saving}
            >
              <Plus size={17} />
              <span>
                {saving
                  ? 'Mentés és feltöltés...'
                  : editingTrackId
                  ? 'Dal módosításainak mentése'
                  : 'Dal hozzáadása'}
              </span>
            </button>
          </form>
        </div>

        <div className="admin-panel-card">
          <div className="admin-panel-header">
            <h2>
              <Disc3 size={18} className="accent-text inline-icon" /> Kiadvány dalai (
              {tracks.length})
            </h2>
          </div>

          {loading ? (
            <div className="state-box">Dalok betöltése...</div>
          ) : tracks.length === 0 ? (
            <div className="state-box">
              Még nincs dal felvéve ehhez a kiadványhoz. Használd a bal oldali űrlapot!
            </div>
          ) : (
            <div className="admin-list">
              {tracks.map((track) => (
                <article key={track.id} className="admin-concert-item">
                  <div className="admin-concert-meta">
                    <div className="admin-concert-top">
                      <span className="admin-concert-date">
                        #{String(track.track_number).padStart(2, '0')}
                      </span>
                      <span className="message-time">{track.duration}</span>
                      {track.tuning && (
                        <span className="platform-chip">{track.tuning}</span>
                      )}
                      {track.audio_url && (
                        <span className="platform-chip platform-chip-accent">
                          <Music2 size={12} />
                          <span>Audio OK</span>
                        </span>
                      )}
                    </div>

                    <h3 className="admin-concert-title">{track.title}</h3>
                    {track.credits && (
                      <p className="muted-text" style={{ fontSize: '0.84rem' }}>
                        {track.credits}
                      </p>
                    )}
                  </div>

                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handlePreviewPlay(track)}
                      title="Lejátszás a Mini Audio Playerben"
                    >
                      <Play size={14} />
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => startEdit(track)}
                    >
                      <Pencil size={14} />
                      <span>Szerkesztés</span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(track)}
                    >
                      <Trash2 size={14} />
                      <span>Törlés</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default AdminTracksPanel;