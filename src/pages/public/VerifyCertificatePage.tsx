import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';
import { USE_MOCK_API } from '@/services/api';
import { certificateService } from '@/services/endpoints';
import { CertificateRecord } from '@/types';
import { CertificateTemplate } from '@/components/common/CertificateTemplate';

export const VerifyCertificatePage: React.FC = () => {
  const { certificates } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlId = searchParams.get('id')?.trim();
  const initialId = urlId || 'TECH565-2026-RCT-00419';

  const [certIdInput, setCertIdInput] = useState(initialId);
  const [searched, setSearched] = useState(true);
  const [matchedCert, setMatchedCert] = useState<CertificateRecord | null>(
    () =>
      certificates.find(
        (c) =>
          c.certificate_number.toUpperCase() === initialId.toUpperCase() &&
          c.payment_status === 'approved'
      ) ?? null
  );

  useEffect(() => {
    if (!urlId) return;
    setCertIdInput(urlId);
    if (USE_MOCK_API) {
      const found =
        certificates.find(
          (c) =>
            c.certificate_number.toUpperCase() === urlId.toUpperCase() &&
            c.payment_status === 'approved'
        ) ?? null;
      setMatchedCert(found);
      setSearched(true);
      return;
    }
    let active = true;
    certificateService
      .verifyByNumber(urlId)
      .then((found) => {
        if (!active) return;
        setMatchedCert(found);
        setSearched(true);
      })
      .catch(() => {
        if (!active) return;
        setMatchedCert(null);
        setSearched(true);
      });
    return () => {
      active = false;
    };
  }, [urlId, certificates]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = certIdInput.trim().toUpperCase();
    if (USE_MOCK_API) {
      const found =
        certificates.find(
          (c) =>
            c.certificate_number.toUpperCase() === q &&
            c.payment_status === 'approved'
        ) ?? null;
      setMatchedCert(found);
      setSearched(true);
      if (q) setSearchParams({ id: q });
      return;
    }
    try {
      const found = await certificateService.verifyByNumber(q);
      setMatchedCert(found);
    } catch {
      setMatchedCert(null);
    }
    setSearched(true);
    if (q) setSearchParams({ id: q });
  };

  return (
    <div className="bg-brand-light/50 py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-secondary/30 bg-white px-4 py-1.5 text-xs font-semibold text-brand-primary">
            <ShieldCheck className="h-4 w-4 text-brand-secondary" />
            Public Credential Verification Registry
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
            Verify a TECH565 Certificate
          </h1>
          <p className="mt-2.5 text-sm text-brand-muted sm:text-base">
            Enter a unique TECH565 Certificate ID below to confirm graduate
            authenticity, completed course, and issuance status.
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="mt-8 flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:flex-row sm:p-5"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              type="text"
              value={certIdInput}
              onChange={(e) => setCertIdInput(e.target.value)}
              placeholder="e.g. TECH565-2026-RCT-00419"
              className="w-full rounded-xl border border-brand-border bg-brand-light/40 py-3 pl-10 pr-4 font-mono text-sm text-brand-dark focus:border-brand-primary focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-brand-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-primaryHover"
          >
            Verify Credential
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-brand-muted">
          <span>Try sample valid ID:</span>
          <button
            type="button"
            onClick={() => setCertIdInput('TECH565-2026-RCT-00419')}
            className="rounded-lg bg-white px-2.5 py-1 font-mono font-semibold text-brand-primary shadow-sm hover:bg-brand-tint"
          >
            TECH565-2026-RCT-00419
          </button>
        </div>

        {searched && matchedCert && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                <div>
                  <p className="font-display text-base font-bold text-emerald-950">
                    Verified Authentic Credential
                  </p>
                  <p className="text-xs text-emerald-800">
                    Issued to <strong>{matchedCert.student_name}</strong> for{' '}
                    <strong>{matchedCert.course_name}</strong> on{' '}
                    {matchedCert.completion_date}.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-emerald-700 shadow-sm">
                <Award className="h-3.5 w-3.5" />
                {matchedCert.certificate_number}
              </span>
            </div>

            <CertificateTemplate
              studentName={matchedCert.student_name}
              courseName={matchedCert.course_name}
              trainingTopics={matchedCert.training_topics}
              completionDate={matchedCert.completion_date}
              certificateNumber={matchedCert.certificate_number}
              signatory={matchedCert.issuer_signatory}
              signatoryRole={matchedCert.issuer_role}
            />
          </div>
        )}

        {searched && !matchedCert && (
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div>
              <h3 className="font-display text-base font-bold text-amber-950">
                No Approved Certificate Found
              </h3>
              <p className="mt-1 text-sm text-amber-900">
                Certificate ID <span className="font-mono font-semibold">{certIdInput || '—'}</span>{' '}
                was not found among approved credentials, or payment verification
                is still pending.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
