import React, { useState, useEffect } from 'react';
import { useNSRITData } from './hooks/useNSRITData';
import { Header } from './components/common/Header';
import { LandingPage } from './components/landing/LandingPage';
import { StudentSidebar } from './components/student/StudentSidebar';
import { StudentDashboard } from './components/student/StudentDashboard';
import { MyRequestsView } from './components/student/MyRequestsView';
import { CertificatesView } from './components/student/CertificatesView';
import { StudentProfileView } from './components/student/StudentProfileView';
import { StudentNotificationsView } from './components/student/StudentNotificationsView';
import { StudentAnnouncementsView } from './components/student/StudentAnnouncementsView';
import { StudentApplyView } from './components/student/StudentApplyView';
import { ApplyServiceModal } from './components/student/ApplyServiceModal';
import { RequestDetailModal } from './components/student/RequestDetailModal';
import { CertificatePreviewModal } from './components/student/CertificatePreviewModal';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { StaffSidebar } from './components/staff/StaffSidebar';
import { StaffDashboard } from './components/staff/StaffDashboard';
import { PublicVerificationView } from './components/verification/PublicVerificationView';
import { ServiceGuideView } from './components/info/ServiceGuideView';
import { LoginModal } from './components/auth/LoginModal';
import { ChatbotDrawer } from './components/ai/ChatbotDrawer';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { ServiceRequest, VerifiedCertificate } from './types';

export function App() {
  const {
    currentUser,
    currentStudent,
    currentStaff,
    currentAdmin,
    students,
    requests,
    studentRequests,
    notifications,
    unreadNotificationsCount,
    certificates,
    notices,
    auditLogs,
    loginAsStudent,
    loginAsStaff,
    loginAsAdmin,
    logout,
    resetData,
    markNotificationRead,
    markAllNotificationsRead,
    getRequestById,
    getCertificateByNumber,
  } = useNSRITData();

  // Navigation State
  const [activeView, setActiveView] = useState<'home' | 'student' | 'staff' | 'admin' | 'verify' | 'guide'>('home');
  const [studentTab, setStudentTab] = useState<string>('dashboard');
  const [staffTab, setStaffTab] = useState<string>('dashboard');
  const [adminTab, setAdminTab] = useState<string>('overview');
  const [selectedGuideServiceId, setSelectedGuideServiceId] = useState<string | undefined>();

  // Modals State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [preselectedApplyServiceId, setPreselectedApplyServiceId] = useState<string | undefined>();
  const [selectedRequestForDetail, setSelectedRequestForDetail] = useState<ServiceRequest | null>(null);

  // Certificate / Receipt Modal State
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [previewCertificate, setPreviewCertificate] = useState<VerifiedCertificate | null>(null);
  const [previewReceiptRequest, setPreviewReceiptRequest] = useState<ServiceRequest | null>(null);
  const [certModalMode, setCertModalMode] = useState<'certificate' | 'receipt'>('certificate');

  // Verification Search State
  const [verifyTargetCert, setVerifyTargetCert] = useState<string | undefined>();

  // Mobile Sidebar Toggle
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Global keyboard shortcut (Ctrl+K / Cmd+K) — authenticated portals only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentUser) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentUser]);

  // Handlers
  const handleOpenLogin = () => setIsLoginModalOpen(true);
  const handleCloseLogin = () => setIsLoginModalOpen(false);

  const handleLogout = () => {
    logout();
    setActiveView('home');
    setIsMobileSidebarOpen(false);
  };

  const handleNavigateHome = () => {
    setIsMobileSidebarOpen(false);
    if (currentUser?.role === 'student') {
      setActiveView('student');
      setStudentTab('dashboard');
    } else if (currentUser?.role === 'staff') {
      setActiveView('staff');
      setStaffTab('dashboard');
    } else if (currentUser?.role === 'admin') {
      setActiveView('admin');
      setAdminTab('overview');
    } else {
      setActiveView('home');
    }
  };

  const handleOpenApplyModal = (serviceId?: string) => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setPreselectedApplyServiceId(serviceId);
    setIsApplyModalOpen(true);
  };

  const handleRequestClick = (requestId: string) => {
    const req = getRequestById(requestId) || requests.find((r) => r.id === requestId);
    if (req) {
      setSelectedRequestForDetail(req);
    }
  };

  const handleOpenCertificatePreview = (certNumber: string) => {
    const cert =
      getCertificateByNumber(certNumber) ||
      certificates.find((c) => c.certificateNumber.toLowerCase() === certNumber.toLowerCase());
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
    setVerifyTargetCert(certNumber);
    setActiveView('verify');
    setIsMobileSidebarOpen(false);
  };

  const handleNavigateGuide = (serviceId?: string) => {
    setSelectedGuideServiceId(serviceId);
    setActiveView('guide');
    setIsMobileSidebarOpen(false);
  };

  const handleStudentTabSelect = (tab: string) => {
    if (tab === 'helpdesk') {
      setIsAssistantOpen(true);
      return;
    }
    if (tab === 'guide') {
      handleNavigateGuide();
      return;
    }
    setStudentTab(tab);
    setActiveView('student');
  };

  const handleAdminTabSelect = (tab: string) => {
    if (tab === 'helpdesk') {
      setIsAssistantOpen(true);
      return;
    }
    setAdminTab(tab);
    setActiveView('admin');
  };

  const staffVerificationCount = requests.filter(
    (r) =>
      r.status === 'Submitted' ||
      r.status === 'Under Verification' ||
      r.status === 'Documents Required'
  ).length;
  const pendingApprovalsCount = requests.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Verification'
  ).length;
  const dispatchReadyCount = requests.filter((r) => r.status === 'Ready').length;

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#1F2937] flex flex-col font-sans">
      {/* Top Application Header */}
      <Header
        currentUser={currentUser}
        unreadCount={unreadNotificationsCount}
        notifications={notifications}
        onMarkNotificationRead={markNotificationRead}
        onMarkAllNotificationsRead={() => markAllNotificationsRead()}
        onOpenLogin={handleOpenLogin}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenSearch={() => setIsGlobalSearchOpen(true)}
        onLogout={handleLogout}
        onNavigateHome={handleNavigateHome}
        onNavigateVerify={() => handleNavigateVerify()}
        onNavigateServices={() => handleNavigateGuide()}
        onOpenProfile={() => {
          setStudentTab('profile');
          setActiveView('student');
        }}
        onRequestClick={handleRequestClick}
        onResetData={resetData}
        onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />

      {/* Main App Content Router */}
      <div className="flex-1 flex flex-col">
        {/* VIEW 1: PUBLIC LANDING PAGE */}
        {activeView === 'home' && !currentUser && (
          <LandingPage
            onOpenLogin={handleOpenLogin}
            onOpenAssistant={() => setIsAssistantOpen(true)}
            onNavigateVerify={handleNavigateVerify}
          />
        )}

        {/* VIEW 2: PUBLIC VERIFICATION PAGE */}
        {activeView === 'verify' && (
          <PublicVerificationView
            initialCertNumber={verifyTargetCert}
            onOpenCertificatePreview={handleOpenCertificatePreview}
            onBackToHome={handleNavigateHome}
          />
        )}

        {/* VIEW 3: SERVICE GUIDE & FAQS (Authenticated only) */}
        {activeView === 'guide' && currentUser && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
            <ServiceGuideView
              initialSelectedServiceId={selectedGuideServiceId}
              onApplyService={handleOpenApplyModal}
              onOpenAssistant={() => setIsAssistantOpen(true)}
            />
          </div>
        )}

        {/* VIEW 4: STUDENT PORTAL */}
        {currentUser?.role === 'student' &&
          currentStudent &&
          (activeView === 'student' || activeView === 'home') && (
            <div className="flex-1 flex min-w-0">
              <StudentSidebar
                currentTab={studentTab}
                onSelectTab={handleStudentTabSelect}
                student={currentStudent}
                unreadCount={unreadNotificationsCount}
                isOpenMobile={isMobileSidebarOpen}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
              />

              <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                <div className="max-w-6xl mx-auto">
                  {studentTab === 'dashboard' && (
                    <StudentDashboard
                      student={currentStudent}
                      requests={studentRequests}
                      notices={notices}
                      onApplyService={(serviceId) => {
                        if (serviceId) handleOpenApplyModal(serviceId);
                        else handleStudentTabSelect('apply');
                      }}
                      onRequestClick={handleRequestClick}
                      onNavigateTab={handleStudentTabSelect}
                    />
                  )}

                  {studentTab === 'apply' && (
                    <StudentApplyView
                      onApplyService={(serviceId) => handleOpenApplyModal(serviceId)}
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
                        (c) => c.rollNumber === currentStudent.rollNumber
                      )}
                      onOpenCertificatePreview={handleOpenCertificatePreview}
                      onNavigateVerify={handleNavigateVerify}
                      onApplyService={() => handleOpenApplyModal('pc')}
                    />
                  )}

                  {studentTab === 'announcements' && (
                    <StudentAnnouncementsView
                      notices={notices}
                      onOpenAssistant={() => setIsAssistantOpen(true)}
                    />
                  )}

                  {studentTab === 'notifications' && (
                    <StudentNotificationsView
                      notifications={notifications}
                      onMarkRead={markNotificationRead}
                      onMarkAllRead={() => markAllNotificationsRead()}
                      onRequestClick={handleRequestClick}
                    />
                  )}

                  {studentTab === 'profile' && (
                    <StudentProfileView student={currentStudent} />
                  )}
                </div>
              </main>
            </div>
          )}

        {/* VIEW 5: STAFF PORTAL */}
        {currentUser?.role === 'staff' &&
          currentStaff &&
          (activeView === 'staff' || activeView === 'home') && (
            <div className="flex-1 flex min-w-0">
              <StaffSidebar
                currentTab={staffTab}
                onSelectTab={(tab) => {
                  setStaffTab(tab);
                  setActiveView('staff');
                }}
                staff={currentStaff}
                verificationCount={staffVerificationCount}
                notificationCount={staffVerificationCount}
                isOpenMobile={isMobileSidebarOpen}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
              />

              <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                <div className="max-w-6xl mx-auto">
                  <StaffDashboard
                    staff={currentStaff}
                    requests={requests}
                    certificates={certificates}
                    students={students}
                    auditLogs={auditLogs}
                    currentTab={staffTab}
                    onSelectTab={setStaffTab}
                    onOpenCertificatePreview={handleOpenCertificatePreview}
                    onRequestClick={handleRequestClick}
                  />
                </div>
              </main>
            </div>
          )}

        {/* VIEW 6: COE / ADMIN PORTAL */}
        {currentUser?.role === 'admin' &&
          currentAdmin &&
          (activeView === 'admin' || activeView === 'home') && (
            <div className="flex-1 flex min-w-0">
              <AdminSidebar
                currentTab={adminTab}
                onSelectTab={handleAdminTabSelect}
                admin={currentAdmin}
                pendingCount={pendingApprovalsCount}
                dispatchCount={dispatchReadyCount}
                isOpenMobile={isMobileSidebarOpen}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
              />

              <main className="flex-1 min-w-0 lg:ml-64 px-4 sm:px-6 lg:px-8 py-6">
                <div className="max-w-6xl mx-auto">
                  <AdminDashboard
                    admin={currentAdmin}
                    requests={requests}
                    certificates={certificates}
                    auditLogs={auditLogs}
                    students={students}
                    notices={notices}
                    currentTab={adminTab}
                    onSelectTab={setAdminTab}
                    onOpenCertificatePreview={handleOpenCertificatePreview}
                    onOpenAssistant={() => setIsAssistantOpen(true)}
                  />
                </div>
              </main>
            </div>
          )}
      </div>

      {/* MODALS */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={handleCloseLogin}
        onLoginStudent={(rollNumber) => {
          const ok = loginAsStudent(rollNumber);
          if (ok) {
            setActiveView('student');
            setStudentTab('dashboard');
          }
          return ok;
        }}
        onLoginStaff={() => {
          const ok = loginAsStaff();
          if (ok) {
            setActiveView('staff');
            setStaffTab('dashboard');
          }
          return ok;
        }}
        onLoginAdmin={() => {
          const ok = loginAsAdmin();
          if (ok) {
            setActiveView('admin');
            setAdminTab('overview');
          }
          return ok;
        }}
        onOpenVerify={() => handleNavigateVerify()}
        onOpenAssistant={() => setIsAssistantOpen(true)}
      />

      {currentStudent && (
        <ApplyServiceModal
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          student={currentStudent}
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
        student={currentStudent}
        studentRequests={studentRequests}
        students={students}
        notices={notices}
      />

      {currentUser && (
        <GlobalSearchModal
          isOpen={isGlobalSearchOpen}
          onClose={() => setIsGlobalSearchOpen(false)}
          userRequests={
            currentUser.role === 'admin' || currentUser.role === 'staff'
              ? requests
              : studentRequests
          }
          certificates={
            currentUser.role === 'admin' || currentUser.role === 'staff'
              ? certificates
              : currentStudent
              ? certificates.filter((c) => c.rollNumber === currentStudent.rollNumber)
              : []
          }
          onSelectService={(serviceId) => {
            handleNavigateGuide(serviceId);
          }}
          onSelectRequest={(requestId) => {
            handleRequestClick(requestId);
          }}
          onSelectCertificate={(certNumber) => {
            handleOpenCertificatePreview(certNumber);
          }}
          onSelectFaq={() => {
            handleNavigateGuide();
          }}
        />
      )}
    </div>
  );
}

export default App;
