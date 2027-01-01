import React, { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Landmark,
  Mail,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePlatform } from '@/context/PlatformContext';
import { OnlineCheckoutButtons } from '@/components/common/OnlineCheckoutButtons';
import { USE_MOCK_API } from '@/services/api';
import { certificateService, paymentService } from '@/services/endpoints';
import { CertificateTemplate } from '@/components/common/CertificateTemplate';
import { CertificateRecord } from '@/types';

export const StudentCertificatesPage: React.FC = () => {
  const { certificates, uploadPaymentReceipt } = usePlatform();
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | undefined>(
    certificates[0]
  );
  const [copiedAcct, setCopiedAcct] = useState(false);

  const liveSelected =
    certificates.find((c) => c.id === selectedCert?.id) || certificates[0];

  if (!liveSelected) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-brand-dark">
            Certificates & Verification Payment
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Track course certificate eligibility, submit Moniepoint transfer
            receipts for admin verification, and download approved credentials.
          </p>
        </div>
        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center shadow-card">
          <Award className="mx-auto h-10 w-10 text-brand-primary/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-brand-dark">
            0 Certificates Earned Yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-brand-muted">
            Complete all lessons, pass required assignments, and meet the final
            examination pass mark in an enrolled course to unlock certificate
            eligibility and payment instructions.
          </p>
        </div>
      </div>
    );
  }

  const handleCopyAccount = () => {
    navigator.clipboard.writeText('8103273004');
    setCopiedAcct(true);
    toast.success('Moniepoint account number 8103273004 copied!');
    setTimeout(() => setCopiedAcct(false), 2000);
  };

  const handleReceiptUpload = (
    certId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Never auto-approve on frontend; transitions strictly to pending_verification
    uploadPaymentReceipt(certId, file.name, file);
    toast.info(
      `Receipt "${file.name}" uploaded. Status is now Pending Verification by TECH565 Admin.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-brand-dark">
          Certificates & Verification Payment
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Track course certificate eligibility, submit Moniepoint transfer
          receipts for admin verification, and download approved credentials.
        </p>
      </div>

      {/* Certificate Selector Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {certificates.map((cert) => {
          const active = cert.id === liveSelected.id;
          return (
            <button
              key={cert.id}
              type="button"
              onClick={() => setSelectedCert(cert)}
              className={`rounded-2xl border p-5 text-left transition ${
                active
                  ? 'border-brand-primary bg-brand-light shadow-card'
                  : 'border-brand-border bg-white hover:border-brand-secondary'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award className="h-5 w-5 text-brand-primary" />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                    cert.payment_status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700'
                      : cert.payment_status === 'pending_verification'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cert.payment_status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-3 font-display text-base font-bold text-brand-dark">
                {cert.course_name}
              </p>
              <p className="mt-1 text-xs text-brand-muted">
                Student: {cert.student_name}
              </p>
              <p className="mt-1 font-mono text-[11px] text-brand-primary">
                {cert.certificate_number}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Eligibility & Moniepoint Payment Interface */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <h2 className="font-display text-lg font-bold text-brand-dark">
              Credential & Payment Status
            </h2>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-brand-light p-3">
                <span className="text-brand-muted">Course Completed</span>
                <span className="font-bold text-brand-dark">
                  {liveSelected.course_completed ? 'Yes' : 'In Progress'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-brand-light p-3">
                <span className="text-brand-muted">Certificate Eligibility</span>
                <span className="font-bold text-brand-primary">
                  {liveSelected.eligible ? 'Eligible' : 'Not Yet Eligible'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-brand-light p-3">
                <span className="text-brand-muted">Payment Status</span>
                <span className="font-bold capitalize text-brand-dark">
                  {liveSelected.payment_status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-brand-light p-3">
                <span className="text-brand-muted">Email Delivery Status</span>
                <span className="font-bold capitalize text-brand-dark">
                  {liveSelected.email_sent_status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* Moniepoint Bank Transfer Details */}
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-tint text-brand-primary">
                <Landmark className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-brand-dark">
                  Certificate Payment Transfer
                </h3>
                <p className="text-xs text-brand-muted">
                  Official TECH565 Bank Account
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3 rounded-xl border border-brand-border bg-brand-light/70 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-brand-muted">Bank</span>
                <span className="font-bold text-brand-dark">Moniepoint</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-muted">Account Number</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-brand-primary">
                    8103273004
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 py-1 text-xs font-semibold text-brand-ink hover:border-brand-primary"
                  >
                    {copiedAcct ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-muted">Account Name</span>
                <span className="font-bold text-brand-dark">
                  TECH565SPHERESKILLS
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-brand-muted">
              Transfer your certificate processing fee to the Moniepoint account
              above, then upload your payment receipt below. Payments are never
              auto-approved and require Admin verification.
            </p>

            {liveSelected.payment_status !== 'approved' && liveSelected.course_id && (
              <OnlineCheckoutButtons
                courseId={liveSelected.course_id}
                purpose="certificate"
                label="Or Pay Certificate Fee Online"
              />
            )}

            {/* Upload or Status Actions */}
            {liveSelected.payment_status === 'approved' ? (
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Payment Approved • Ready for Download
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!USE_MOCK_API) {
                      try {
                        const blob = await certificateService.downloadCertificatePdf(
                          liveSelected.id
                        );
                        if (blob) {
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.href = url;
                          link.download = `${liveSelected.certificate_number}.pdf`;
                          link.click();
                          URL.revokeObjectURL(url);
                          toast.success(
                            `Downloaded official PDF for ${liveSelected.certificate_number}`
                          );
                          return;
                        }
                      } catch {
                        toast.error(
                          'Official PDF download failed. Ensure admin payment verification is complete.'
                        );
                        return;
                      }
                    }
                    toast.success(
                      `Opening print/PDF view for ${liveSelected.certificate_number}`
                    );
                    setTimeout(() => window.print(), 250);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 text-xs font-bold text-white hover:bg-brand-primaryHover"
                >
                  <Download className="h-4 w-4" />
                  Print / Save Certificate (PDF)
                </button>
                <div className="flex items-center justify-center gap-2 text-xs text-brand-muted">
                  <Mail className="h-3.5 w-3.5 text-brand-secondary" />
                  <span>
                    Send to Email Status:{' '}
                    <strong className="capitalize text-brand-dark">
                      {liveSelected.email_sent_status}
                    </strong>
                  </span>
                </div>
              </div>
            ) : liveSelected.payment_status === 'pending_verification' ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <div className="flex items-center gap-2 font-bold">
                  <Clock className="h-4 w-4 text-amber-600" />
                  Pending Verification
                </div>
                <p className="mt-1">
                  Uploaded receipt:{' '}
                  <span className="font-mono font-semibold">
                    {liveSelected.receipt_filename}
                  </span>
                </p>
                <p className="mt-1 text-[11px]">
                  An administrator can verify this receipt in Admin Dashboard →
                  Certificate Payment Verification.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {!USE_MOCK_API && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const checkout = await paymentService.initializeGatewayCheckout({
                            gateway: 'paystack',
                            purpose: 'certificate',
                            course_id: liveSelected.course_id,
                            callback_url: window.location.href,
                          });
                          if (checkout.gateway_checkout_url) {
                            window.location.href = checkout.gateway_checkout_url;
                          }
                        } catch {
                          toast.error('Paystack checkout is not configured on the server.');
                        }
                      }}
                      className="rounded-xl bg-brand-primary px-3 py-2.5 text-xs font-bold text-white hover:bg-brand-primaryHover"
                    >
                      Pay with Paystack
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const checkout = await paymentService.initializeGatewayCheckout({
                            gateway: 'flutterwave',
                            purpose: 'certificate',
                            course_id: liveSelected.course_id,
                            callback_url: window.location.href,
                          });
                          if (checkout.gateway_checkout_url) {
                            window.location.href = checkout.gateway_checkout_url;
                          }
                        } catch {
                          toast.error('Flutterwave checkout is not configured on the server.');
                        }
                      }}
                      className="rounded-xl border border-brand-primary bg-white px-3 py-2.5 text-xs font-bold text-brand-primary hover:bg-brand-tint"
                    >
                      Pay with Flutterwave
                    </button>
                  </div>
                )}
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-brand-secondary/40 bg-brand-light/50 p-5 text-center transition hover:border-brand-primary">
                  <Upload className="h-6 w-6 text-brand-primary" />
                  <span className="mt-2 text-xs font-bold text-brand-dark">
                    Upload Payment Receipt
                  </span>
                  <span className="mt-0.5 text-[11px] text-brand-muted">
                    PNG, JPG or PDF transfer confirmation
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => handleReceiptUpload(liveSelected.id, e)}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Right: Personalized Certificate Preview */}
        <div className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark">
              <ShieldCheck className="h-5 w-5 text-brand-secondary" />
              Personalized Certificate Preview
            </h2>
            <span className="text-xs text-brand-muted">
              Official TECH565 Format
            </span>
          </div>
          <CertificateTemplate
            studentName={liveSelected.student_name}
            courseName={liveSelected.course_name}
            trainingTopics={liveSelected.training_topics}
            completionDate={liveSelected.completion_date}
            certificateNumber={liveSelected.certificate_number}
            signatory={liveSelected.issuer_signatory}
            signatoryRole={liveSelected.issuer_role}
          />
        </div>
      </div>
    </div>
  );
};
