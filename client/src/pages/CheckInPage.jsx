import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Keyboard,
  Users,
} from 'lucide-react';
import { AdoraCard, GhostButton, PrimaryButton, SquiggleWord, TagBadge } from '../components/ui';
import { useApp } from '../context/AppContext';

export default function CheckInPage() {
  const { id } = useParams();
  const { dataMode, events, registrations, checkInTicket, fetchEventParticipants } = useApp();
  const [apiParticipants, setApiParticipants] = useState([]);

  const event = events.find((e) => e.id === Number(id)) || events[0];

  const loadParticipants = useCallback(async () => {
    if (!event || dataMode !== 'api') return;
    try {
      const list = await fetchEventParticipants(event.id);
      setApiParticipants(list);
    } catch {
      setApiParticipants([]);
    }
  }, [dataMode, event, fetchEventParticipants]);

  useEffect(() => {
    if (dataMode !== 'api') return undefined;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        loadParticipants();
      }
    };
    poll();
    const timer = setInterval(poll, 2000);
    return () => clearInterval(timer);
  }, [dataMode, loadParticipants]);

  const sourceRegs = dataMode === 'api' ? apiParticipants : registrations;
  const eventRegs = event
    ? sourceRegs.filter((r) => r.event_id === event.id && r.status === 'registered')
    : [];
  const checkedInCount = eventRegs.filter((r) => Boolean(r.checked_in_at)).length;

  const [manualCode, setManualCode] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraPaused, setCameraPaused] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const isScanningBusyRef = useRef(false);

  const processCode = async (code) => {
    if (!event) return;
    const res = await checkInTicket(event.id, code);
    setResult(res);
    setHistory((prev) => [
      { code: code.trim().toUpperCase(), ...res, at: new Date().toLocaleTimeString('id-ID') },
      ...prev.slice(0, 7),
    ]);
    if (res?.ok) {
      await loadParticipants();
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    processCode(manualCode);
    setManualCode('');
  };

  const startCamera = async () => {
    setCameraError('');
    setCameraPaused(false);
    isScanningBusyRef.current = false;
    try {
      const qr = new Html5Qrcode('qr-reader-region');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 5, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          const normalized = decodedText.trim().toUpperCase();
          if (!normalized || isScanningBusyRef.current) return;
          isScanningBusyRef.current = true;
          try {
            qr.pause(true);
            setCameraPaused(true);
          } catch {
            // ignore pause error if camera already stopped
          }
          await processCode(normalized);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraError(
        'Kamera tidak tersedia atau izin ditolak. Gunakan input kode manual atau tombol simulasi di bawah.'
      );
      setCameraActive(false);
      setCameraPaused(false);
    }
  };

  const resumeCamera = () => {
    if (!scannerRef.current) return;
    try {
      scannerRef.current.resume();
    } catch {
      // ignore resume error
    }
    setCameraPaused(false);
    isScanningBusyRef.current = false;
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore cleanup error
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
    setCameraPaused(false);
    isScanningBusyRef.current = false;
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Sample codes for quick testing during Stage 1 review
  const sampleUnchecked = eventRegs.find((r) => !r.checked_in_at);

  if (!event) {
    return (
      <div className="px-4 sm:px-6 pt-12">
        <div className="mx-auto max-w-page">
          <AdoraCard className="text-center py-14">
            <p className="text-[16px] text-slate">Memuat data event...</p>
          </AdoraCard>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      <div className="mx-auto max-w-page space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-charcoal hover:text-plum"
          >
            <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <GhostButton to={`/dashboard/events/${event.id}/participants`}>
            <Users className="h-4 w-4 stroke-[1.5]" />
            <span>Daftar Peserta</span>
          </GhostButton>
        </div>

        <div>
          <TagBadge tone="magenta">Scanner Check-in Panitia</TagBadge>
          <h1 className="mt-3 font-display text-[32px] sm:text-[42px] font-bold leading-[1.1] text-plum">
            Check-in <SquiggleWord color="#dfff9d">QR</SquiggleWord> · {event.title}
          </h1>
          <p className="mt-2 text-[15px] text-slate">
            Hadir saat ini:{' '}
            <strong className="font-mono font-semibold text-plum">
              {checkedInCount} / {eventRegs.length}
            </strong>{' '}
            peserta terdaftar.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Camera + Manual Input */}
          <div className="lg:col-span-7 space-y-6">
            {/* Camera Card */}
            <AdoraCard className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[22px] font-bold text-plum">Kamera Scanner QR</h2>
                {cameraActive ? (
                  <GhostButton onClick={stopCamera} className="!text-danger !border-danger">
                    <CameraOff className="h-4 w-4 stroke-[1.5]" />
                    <span>Matikan Kamera</span>
                  </GhostButton>
                ) : (
                  <GhostButton onClick={startCamera}>
                    <Camera className="h-4 w-4 stroke-[1.5]" />
                    <span>Aktifkan Kamera</span>
                  </GhostButton>
                )}
              </div>

              <div className="adora-painterly rounded-[28px] p-3">
                <div className="relative z-10 overflow-hidden rounded-[22px] border border-pearl bg-white min-h-[240px] flex flex-col items-center justify-center p-4">
                  <div id="qr-reader-region" className="w-full max-w-sm" />
                  {!cameraActive && (
                    <div className="text-center py-6 space-y-2">
                      <Camera className="mx-auto h-8 w-8 stroke-[1.5] text-slate" />
                      <p className="text-[15px] font-medium text-plum">Kamera belum aktif</p>
                      <p className="text-[13px] text-slate max-w-xs mx-auto">
                        Klik "Aktifkan Kamera" untuk memindai e-tiket QR mahasiswa, atau ketik kode
                        secara manual di bawah.
                      </p>
                    </div>
                  )}
                  {cameraActive && cameraPaused && (
                    <div className="mt-4 text-center space-y-2.5">
                      <p className="text-[13px] font-medium text-slate">
                        QR terbaca · kamera dijeda sementara agar tidak scan ganda.
                      </p>
                      <PrimaryButton onClick={resumeCamera} className="px-5 py-2.5">
                        <Camera className="h-4 w-4 stroke-[1.5]" />
                        <span>Scan Tiket Berikutnya</span>
                      </PrimaryButton>
                    </div>
                  )}
                </div>
              </div>

              {cameraError && (
                <p className="text-[14px] text-danger flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 stroke-[1.5]" />
                  <span>{cameraError}</span>
                </p>
              )}
            </AdoraCard>

            {/* Manual Code Card */}
            <AdoraCard className="space-y-4">
              <div className="flex items-center gap-2">
                <Keyboard className="h-5 w-5 stroke-[1.5] text-charcoal" />
                <h2 className="font-display text-[20px] font-bold text-plum">
                  Input Kode Tiket Manual
                </h2>
              </div>

              <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Contoh: EVT-101-A9K2"
                  className="adora-input font-mono uppercase"
                />
                <PrimaryButton type="submit" className="shrink-0 px-6 py-3">
                  Verifikasi Tiket
                </PrimaryButton>
              </form>

              {/* Quick Demo Test Pills */}
              <div className="pt-2 flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-slate">Uji cepat:</span>
                {sampleUnchecked && (
                  <button
                    type="button"
                    onClick={() => processCode(sampleUnchecked.ticket_code)}
                    className="rounded-pill border border-limepop bg-white px-3 py-1 font-mono text-[12px] text-charcoal hover:border-charcoal"
                  >
                    Valid ({sampleUnchecked.ticket_code})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => processCode('EVT-101-B3X5')}
                  className="rounded-pill border border-warning bg-white px-3 py-1 font-mono text-[12px] text-charcoal hover:border-charcoal"
                >
                  Duplikat (EVT-101-B3X5)
                </button>
                <button
                  type="button"
                  onClick={() => processCode('EVT-999-XXXX')}
                  className="rounded-pill border border-danger bg-white px-3 py-1 font-mono text-[12px] text-charcoal hover:border-charcoal"
                >
                  Tidak Valid (EVT-999-XXXX)
                </button>
              </div>
            </AdoraCard>
          </div>

          {/* Right: Live Feedback & Recent Scan Log */}
          <div className="lg:col-span-5 space-y-6">
            <AdoraCard className="space-y-4">
              <h2 className="font-display text-[20px] font-bold text-plum">Status Pemindaian</h2>

              {result ? (
                <div
                  className={`rounded-[24px] border-2 p-5 space-y-2 ${
                    result.ok
                      ? 'border-limepop bg-white'
                      : result.tone === 'warning'
                      ? 'border-warning bg-white'
                      : 'border-danger bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {result.ok ? (
                      <CheckCircle2 className="h-6 w-6 shrink-0 stroke-[1.75] text-limepop" />
                    ) : result.tone === 'warning' ? (
                      <AlertTriangle className="h-6 w-6 shrink-0 stroke-[1.75] text-warning" />
                    ) : (
                      <XCircle className="h-6 w-6 shrink-0 stroke-[1.75] text-danger" />
                    )}
                    <h3 className="font-display text-[22px] font-bold text-plum">{result.title}</h3>
                  </div>
                  <p className="text-[15px] text-charcoal">{result.message}</p>
                  {result.registration && (
                    <div className="pt-2 mt-2 border-t border-pearl text-[13px] font-mono text-slate">
                      Kode: {result.registration.ticket_code} · NIM: {result.registration.user_nim}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-[24px] bg-concrete p-6 text-center text-[14px] text-slate">
                  Belum ada pemindaian. Arahkan kamera ke QR peserta atau masukkan kode tiket.
                </div>
              )}
            </AdoraCard>

            <AdoraCard className="space-y-4">
              <h2 className="font-display text-[20px] font-bold text-plum">Riwayat Scan Sesi Ini</h2>
              {history.length > 0 ? (
                <div className="divide-y divide-pearl">
                  {history.map((item, idx) => (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-semibold text-plum">{item.code}</p>
                        <p className="text-[13px] text-slate truncate">{item.title}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <TagBadge tone={item.ok ? 'lime' : item.tone === 'warning' ? 'warning' : 'danger'}>
                          {item.ok ? 'OK' : 'Gagal'}
                        </TagBadge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-slate">Riwayat scan akan muncul otomatis di sini.</p>
              )}
            </AdoraCard>
          </div>
        </div>
      </div>
    </div>
  );
}
