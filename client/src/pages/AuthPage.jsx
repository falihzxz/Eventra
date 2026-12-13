import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import { AdoraCard, PrimaryButton, SquiggleWord } from '../components/ui';
import { useApp } from '../context/AppContext';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, switchDemoRole } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nim, setNim] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [orgName, setOrgName] = useState('');
  const [error, setError] = useState('');

  const redirectPath = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Email dan password wajib diisi.');
      return;
    }

    if (isRegister) {
      if (!name.trim()) {
        setError('Nama lengkap wajib diisi.');
        return;
      }
      if (role === 'organizer' && !orgName.trim()) {
        setError('Nama UKM wajib diisi untuk pendaftaran pengurus.');
        return;
      }
      const res = await register({ name, email, password, nim, role, orgName });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      navigate(role === 'organizer' ? '/dashboard' : '/me/tickets');
    } else {
      const res = await login({ email, password });
      if (!res.ok) {
        setError(res.message || 'Login gagal.');
        return;
      }
      if (res.user.role === 'organizer') navigate('/dashboard');
      else if (res.user.role === 'admin') navigate('/admin');
      else navigate(redirectPath);
    }
  };

  const quickLogin = async (demoRole) => {
    setError('');
    const res = await switchDemoRole(demoRole);
    if (res?.ok === false) {
      setError(res.message || 'Gagal masuk dengan akun demo.');
      return;
    }
    if (demoRole === 'organizer') navigate('/dashboard');
    else if (demoRole === 'admin') navigate('/admin');
    else navigate('/me/tickets');
  };

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-14 pb-10">
      <div className="mx-auto max-w-lg">
        <div className="adora-painterly rounded-[36px] sm:rounded-[48px] p-3.5 sm:p-5">
          <AdoraCard className="relative z-10 space-y-6">
            <div>
              <h1 className="font-display text-[32px] sm:text-[38px] font-bold leading-[1.1] text-plum">
                {isRegister ? (
                  <>
                    Buat akun <SquiggleWord color="#dfff9d">Eventra</SquiggleWord>
                  </>
                ) : (
                  <>
                    Masuk ke <SquiggleWord color="#ffaae6">Eventra</SquiggleWord>
                  </>
                )}
              </h1>
              <p className="mt-2 text-[15px] text-slate">
                {isRegister
                  ? 'Daftar gratis dengan email apa pun untuk mulai ikut event atau kelola UKM.'
                  : 'Gunakan email terdaftar untuk mengakses e-tiket QR atau dashboard panitia.'}
              </p>
            </div>

            {error && (
              <div className="rounded-[12px] border border-danger bg-white px-4 py-3 text-[14px] text-danger flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 stroke-[1.5]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <>
                  <div>
                    <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                      Daftar sebagai
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'student', label: 'Mahasiswa' },
                        { id: 'organizer', label: 'Pengurus UKM' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRole(opt.id)}
                          className={`rounded-input border px-3 py-2.5 text-[14px] font-medium transition-colors ${
                            role === opt.id
                              ? 'border-violet text-plum bg-white'
                              : 'border-pearl text-slate hover:border-charcoal'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Nadia Putri"
                      className="adora-input"
                    />
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                      NIM <span className="text-slate font-normal">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={nim}
                      onChange={(e) => setNim(e.target.value)}
                      placeholder="Contoh: 2301841021"
                      className="adora-input"
                    />
                  </div>

                  {role === 'organizer' && (
                    <div>
                      <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                        Nama UKM / Organisasi
                      </label>
                      <input
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="Contoh: UKM Riset & Inovasi"
                        className="adora-input"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-[14px] font-medium text-charcoal mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="adora-input"
                />
              </div>

              <div>
                <label className="block text-[14px] font-medium text-charcoal mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="adora-input"
                />
              </div>

              <PrimaryButton type="submit" className="w-full py-3 mt-2">
                <span>{isRegister ? 'Daftar Sekarang' : 'Masuk'}</span>
                <ArrowRight className="h-4 w-4 stroke-[1.5]" />
              </PrimaryButton>
            </form>

            {/* Quick Demo Account Switcher */}
            <div className="pt-5 border-t border-pearl space-y-3">
              <p className="text-[13px] font-medium text-slate flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 stroke-[1.5] text-charcoal" />
                <span>Masuk instan dengan akun demo (Tahap 1):</span>
              </p>
              <div className="grid grid-cols-1 xs:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickLogin('student')}
                  className="rounded-btn border border-pearl bg-white px-3 py-2 text-[13px] font-medium text-charcoal hover:border-charcoal transition-colors"
                >
                  Mahasiswa
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin('organizer')}
                  className="rounded-btn border border-pearl bg-white px-3 py-2 text-[13px] font-medium text-charcoal hover:border-charcoal transition-colors"
                >
                  Organizer UKM
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin('admin')}
                  className="rounded-btn border border-pearl bg-white px-3 py-2 text-[13px] font-medium text-charcoal hover:border-charcoal transition-colors"
                >
                  Super Admin
                </button>
              </div>
            </div>

            <p className="text-center text-[14px] text-slate">
              {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
              <Link
                to={isRegister ? '/login' : '/register'}
                className="font-medium text-charcoal underline underline-offset-4 hover:text-plum"
              >
                {isRegister ? 'Masuk di sini' : 'Daftar gratis'}
              </Link>
            </p>
          </AdoraCard>
        </div>
      </div>
    </div>
  );
}
