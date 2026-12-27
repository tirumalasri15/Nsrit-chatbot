import React, { useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useNSRITData } from './hooks/useNSRITData';
import { AuthProvider, useAuth, type AuthRole } from './context/AuthContext';
import { Header } from './components/common/Header';
import { LandingPage } from './components/landing/LandingPage';
import { StudentSidebar } from './components/student/StudentSidebar';
import { StudentDashboard } from './components/student/StudentDashboard';
import { MyRequestsView } from './components/student/MyRequestsView';
import { CertificatesView } from './components/student/CertificatesView';
import { StudentProfileView } from './components/student/StudentProfileView';
import { StudentAnnouncementsView } from './components/student/StudentAnnouncementsView';
import { StudentNotificationsView } from './components/student/StudentNotificationsView';
import { StudentApplyView } from './components/student/StudentApplyView';
import { ApplyServiceModal } from './components/student/ApplyServiceModal';
import { RequestDetailModal } from './components/student/RequestDetailModal';
import { CertificatePreviewModal } from './components/student/CertificatePreviewModal';
import { StaffSidebar } from './components/staff/StaffSidebar';
import { StaffDashboard } from './components/staff/StaffDashboard';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PublicVerificationView } from './components/verification/PublicVerificationView';
import { ServiceGuideView } from './components/info/ServiceGuideView';
import { RoleLoginPage } from './components/auth/RoleLoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ForbiddenPage, NotFoundPage } from './components/auth/StatusPages';
import { ChatbotDrawer } from './components/ai/ChatbotDrawer';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import type {
  AdminProfile,
  ServiceRequest,
  StaffProfile,
  StudentProfile,
  VerifiedCertificate,
} from './types';

function VerifyRouteView({
  onOpenCertificatePreview,
  onBack,
}: {
  onOpenCertificatePreview: (certNumber: string) => void;
  onBack: () => void;
}) {
  const [searchParams] = useSearchParams();
  const certParam = searchParams.get('cert') || undefined;
  return (
    <PublicVerificationView
      initialCertNumber={certParam}
      onOpenCertificatePreview={onOpenCertificatePreview}
      onBackToHome={onBack}
    />
  );
}

function AppShell() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const {
    branches,
    services,
    students,
    requests,
    notifications,
    unreadNotificationsCount,
    certificates,
    circulars,
    notices,
    auditLogs,
    markNotificationRead,
    markAllNotificationsRead,
    getRequestById,
    getCertificateByNumber,
  } = useNSRITData();

  const [studentTab, setStudentTab] = useState<string>('dashboard');
  const [staffTab, setStaffTab] = useState<string>('dashboard');
  const [adminTab, setAdminTab] = useState<string>('overview');
  const [selectedGuideServiceId, setSelectedGuideServiceId] = useState<string | undefined>();

  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [preselectedApplyServiceId, setPreselectedApplyServiceId] = useState<string | undefined>();
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const selectedRequestForDetail = useMemo(
    () => (selectedRequestId ? getRequestById(selectedRequestId) || null : null),
    [selectedRequestId, getRequestById]
  );

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [previewCertificate, setPreviewCertificate] = useState<VerifiedCertificate | null>(null);
  const [previewReceiptRequest, setPreviewReceiptRequest] = useState<ServiceRequest | null>(null);
  const [certModalMode, setCertModalMode] = useState<'certificate' | 'receipt'>('certificate');

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Global keyboard shortcut: Cmd/Ctrl + K for Search (authenticated only)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!profile) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile]);

  // Derive StudentProfile for Student Portal & Chatbot from authenticated profile + existing store data
  const activeStudent: StudentProfile | null = useMemo(() => {
    if (!profile || profile.role !== 'student') return null;
    const matched = profile.roll_number
      ? students.find((s) => s.rollNumber.toUpperCase() === profile.roll_number!.toUpperCase())
      : undefined;
    if (matched) return matched;
    return {
      id: profile.id,
      rollNumber: profile.roll_number || 'UNASSIGNED',
      name: profile.full_name || 'NSRIT Student',
      fatherName: 'Not Recorded',
      dob: 'Not Recorded',
      gender: 'Not Specified',
      branch: profile.branch_code || 'Engineering',
      branchCode: profile.branch_code || 'GEN',
      year: 'Current Student',
      regulation: 'AR20',
      college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
      email: profile.email || '',
      phone: profile.phone || '',
      cgpa: 0,
      admissionYear: '',
      completionYear: '',
      address: 'Visakhapatnam, Andhra Pradesh',
      section: '-',
    };
  }, [profile, students]);

  // Derive StaffProfile for Staff Verification Portal
  const activeStaff: StaffProfile | null = useMemo(() => {
    if (!profile || profile.role !== 'staff') return null;
    return {
      id: profile.id,
      name: profile.full_name || 'Examination Staff',
      email: profile.email || '',
      employeeId: profile.id.slice(0, 8).toUpperCase(),
      designation: 'Examination Verifying Officer',
      department: 'Examination Cell',
      role: 'staff',
      phone: profile.phone || '',
    };
  }, [profile]);

  // Derive AdminProfile for CoE Portal
  const activeAdmin: AdminProfile | null = useMemo(() => {
    if (!profile || profile.role !== 'coe') return null;
    return {
      id: profile.id,
      name: profile.full_name || 'Controller of Examinations',
      email: profile.email || '',
      employeeId: profile.id.slice(0, 8).toUpperCase(),
      designation: 'Controller of Examinations',
      department: 'Examination Cell',
      role: 'admin',
      phone: profile.phone || '',
    };
  }, [profile]);

  const studentRequests = useMemo(() => {
    if (!activeStudent) return [];
    return requests.filter(
      (r) =>
        r.studentId === activeStudent.id ||
        r.rollNumber.toUpperCase() === activeStudent.rollNumber.toUpperCase()
    );
  }, [activeStudent, requests]);

  const verificationQueueCount = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === 'Submitted' ||
          r.status === 'Under Verification' ||
          r.status === 'Documents Required'
      ).length,
    [requests]
  );

  const pendingApprovalsCount = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === 'Submitted' ||
          r.status === 'Under Verification' ||
          r.status === 'Approved'
      ).length,
    [requests]
  );

  const dispatchReadyCount = useMemo(
    () => requests.filter((r) => r.status === 'Ready').length,
    [requests]
  );

  const handleLogout = async () => {
    await signOut();
    setIsMobileSidebarOpen(false);
    navigate('/', { replace: true });
  };

  const handleOpenApplyModal = (serviceId?: string) => {
    if (!profile || profile.role !== 'student') {
      navigate('/login/student');
      return;
    }
    setPreselectedApplyServiceId(serviceId);
    setIsApplyModalOpen(true);
  };

  const handleRequestClick = (requestId: string) => {
    const req = getRequestById(requestId);
    if (req) {
      setSelectedRequestId(req.id);
    }
  };

  const handleOpenCertificatePreview = (certNumber: string) => {
    const cert = getCertificateByNumber(certNumber);
    if (cert) {
      setPreviewCertificate(cert);
      setCertModalMode('certificate');
      setCertModalOpen(true);
    }
  };

  const handleOpenReceiptPreview = (request: ServiceRequest) => {
    setPreviewReceiptRequest(request);
    setCertModalMode('receipt');
    setCertModalOpen(true);
  };

  const handleNavigateVerify = (certNumber?: string) => {
    setIsMobileSidebarOpen(false);
    navigate(certNumber ? `/verify?cert=${encodeURIComponent(certNumber)}` : '/verify');
  };

  const handleNavigateGuide = (serviceId?: string) => {
    setSelectedGuideServiceId(serviceId);
    setIsMobileSidebarOpen(false);
    navigate('/guide');
  };

  const handleStudentTabSelect = (tab: string) => {
    if (tab === 'helpdesk' || tab === 'assistant') {
      setIsAssistantOpen(true);
      return;
    }
    if (tab === 'catalog' || tab === 'faqs') {
      navigate('/guide');
      return;
    }
    setStudentTab(tab);
    navigate('/student');
  };

  const handleAdminTabSelect = (tab: string) => {
    if (tab === 'helpdesk') {
      setIsAssistantOpen(true);
      return;
    }
    setAdminTab(tab);
  };

  const renderRoleBanner = (role: AuthRole) => {
    const labelMap: Record<AuthRole, string> = {
      student: 'Student Portal',
      staff: 'Examination Staff Portal',
      coe: 'Controller of Examinations (CoE) Portal',
    };
    const pillClass: Record<AuthRole, string> = {
      student: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      staff: 'bg-teal-50 text-teal-800 border-teal-200',
      coe: 'bg-amber-50 text-amber-900 border-amber-300',
    };
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#E5EAF1] px-4 py-2.5 shadow-[0_1px_2px_rgba(30,58,95,0.03)]">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" />
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${pillClass[role]}`}>
            Role: {labelMap[role]}
          </span>
          {profile?.email && (
            <span className="text-xs text-[#64748B] hidden sm:inline">{profile.email}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F7FB] hover:bg-[#DC5454]/10 hover:text-[#DC5454] text-[#1F2937] text-xs font-semibold border border-[#E5EAF1] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#1F2937] flex flex-col font-sans selection:bg-[#3156A5] selection:text-white">
      <Header
        role={profile?.role || null}
        student={activeStudent}
        admin={activeStaff || activeAdmin}
        notifications={notifications}
        unreadCount={unreadNotificationsCount}
        onMarkNotificationRead={markNotificationRead}
        onMarkAllNotificationsRead={markAllNotificationsRead}
        onOpenSearch={() => setIsGlobalSearchOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenProfile={() => {
          setStudentTab('profile');
          navigate('/student');
        }}
        onOpenLoginModal={() => navigate('/login/student')}
        onLogout={handleLogout}
        onToggleSidebar={profile ? () => setIsMobileSidebarOpen((prev) => !prev) : undefined}
        onRequestClick={handleRequestClick}
        onNavigateHome={() => navigate('/')}
        onNavigatePublicVerification={() => handleNavigateVerify()}
      />

      <div className="flex-1 flex flex-col">
        <Routes>
          <Route
            path="/"
            element={
              <LandingPage
                onOpenLogin={() => navigate('/login/student')}
                onOpenAssistant={() => setIsAssistantOpen(true)}
                onNavigateVerify={handleNavigateVerify}
              />
            }
          />

          <Route
            path="/verify"
            element={
              <VerifyRouteView
                onOpenCertificatePreview={handleOpenCertificatePreview}
                onBack={() => navigate(profile ? `/${profile.role}` : '/')}
              />
            }
          />

          <Route
            path="/guide"
            element={
              profile ? (
                <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                  <ServiceGuideView
                    initialSelectedServiceId={selectedGuideServiceId}
                    onApplyService={handleOpenApplyModal}
                    onOpenAssistant={() => setIsAssistantOpen(true)}
                  />
                </div>
              ) : (
                <Navigate to="/login/student" replace />
              )
            }
          />

          <Route path="/login/student" element={<RoleLoginPage role="student" />} />
          <Route path="/login/staff" element={<RoleLoginPage role="staff" />} />
          <Route path="/login/coe" element={<RoleLoginPage role="coe" />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/student/*"
            element={
              <ProtectedRoute allowedRole="student">
                {activeStudent ? (
                  <div className="flex-1 flex min-w-0">
                    <StudentSidebar
                      currentTab={studentTab}
                      onSelectTab={handleStudentTabSelect}
                      student={activeStudent}
                      unreadCount={unreadNotificationsCount}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />

                    <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                      <div className="max-w-6xl mx-auto">
                        {renderRoleBanner('student')}

                        {studentTab === 'dashboard' && (
                          <StudentDashboard
                            student={activeStudent}
                            requests={studentRequests}
                            notices={notices}
                            onApplyService={(serviceId) => {
                              if (serviceId) handleOpenApplyModal(serviceId);
                              else setStudentTab('apply');
                            }}
                            onRequestClick={handleRequestClick}
                            onNavigateTab={handleStudentTabSelect}
                          />
                        )}

                        {studentTab === 'apply' && (
                          <StudentApplyView
                            services={services}
                            onApplyService={(id) => handleOpenApplyModal(id)}
                          />
                        )}

                        {(studentTab === 'requests' || studentTab === 'track') && (
                          <MyRequestsView
                            requests={studentRequests}
                            onRequestClick={handleRequestClick}
                            onApplyService={() => handleOpenApplyModal()}
                            onOpenCertificatePreview={handleOpenCertificatePreview}
                            onOpenReceiptPreview={handleOpenReceiptPreview}
                          />
                        )}

                        {studentTab === 'certificates' && (
                          <CertificatesView
                            certificates={certificates.filter(
                              (c) =>
                                c.rollNumber.toUpperCase() === activeStudent.rollNumber.toUpperCase()
                            )}
                            onOpenCertificatePreview={handleOpenCertificatePreview}
                            onNavigateVerify={handleNavigateVerify}
                            onApplyService={() => handleOpenApplyModal('pc')}
                          />
                        )}

                        {studentTab === 'announcements' && (
                          <StudentAnnouncementsView
                            notices={notices}
                            circulars={circulars}
                            onOpenAssistant={() => setIsAssistantOpen(true)}
                          />
                        )}

                        {studentTab === 'guide' && (
                          <ServiceGuideView
                            initialSelectedServiceId={selectedGuideServiceId}
                            onApplyService={handleOpenApplyModal}
                            onOpenAssistant={() => setIsAssistantOpen(true)}
                          />
                        )}

                        {studentTab === 'notifications' && (
                          <StudentNotificationsView
                            notifications={notifications}
                            onMarkRead={markNotificationRead}
                            onMarkAllRead={markAllNotificationsRead}
                            onRequestClick={handleRequestClick}
                          />
                        )}

                        {studentTab === 'profile' && (
                          <StudentProfileView student={activeStudent} />
                        )}
                      </div>
                    </main>
                  </div>
                ) : (
                  <Navigate to="/login/student" replace />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/staff/*"
            element={
              <ProtectedRoute allowedRole="staff">
                {activeStaff ? (
                  <div className="flex-1 flex min-w-0">
                    <StaffSidebar
                      currentTab={staffTab}
                      onSelectTab={setStaffTab}
                      staff={activeStaff}
                      verificationCount={verificationQueueCount}
                      notificationCount={unreadNotificationsCount}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />
                    <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                      <div className="max-w-6xl mx-auto">
                        {renderRoleBanner('staff')}
                        <StaffDashboard
                          staff={activeStaff}
                          requests={requests}
                          certificates={certificates}
                          students={students}
                          auditLogs={auditLogs}
                          notifications={notifications}
                          onMarkNotificationRead={markNotificationRead}
                          onMarkAllNotificationsRead={markAllNotificationsRead}
                          currentTab={staffTab}
                          onSelectTab={setStaffTab}
                          onOpenCertificatePreview={handleOpenCertificatePreview}
                          onRequestClick={handleRequestClick}
                        />
                      </div>
                    </main>
                  </div>
                ) : (
                  <Navigate to="/login/staff" replace />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/coe/*"
            element={
              <ProtectedRoute allowedRole="coe">
                {activeAdmin ? (
                  <div className="flex-1 flex min-w-0">
                    <AdminSidebar
                      currentTab={adminTab}
                      onSelectTab={handleAdminTabSelect}
                      admin={activeAdmin}
                      pendingCount={pendingApprovalsCount}
                      dispatchCount={dispatchReadyCount}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />
                    <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                      <div className="max-w-6xl mx-auto">
                        {renderRoleBanner('coe')}
                        <AdminDashboard
                          admin={activeAdmin}
                          requests={requests}
                          certificates={certificates}
                          auditLogs={auditLogs}
                          students={students}
                          notices={notices}
                          circulars={circulars}
                          branches={branches}
                          services={services}
                          currentTab={adminTab}
                          onSelectTab={handleAdminTabSelect}
                          onOpenCertificatePreview={handleOpenCertificatePreview}
                          onOpenAssistant={() => setIsAssistantOpen(true)}
                          onRequestClick={handleRequestClick}
                        />
                      </div>
                    </main>
                  </div>
                ) : (
                  <Navigate to="/login/coe" replace />
                )}
              </ProtectedRoute>
            }
          />

          <Route path="/forbidden" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      {activeStudent && (
        <ApplyServiceModal
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          student={activeStudent}
          services={services}
          initialServiceId={preselectedApplyServiceId}
          onSuccess={(req) => {
            setSelectedRequestId(req.id);
            setStudentTab('requests');
          }}
        />
      )}

      <RequestDetailModal
        request={selectedRequestForDetail}
        isOpen={!!selectedRequestForDetail}
        onClose={() => setSelectedRequestId(null)}
        onOpenCertificatePreview={handleOpenCertificatePreview}
        onOpenReceiptPreview={handleOpenReceiptPreview}
      />

      <CertificatePreviewModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        certificate={previewCertificate}
        receiptRequest={previewReceiptRequest}
        mode={certModalMode}
      />

      <ChatbotDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        student={activeStudent}
        studentRequests={studentRequests}
        students={profile?.role === 'staff' || profile?.role === 'coe' ? students : []}
        notices={notices}
      />

      <GlobalSearchModal
        isOpen={isGlobalSearchOpen}
        onClose={() => setIsGlobalSearchOpen(false)}
        userRequests={profile?.role === 'student' ? studentRequests : requests}
        certificates={certificates}
        onSelectService={(serviceId) => {
          handleNavigateGuide(serviceId);
        }}
        onSelectRequest={(requestId) => {
          handleRequestClick(requestId);
        }}
        onSelectCertificate={(certNumber) => {
          handleOpenCertificatePreview(certNumber);
        }}
      />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
