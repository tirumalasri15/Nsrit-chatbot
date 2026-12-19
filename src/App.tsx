import React, { useMemo, useState } from 'react';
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
import { ApplyServiceModal } from './components/student/ApplyServiceModal';
import { RequestDetailModal } from './components/student/RequestDetailModal';
import { CertificatePreviewModal } from './components/student/CertificatePreviewModal';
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
import type { AdminProfile, ServiceRequest, StudentProfile, VerifiedCertificate } from './types';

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
    students,
    requests,
    notifications,
    certificates,
    notices,
    auditLogs,
    getRequestById,
    getCertificateByNumber,
  } = useNSRITData();

  const [studentTab, setStudentTab] = useState<string>('dashboard');
  const [adminTab, setAdminTab] = useState<string>('overview');
  const [selectedGuideServiceId, setSelectedGuideServiceId] = useState<string | undefined>();

  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [preselectedApplyServiceId, setPreselectedApplyServiceId] = useState<string | undefined>();
  const [selectedRequestForDetail, setSelectedRequestForDetail] = useState<ServiceRequest | null>(null);

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [previewCertificate, setPreviewCertificate] = useState<VerifiedCertificate | null>(null);
  const [previewReceiptRequest, setPreviewReceiptRequest] = useState<ServiceRequest | null>(null);
  const [certModalMode, setCertModalMode] = useState<'certificate' | 'receipt'>('certificate');

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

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

  // Derive AdminProfile for Staff / CoE portals
  const activeOfficer: AdminProfile | null = useMemo(() => {
    if (!profile || (profile.role !== 'staff' && profile.role !== 'coe')) return null;
    return {
      id: profile.id,
      name: profile.full_name || 'Examination Officer',
      email: profile.email || '',
      employeeId: profile.id.slice(0, 8).toUpperCase(),
      designation:
        profile.role === 'coe' ? 'Controller of Examinations' : 'Examination Administrator',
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

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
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
      setSelectedRequestForDetail(req);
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
    if (tab === 'apply') {
      handleOpenApplyModal();
      return;
    }
    if (tab === 'assistant') {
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

  const renderRoleBanner = (role: AuthRole) => {
    const labelMap: Record<AuthRole, string> = {
      student: 'Student Portal',
      staff: 'Examination Staff Portal',
      coe: 'Controller of Examinations (CoE) Portal',
    };
    const pillClass: Record<AuthRole, string> = {
      student: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      staff: 'bg-teal-100 text-teal-800 border-teal-200',
      coe: 'bg-amber-100 text-amber-900 border-amber-300',
    };
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-slate-600" />
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${pillClass[role]}`}>
            Role: {labelMap[role]}
          </span>
          {profile?.email && (
            <span className="text-xs text-slate-500 hidden sm:inline">{profile.email}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold border border-slate-200 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      <Header
        role={profile?.role || null}
        student={activeStudent}
        admin={activeOfficer}
        notifications={notifications}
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
                onNavigateServiceGuide={handleNavigateGuide}
                notices={notices}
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
              <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
                <ServiceGuideView
                  initialSelectedServiceId={selectedGuideServiceId}
                  onApplyService={handleOpenApplyModal}
                  onOpenAssistant={() => setIsAssistantOpen(true)}
                />
              </div>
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
                  <div className="flex-1 flex">
                    <StudentSidebar
                      currentTab={studentTab}
                      onSelectTab={handleStudentTabSelect}
                      student={activeStudent}
                      unreadCount={unreadNotificationsCount}
                      onLogout={handleLogout}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />

                    <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 max-w-7xl">
                      {renderRoleBanner('student')}

                      {studentTab === 'dashboard' && (
                        <StudentDashboard
                          student={activeStudent}
                          requests={studentRequests}
                          onApplyService={handleOpenApplyModal}
                          onRequestClick={handleRequestClick}
                          onNavigateTab={handleStudentTabSelect}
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
                            (c) => c.rollNumber.toUpperCase() === activeStudent.rollNumber.toUpperCase()
                          )}
                          onOpenCertificatePreview={handleOpenCertificatePreview}
                          onNavigateVerify={handleNavigateVerify}
                          onApplyService={() => handleOpenApplyModal('pc')}
                        />
                      )}

                      {studentTab === 'profile' && (
                        <StudentProfileView student={activeStudent} />
                      )}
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
                {activeOfficer ? (
                  <div className="flex-1 flex">
                    <AdminSidebar
                      currentTab={adminTab}
                      onSelectTab={setAdminTab}
                      admin={activeOfficer}
                      pendingCount={
                        requests.filter(
                          (r) => r.status === 'Submitted' || r.status === 'Under Verification'
                        ).length
                      }
                      onLogout={handleLogout}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />
                    <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 max-w-7xl">
                      {renderRoleBanner('staff')}
                      <AdminDashboard
                        admin={activeOfficer}
                        requests={requests}
                        certificates={certificates}
                        auditLogs={auditLogs}
                        students={students}
                        notices={notices}
                        currentTab={adminTab}
                        onSelectTab={setAdminTab}
                        onOpenCertificatePreview={handleOpenCertificatePreview}
                      />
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
                {activeOfficer ? (
                  <div className="flex-1 flex">
                    <AdminSidebar
                      currentTab={adminTab}
                      onSelectTab={setAdminTab}
                      admin={activeOfficer}
                      pendingCount={
                        requests.filter(
                          (r) => r.status === 'Submitted' || r.status === 'Under Verification'
                        ).length
                      }
                      onLogout={handleLogout}
                      isOpenMobile={isMobileSidebarOpen}
                      onCloseMobile={() => setIsMobileSidebarOpen(false)}
                    />
                    <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 max-w-7xl">
                      {renderRoleBanner('coe')}
                      <AdminDashboard
                        admin={activeOfficer}
                        requests={requests}
                        certificates={certificates}
                        auditLogs={auditLogs}
                        students={students}
                        notices={notices}
                        currentTab={adminTab}
                        onSelectTab={setAdminTab}
                        onOpenCertificatePreview={handleOpenCertificatePreview}
                      />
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
          initialServiceId={preselectedApplyServiceId}
          onSuccess={(req) => {
            setSelectedRequestForDetail(req);
            setStudentTab('requests');
          }}
        />
      )}

      <RequestDetailModal
        request={selectedRequestForDetail}
        isOpen={!!selectedRequestForDetail}
        onClose={() => setSelectedRequestForDetail(null)}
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
        students={students}
        notices={notices}
      />

      <GlobalSearchModal
        isOpen={isGlobalSearchOpen}
        onClose={() => setIsGlobalSearchOpen(false)}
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
