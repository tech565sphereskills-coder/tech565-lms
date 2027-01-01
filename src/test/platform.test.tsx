import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { PlatformProvider, usePlatform } from '@/context/PlatformContext';
import { COURSES } from '@/data/courses';
import { getModulesForCourse } from '@/data/lmsData';
import { getMergedModulesForCourse } from '@/utils/studyDownloads';
import { CoursesCatalogPage } from '@/pages/public/CoursesCatalogPage';
import { HomePage } from '@/pages/public/HomePage';
import { VerifyCertificatePage } from '@/pages/public/VerifyCertificatePage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AttendancePolicyPage } from '@/pages/public/AttendancePolicyPage';
import { unwrapApiData, unwrapPaginated } from '@/services/api';
import { DRF_ENDPOINTS } from '@/services/endpoints';

const Wrapper: React.FC<{
  children: React.ReactNode;
  initialEntries?: string[];
}> = ({ children, initialEntries }) => (
  <AuthProvider>
    <PlatformProvider>
      <MemoryRouter
        initialEntries={initialEntries}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        {children}
      </MemoryRouter>
    </PlatformProvider>
  </AuthProvider>
);

describe('TECH565 Frontend Core Workflows', () => {
  it('contains all 55 courses across 7 categories with unique course images, prices and curriculums', () => {
    expect(COURSES.length).toBe(55);
    const seenImages = new Set<string>();
    COURSES.forEach((course) => {
      expect(course.image_url).toBe(`/images/courses/${course.slug}.svg`);
      expect(seenImages.has(course.image_url)).toBe(false);
      seenImages.add(course.image_url);
      expect(course.price).toMatch(/^₦/);
      expect(course.curriculum.length).toBeGreaterThanOrEqual(4);
      const modules = getModulesForCourse(course);
      expect(modules.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('filters courses accurately on CoursesCatalogPage', () => {
    render(
      <Wrapper>
        <CoursesCatalogPage />
      </Wrapper>
    );

    const searchInput = screen.getByPlaceholderText(/Search Python, React/i);
    fireEvent.change(searchInput, { target: { value: 'FastAPI' } });
    expect(screen.getByText('FastAPI')).toBeInTheDocument();
    expect(screen.queryByText('Adobe Photoshop')).not.toBeInTheDocument();
  });

  it('verifies approved certificate IDs and rejects unapproved ones', () => {
    render(
      <Wrapper>
        <VerifyCertificatePage />
      </Wrapper>
    );

    expect(
      screen.getByText(/Verified Authentic Credential/i)
    ).toBeInTheDocument();

    const input = screen.getByPlaceholderText(/TECH565-2026-RCT-00419/i);
    fireEvent.change(input, { target: { value: 'TECH565-INVALID-999' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Credential/i }));

    expect(
      screen.getByText(/No Approved Certificate Found/i)
    ).toBeInTheDocument();
  });

  it('never auto-approves uploaded Moniepoint payment receipts on frontend', async () => {
    const TestReceiptProbe: React.FC = () => {
      const { certificates, uploadPaymentReceipt, adminUpdatePaymentStatus } =
        usePlatform();
      const target = certificates.find((c) => c.id === 'cert-2')!;
      return (
        <div>
          <span data-testid="cert-status">{target.payment_status}</span>
          <button
            type="button"
            onClick={() => uploadPaymentReceipt('cert-2', 'receipt.jpg')}
          >
            Upload
          </button>
          <button
            type="button"
            onClick={() => adminUpdatePaymentStatus('cert-2', 'approved')}
          >
            AdminApprove
          </button>
        </div>
      );
    };

    render(
      <Wrapper>
        <TestReceiptProbe />
      </Wrapper>
    );

    expect(screen.getByTestId('cert-status')).toHaveTextContent('unpaid');
    fireEvent.click(screen.getByText('Upload'));
    expect(screen.getByTestId('cert-status')).toHaveTextContent(
      'pending_verification'
    );
    fireEvent.click(screen.getByText('AdminApprove'));
    expect(screen.getByTestId('cert-status')).toHaveTextContent('approved');
  });

  it('validates required student registration fields and course level with Zod', async () => {
    render(
      <Wrapper>
        <RegisterPage />
      </Wrapper>
    );

    expect(screen.getByLabelText(/Course Level/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Beginner' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Intermediate' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Advanced' })).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Create Student Account/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/First name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Last name is required/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Please enter a valid email address/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Please select Beginner, Intermediate, or Advanced/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/You must acknowledge the Attendance & Timetable Policy/i)
      ).toBeInTheDocument();
    });
  });

  it('renders the official Attendance Policy page with the 25% missed-class fee rule', () => {
    render(
      <Wrapper>
        <AttendancePolicyPage />
      </Wrapper>
    );

    expect(
      screen.getByRole('heading', {
        name: /Attendance, Timetable & Missed-Class Fee Policy/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/25%/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Moniepoint/i)).toBeInTheDocument();
  });

  it('tracks course tuition receipts as pending_verification until admin approval and persists to localStorage', () => {
    const TuitionProbe: React.FC = () => {
      const {
        tuitionReceipts,
        uploadCourseTuitionReceipt,
        adminUpdateTuitionStatus,
      } = usePlatform();
      const rec = tuitionReceipts['course-1'];
      return (
        <div>
          <span data-testid="tuition-status">
            {rec ? rec.status : 'none'}
          </span>
          <button
            type="button"
            onClick={() =>
              uploadCourseTuitionReceipt('course-1', 'tuition.pdf', 'Python')
            }
          >
            SubmitTuition
          </button>
          <button
            type="button"
            onClick={() => adminUpdateTuitionStatus('course-1', 'approved')}
          >
            ApproveTuition
          </button>
        </div>
      );
    };

    render(
      <Wrapper>
        <TuitionProbe />
      </Wrapper>
    );

    expect(screen.getByTestId('tuition-status')).toHaveTextContent('none');
    fireEvent.click(screen.getByText('SubmitTuition'));
    expect(screen.getByTestId('tuition-status')).toHaveTextContent(
      'pending_verification'
    );
    fireEvent.click(screen.getByText('ApproveTuition'));
    expect(screen.getByTestId('tuition-status')).toHaveTextContent('approved');
    expect(localStorage.getItem('tech565_platform_state_v1')).toContain(
      'tuition.pdf'
    );
  });

  it('renders WhatsApp Swift Enquiry link (+2348103273004) on the landing page', () => {
    render(
      <Wrapper>
        <HomePage />
      </Wrapper>
    );

    const waLink = screen.getByRole('link', {
      name: /WhatsApp Swift Enquiry \+2348103273004/i,
    });
    expect(waLink).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/2348103273004')
    );
  });

  it('merges instructor-published custom modules and supports two-way messaging', () => {
    const SyncAndMsgProbe: React.FC = () => {
      const {
        courses,
        customModules,
        notifications,
        messages,
        addCustomModule,
        composeMessage,
        sendMessageReply,
      } = usePlatform();
      const merged = getMergedModulesForCourse(courses[0], customModules);
      return (
        <div>
          <span data-testid="merged-count">{merged.length}</span>
          <span data-testid="notif-latest">{notifications[0]?.title}</span>
          <span data-testid="msg-count">{messages.length}</span>
          <span data-testid="first-msg-body">{messages[0]?.body}</span>
          <button
            type="button"
            onClick={() =>
              addCustomModule({
                id: 'mod-custom-test',
                course_id: courses[0].id,
                title: 'Module 99: Custom Lab',
                order: 99,
                lessons: [],
              })
            }
          >
            AddCustomMod
          </button>
          <button
            type="button"
            onClick={() =>
              composeMessage(
                'Instructor',
                'Custom Question',
                'Need lab clarification',
                'Student Test',
                'student'
              )
            }
          >
            ComposeMsg
          </button>
          <button
            type="button"
            onClick={() =>
              sendMessageReply(
                messages[0].id,
                'Thank you for the update!',
                'Student Test'
              )
            }
          >
            ReplyMsg
          </button>
        </div>
      );
    };

    render(
      <Wrapper>
        <SyncAndMsgProbe />
      </Wrapper>
    );

    const initialModCount = Number(
      screen.getByTestId('merged-count').textContent
    );
    const initialMsgCount = Number(screen.getByTestId('msg-count').textContent);

    fireEvent.click(screen.getByText('AddCustomMod'));
    expect(Number(screen.getByTestId('merged-count').textContent)).toBe(
      initialModCount + 1
    );
    expect(screen.getByTestId('notif-latest')).toHaveTextContent(
      /New Module Published/i
    );

    fireEvent.click(screen.getByText('ComposeMsg'));
    expect(Number(screen.getByTestId('msg-count').textContent)).toBe(
      initialMsgCount + 1
    );

    fireEvent.click(screen.getByText('ReplyMsg'));
    expect(screen.getByTestId('first-msg-body')).toHaveTextContent(
      /Thank you for the update!/i
    );
  });

  it('auto-verifies certificate ID from URL query param and paginates catalog sorting', () => {
    render(
      <Wrapper initialEntries={['/verify-certificate?id=TECH565-2026-PYT-00999']}>
        <VerifyCertificatePage />
      </Wrapper>
    );

    expect(
      screen.getByText(/No Approved Certificate Found/i)
    ).toBeInTheDocument();

    render(
      <Wrapper>
        <CoursesCatalogPage />
      </Wrapper>
    );

    expect(screen.getByText(/Showing 1–12 of 55 courses/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Sort courses/i), {
      target: { value: 'title-asc' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Showing 13–24 of 55 courses/i)).toBeInTheDocument();
  });

  it('provisions instructor accounts and toggles user active status cleanly', async () => {
    const DirectoryProbe: React.FC = () => {
      const { instructors, provisionUserAccount, toggleDirectoryUserStatus } =
        usePlatform();
      const added = instructors.find(
        (i) => i.email === 'amina.inst@tech565.edu'
      );
      return (
        <div>
          <span data-testid="inst-count">{instructors.length}</span>
          <span data-testid="inst-status">{added?.status ?? 'none'}</span>
          <button
            type="button"
            onClick={() =>
              void provisionUserAccount({
                first_name: 'Amina',
                last_name: 'Yusuf',
                email: 'amina.inst@tech565.edu',
                role: 'instructor',
                password: 'StrongPassword123',
              })
            }
          >
            AddInst
          </button>
          <button
            type="button"
            disabled={!added}
            onClick={() =>
              added && toggleDirectoryUserStatus(added.id, 'instructor')
            }
          >
            ToggleInst
          </button>
        </div>
      );
    };

    render(
      <Wrapper>
        <DirectoryProbe />
      </Wrapper>
    );

    const beforeCount = Number(
      screen.getByTestId('inst-count').textContent
    );
    fireEvent.click(screen.getByText('AddInst'));

    await waitFor(() => {
      expect(Number(screen.getByTestId('inst-count').textContent)).toBe(
        beforeCount + 1
      );
      expect(screen.getByTestId('inst-status')).toHaveTextContent('active');
    });

    fireEvent.click(screen.getByText('ToggleInst'));
    expect(screen.getByTestId('inst-status')).toHaveTextContent('inactive');
  });

  it('aligns DRF endpoint routes and unwraps DRF envelopes cleanly', () => {
    expect(DRF_ENDPOINTS.assignments.list).toBe('/assignments/');
    expect(DRF_ENDPOINTS.assignments.start('abc')).toBe('/assignments/abc/start/');
    expect(DRF_ENDPOINTS.courses.curriculum('c1')).toBe('/courses/c1/curriculum/');
    expect(DRF_ENDPOINTS.grading.override('g1')).toBe('/grading/grades/g1/override/');
    expect(DRF_ENDPOINTS.grading.release('g1')).toBe('/grading/grades/g1/release/');
    expect(DRF_ENDPOINTS.exams.list).toBe('/examinations/');
    expect(DRF_ENDPOINTS.ai.generateQuestions).toBe('/ai/generate-questions/');
    expect(DRF_ENDPOINTS.payments.createCertificate).toBe('/payments/certificate/');
    expect(DRF_ENDPOINTS.payments.checkout).toBe('/payments/checkout/');
    expect(DRF_ENDPOINTS.payments.paystackWebhook).toBe('/payments/webhooks/paystack/');
    expect(DRF_ENDPOINTS.payments.flutterwaveWebhook).toBe('/payments/webhooks/flutterwave/');
    expect(DRF_ENDPOINTS.payments.uploadReceipt('p1')).toBe('/payments/p1/upload-receipt/');
    expect(DRF_ENDPOINTS.payments.adminApprove('p1')).toBe('/admin/payments/p1/approve/');
    expect(DRF_ENDPOINTS.siteSettings.public).toBe('/site-settings/');
    expect(DRF_ENDPOINTS.siteSettings.admin).toBe('/admin/site-settings/');
    expect(DRF_ENDPOINTS.notifications.list).toBe('/notifications/');
    expect(DRF_ENDPOINTS.messaging.messages).toBe('/messages/');
    expect(DRF_ENDPOINTS.contact.submit).toBe('/contact/');
    expect(DRF_ENDPOINTS.admin.dashboard).toBe('/admin/dashboard/');

    const wrappedObj = unwrapApiData<{ id: string }>({
      success: true,
      message: 'OK',
      data: { id: 'item-1' },
    });
    expect(wrappedObj.id).toBe('item-1');

    const paginated = unwrapPaginated<{ id: string }>({
      count: 2,
      next: null,
      previous: null,
      results: [{ id: 'a' }, { id: 'b' }],
    });
    expect(paginated).toHaveLength(2);
  });
});
