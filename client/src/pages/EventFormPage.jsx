import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { AdoraCard, GhostButton, PrimaryButton, SquiggleWord } from '../components/ui';
import { useApp } from '../context/AppContext';

function toLocalInput(iso) {
  if (!iso) return '2026-12-25T09:00';
  return iso.slice(0, 16);
}

const POSTER_THEMES = [
  { id: 'cloud-mesh', label: 'Cloud Mesh (Cyan)' },
  { id: 'studio-sprint', label: 'Studio Sprint (Magenta)' },
  { id: 'acoustic-wave', label: 'Acoustic Wave (Lime)' },
  { id: 'founder-grid', label: 'Founder Grid (Cyan)' },
  { id: 'cyber-matrix', label: 'Cyber Matrix (Magenta)' },
];

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { events, categories, createEvent, updateEvent, uploadPoster } = useApp();

  const existing = isEdit ? events.find((e) => e.id === Number(id)) : null;

  const [title, setTitle] = useState(existing?.title || '');
  const [categoryId, setCategoryId] = useState(existing?.category_id || categories[0]?.id || 1);
  const [location, setLocation] = useState(existing?.location || '');
  const [startAt, setStartAt] = useState(toLocalInput(existing?.start_at));
  const [endAt, setEndAt] = useState(toLocalInput(existing?.end_at || '2026-12-25T15:00'));
  const [regCloseAt, setRegCloseAt] = useState(
    toLocalInput(existing?.reg_close_at || '2026-12-24T23:59')
  );
  const [quota, setQuota] = useState(existing?.quota || 80);
  const [status, setStatus] = useState(existing?.status || 'published');
  const [posterTheme, setPosterTheme] = useState(existing?.poster_theme || 'cloud-mesh');
  const [posterPreview, setPosterPreview] = useState(existing?.poster_url || '');
  const [posterFile, setPosterFile] = useState(null);
  const [description, setDescription] = useState(existing?.description || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePosterFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    const reader = new FileReader();
    reader.onload = () => setPosterPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !location.trim() || !description.trim()) {
      setError('Judul, lokasi, dan deskripsi event wajib diisi.');
      return;
    }
    if (Number(quota) < 1) {
      setError('Kuota minimal 1 peserta.');
      return;
    }

    setSubmitting(true);
    try {
      let finalPosterUrl = existing?.poster_url || '';
      if (posterFile) {
        finalPosterUrl = await uploadPoster(posterFile);
      }

      const payload = {
        title,
        category_id: Number(categoryId),
        location,
        start_at: `${startAt}:00+07:00`,
        end_at: `${endAt}:00+07:00`,
        reg_close_at: `${regCloseAt}:00+07:00`,
        quota: Number(quota),
        status,
        poster_theme: posterTheme,
        poster_url: finalPosterUrl,
        description,
      };

      if (isEdit && existing) {
        await updateEvent(existing.id, payload);
      } else {
        await createEvent(payload);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan event. Pastikan semua kolom valid.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-[15px] font-medium text-charcoal hover:text-plum"
        >
          <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
          <span>Kembali ke Dashboard Organizer</span>
        </Link>

        <div>
          <h1 className="font-display text-[34px] sm:text-[44px] font-bold leading-[1.1] text-plum">
            {isEdit ? (
              <>
                Edit <SquiggleWord color="#bcf2ff">event</SquiggleWord>
              </>
            ) : (
              <>
                Buat <SquiggleWord color="#dfff9d">event</SquiggleWord> baru
              </>
            )}
          </h1>
          <p className="mt-2 text-[16px] text-slate">
            Lengkapi detail kegiatan, tentukan kuota, dan unggah poster (simulasi upload S3).
          </p>
        </div>

        <AdoraCard>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="rounded-[12px] border border-danger bg-white px-4 py-3 text-[14px] text-danger flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 stroke-[1.5]" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                  Judul Event
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Workshop Kubernetes & AWS EKS"
                  className="adora-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="adora-input"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Kuota Peserta
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={quota}
                    onChange={(e) => setQuota(e.target.value)}
                    className="adora-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                  Lokasi Acara
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Auditorium Gedung C, Lt. 2"
                  className="adora-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Waktu Mulai
                  </label>
                  <input
                    type="datetime-local"
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    className="adora-input"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Waktu Selesai
                  </label>
                  <input
                    type="datetime-local"
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="adora-input"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Tutup Pendaftaran
                  </label>
                  <input
                    type="datetime-local"
                    value={regCloseAt}
                    onChange={(e) => setRegCloseAt(e.target.value)}
                    className="adora-input"
                  />
                </div>
              </div>

              {/* Poster Upload + Painterly Theme */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                    Upload Poster Event (ke S3)
                  </label>
                  <label className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-pearl bg-white p-5 text-center cursor-pointer hover:border-charcoal transition-colors">
                    <Upload className="h-5 w-5 stroke-[1.5] text-charcoal" />
                    <span className="mt-2 text-[14px] font-medium text-charcoal">
                      Pilih file PNG / JPG / WebP
                    </span>
                    <span className="mt-0.5 text-[12px] text-slate">
                      Opsional · jika kosong memakai kartu painterly Adora
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePosterFile}
                      className="hidden"
                    />
                  </label>
                  {posterPreview && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-charcoal">
                      <CheckCircle2 className="h-4 w-4 stroke-[1.5]" />
                      Poster siap diunggah
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                      Tema Kartu Default
                    </label>
                    <select
                      value={posterTheme}
                      onChange={(e) => setPosterTheme(e.target.value)}
                      className="adora-input"
                    >
                      {POSTER_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                      Status Publikasi
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="adora-input"
                    >
                      <option value="published">Published (Langsung Tayang)</option>
                      <option value="draft">Draft (Simpan Dulu)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                  Deskripsi Lengkap
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan agenda acara, pembicara, syarat peserta, dan benefit yang didapat..."
                  className="adora-input resize-y"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-pearl flex flex-wrap items-center justify-end gap-3">
              <GhostButton to="/dashboard">Batal</GhostButton>
              <PrimaryButton type="submit" disabled={submitting} className="px-6">
                {submitting
                  ? 'Menyimpan...'
                  : isEdit
                    ? 'Simpan Perubahan'
                    : 'Publikasikan Event'}
              </PrimaryButton>
            </div>
          </form>
        </AdoraCard>
      </div>
    </div>
  );
}
