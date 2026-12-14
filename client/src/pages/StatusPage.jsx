import React, { useEffect, useState } from 'react';
import {
  Server,
  Database,
  Activity,
  RefreshCw,
  HardDrive,
  Power,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { AdoraCard, GhostButton, PrimaryButton, SquiggleWord, TagBadge } from '../components/ui';
import { useApp } from '../context/AppContext';

function formatUptime(sec) {
  const safe = Number(sec) || 0;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}j ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

export default function StatusPage() {
  const { dataMode, activeServer, instances, observedNodes, rotateServer, toggleServerHealth } =
    useApp();
  const [autoRefresh, setAutoRefresh] = useState(false);

  const isLive = dataMode === 'api';

  // Opsional: auto-refresh live /api/status tiap 3 detik HANYA jika user mengaktifkan toggle Auto-refresh
  useEffect(() => {
    if (!isLive || !autoRefresh) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        rotateServer();
      }
    }, 3000);
    return () => clearInterval(id);
  }, [isLive, autoRefresh, rotateServer]);

  const liveNodeList = Object.values(observedNodes).sort((a, b) =>
    a.hostname.localeCompare(b.hostname)
  );
  const displayNodes = isLive
    ? liveNodeList.length > 0
      ? liveNodeList
      : [activeServer]
    : instances;

  const healthyCount = displayNodes.filter((i) => i.status === 'healthy').length;

  return (
    <div className="px-4 sm:px-6 pt-8 sm:pt-12 pb-10">
      <div className="mx-auto max-w-page space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <TagBadge tone={activeServer.dbStatus === 'connected' ? 'lime' : 'danger'}>
              {isLive ? 'GET /api/status · Live AWS ALB' : 'GET /api/status · Simulasi AWS ALB'}
            </TagBadge>
            <h1 className="mt-3 font-display text-[34px] sm:text-[46px] font-bold leading-[1.1] text-plum">
              Status <SquiggleWord color="#dfff9d">Server</SquiggleWord> & Load Balancer
            </h1>
            <p className="mt-2 text-[16px] text-slate max-w-2xl">
              Halaman publik untuk demonstrasi distribusi trafik Application Load Balancer ke 2
              instance Amazon EC2 dan konektivitas Amazon RDS SQL Server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {isLive && (
              <GhostButton
                onClick={() => setAutoRefresh((v) => !v)}
                className={autoRefresh ? '!border-violet !text-plum' : ''}
              >
                <Activity className="h-4 w-4 stroke-[1.5]" />
                <span>Auto-refresh: {autoRefresh ? 'ON' : 'OFF'}</span>
              </GhostButton>
            )}
            <PrimaryButton onClick={rotateServer}>
              <RefreshCw className="h-4 w-4 stroke-[1.5]" />
              <span>Refresh Request (ALB)</span>
            </PrimaryButton>
          </div>
        </div>

        {/* Active Request Hero Frame */}
        <div className="adora-painterly rounded-[36px] sm:rounded-frame p-4 sm:p-6">
          <AdoraCard className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wider text-slate">
                Header X-Served-By
              </p>
              <p className="mt-2 font-mono text-[32px] font-semibold text-plum">
                {activeServer.hostname}
              </p>
              <p className="mt-1 text-[14px] text-slate">
                Instance ID:{' '}
                <span className="font-mono text-charcoal">{activeServer.instanceId}</span>
              </p>
            </div>

            <div>
              <p className="text-[13px] font-medium uppercase tracking-wider text-slate">
                Availability Zone & IP
              </p>
              <p className="mt-2 font-display text-[28px] font-bold text-plum">{activeServer.az}</p>
              <p className="mt-1 text-[14px] text-slate">
                Private IP: <span className="font-mono text-charcoal">{activeServer.privateIp}</span>
              </p>
            </div>

            <div>
              <p className="text-[13px] font-medium uppercase tracking-wider text-slate">
                Koneksi Database & Uptime
              </p>
              <div className="mt-2 flex items-center gap-2">
                <TagBadge tone={activeServer.dbStatus === 'connected' ? 'lime' : 'danger'}>
                  {activeServer.dbStatus === 'connected'
                    ? `RDS Connected · ${activeServer.dbLatencyMs ?? '-'}ms`
                    : 'RDS Disconnected'}
                </TagBadge>
              </div>
              <p className="mt-2 text-[14px] text-slate">
                Uptime: <strong className="text-charcoal">{formatUptime(activeServer.uptimeSeconds)}</strong>
              </p>
            </div>
          </AdoraCard>
        </div>

        {/* Target Group Nodes (EC2 web-1 & web-2) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[26px] font-bold text-plum">
              {isLive
                ? `Server Terdeteksi dari ALB (${healthyCount} Aktif)`
                : `Target Group EC2 (${healthyCount}/${displayNodes.length} Healthy)`}
            </h2>
            <p className="text-[14px] text-slate">
              {isLive
                ? 'Klik "Refresh Request (ALB)" beberapa kali untuk mendeteksi semua instance yang aktif.'
                : 'Klik "Simulasi Stop EC2" untuk melihat perilaku failover ALB.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayNodes.map((inst) => {
              const isHealthy = inst.status === 'healthy';
              const isCurrent = inst.hostname === activeServer.hostname;
              return (
                <AdoraCard
                  key={inst.hostname}
                  className={`space-y-5 ${isCurrent ? '!border-violet' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Server className="h-5 w-5 stroke-[1.5] text-charcoal" />
                      <h3 className="font-mono text-[20px] font-semibold text-plum">
                        {inst.hostname}
                      </h3>
                      {isCurrent && <TagBadge tone="violet">Sedang Melayani</TagBadge>}
                    </div>
                    <TagBadge tone={isHealthy ? 'lime' : 'danger'}>
                      {isHealthy ? 'Healthy' : 'Unhealthy'}
                    </TagBadge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-[14px]">
                    <div className="rounded-[16px] bg-concrete p-3.5">
                      <p className="text-[12px] text-slate">Instance ID</p>
                      <p className="mt-0.5 font-mono text-[13px] font-medium text-plum truncate">
                        {inst.instanceId}
                      </p>
                    </div>
                    <div className="rounded-[16px] bg-concrete p-3.5">
                      <p className="text-[12px] text-slate">Availability Zone</p>
                      <p className="mt-0.5 font-mono text-[13px] font-medium text-plum">{inst.az}</p>
                    </div>
                    <div className="rounded-[16px] bg-concrete p-3.5">
                      <p className="text-[12px] text-slate">Private IP</p>
                      <p className="mt-0.5 font-mono text-[13px] font-medium text-plum">
                        {inst.privateIp}
                      </p>
                    </div>
                    <div className="rounded-[16px] bg-concrete p-3.5">
                      <p className="text-[12px] text-slate">
                        {isLive ? 'Request Terpantau' : 'Request Dilayani'}
                      </p>
                      <p className="mt-0.5 font-mono text-[13px] font-medium text-plum">
                        {(inst.requestsHandled || 1).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-slate">
                      {isHealthy ? (
                        <CheckCircle2 className="h-4 w-4 stroke-[1.5] text-limepop" />
                      ) : (
                        <XCircle className="h-4 w-4 stroke-[1.5] text-danger" />
                      )}
                      {isHealthy ? 'Menerima trafik dari ALB' : 'Dikeluarkan dari Target Group'}
                    </span>

                    {!isLive && (
                      <GhostButton
                        onClick={() => toggleServerHealth(inst.hostname)}
                        disabled={isHealthy && healthyCount <= 1}
                        className="!px-3.5 !py-2 !text-[13px]"
                      >
                        <Power className="h-3.5 w-3.5 stroke-[1.5]" />
                        <span>{isHealthy ? 'Simulasi Stop EC2' : 'Nyalakan EC2'}</span>
                      </GhostButton>
                    )}
                  </div>
                </AdoraCard>
              );
            })}
          </div>
        </div>

        {/* RDS & S3 Infrastructure Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AdoraCard className="flex items-start gap-4">
            <Database className="h-6 w-6 shrink-0 stroke-[1.5] text-charcoal mt-0.5" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[20px] font-bold text-plum">
                  Amazon RDS for SQL Server
                </h3>
                <TagBadge tone={activeServer.dbStatus === 'connected' ? 'lime' : 'danger'}>
                  {activeServer.dbStatus === 'connected' ? 'Online' : 'Offline'}
                </TagBadge>
              </div>
              <p className="text-[14px] text-slate">
                {activeServer.dbEngine} · Anti-oversold dengan{' '}
                <code className="font-mono text-charcoal">UPDLOCK, HOLDLOCK</code>.
              </p>
            </div>
          </AdoraCard>

          <AdoraCard className="flex items-start gap-4">
            <HardDrive className="h-6 w-6 shrink-0 stroke-[1.5] text-charcoal mt-0.5" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[20px] font-bold text-plum">Storage Poster</h3>
                <TagBadge tone="cyan">
                  {activeServer.s3Bucket === 'local-uploads-fallback' ? 'Local / Ready S3' : 'Amazon S3'}
                </TagBadge>
              </div>
              <p className="text-[14px] text-slate">
                Target: <code className="font-mono text-charcoal">{activeServer.s3Bucket}</code> ·
                Poster event dibaca konsisten oleh web-1 dan web-2.
              </p>
            </div>
          </AdoraCard>
        </div>

        {/* Raw JSON Preview */}
        <AdoraCard className="space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 stroke-[1.5] text-charcoal" />
            <h2 className="font-display text-[20px] font-bold text-plum">
              Payload Aktual <span className="font-mono text-[16px]">GET /api/status</span>
            </h2>
          </div>
          <pre className="overflow-x-auto rounded-[20px] bg-concrete p-4 font-mono text-[13px] text-charcoal">
{JSON.stringify(
  {
    status: activeServer.dbStatus === 'connected' ? 'ok' : 'degraded',
    instance: activeServer.hostname,
    instanceId: activeServer.instanceId,
    az: activeServer.az,
    privateIp: activeServer.privateIp,
    db: activeServer.dbStatus,
    dbLatencyMs: activeServer.dbLatencyMs,
    uptimeSeconds: activeServer.uptimeSeconds,
  },
  null,
  2
)}
          </pre>
        </AdoraCard>
      </div>
    </div>
  );
}
