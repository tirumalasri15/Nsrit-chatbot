import React, { useState } from 'react';
import { useNSRITData } from './hooks/useNSRITData';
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
import { LoginModal } from './components/auth/LoginModal';
import { ChatbotDrawer } from './components/ai/ChatbotDrawer';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { ServiceRequest, VerifiedCertificate } from './types';

export function App() {
  const {
    currentUser,
    currentStudent,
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
    loginAsAdmin,
    logout,
    markNotificationRead,
    markAllNotificationsRead,
    getRequestById,
    getCertificateByNumber,
  } = useNSRITData();

  // Navigation State
  const [activeView, setActiveView] = useState<'home' | 'student' | 'admin' | 'verify' | 'guide'>('home');
  const [studentTab, setStudentTab] = useState<string>('dashboard');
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

  // Handlers
  const handleOpenLogin = () => setIsLoginModalOpen(true);
  const handleCloseLogin = () => setIsLoginModalOpen(false);

  const handleStudentLoginSelect = (rollNumber: string) => {
    loginAsStudent(rollNumber);
    setActiveView('student');
    setStudentTab('dashboard');
    setIsLoginModalOpen(false);
  };

  const handleAdminLoginSelect = (adminId: string) => {
    loginAsAdmin(adminId);
    setActiveView('admin');
    setAdminTab('overview');
    setIsLoginModalOpen(false);
  };

  const handleLogout = () => {
    logout();
    setActiveView('home');
    setIsMobileSidebarOpen(false);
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
    if (tab === 'apply') {
      handleOpenApplyModal();
      return;
    }
    if (tab === 'assistant') {
      setIsAssistantOpen(true);
      return;
    }
    if (tab === 'catalog') {
      setActiveView('guide');
      return;
    }
    if (tab === 'faqs') {
      setActiveView('guide');
      return;
    }
    setStudentTab(tab);
    setActiveView('student');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Application Header */}
      <Header
        currentUser={currentUser}
        unreadCount={unreadNotificationsCount}
        notifications={notifications}
        onMarkNotificationRead={markNotificationRead}
        onMarkAllNotificationsRead={markAllNotificationsRead}
        onOpenLogin={handleOpenLogin}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenSearch={() => setIsGlobalSearchOpen(true)}
        onLogout={handleLogout}
        onNavigateHome={() => setActiveView('home')}
        onNavigateVerify={() => handleNavigateVerify()}
        onNavigateServices={() => handleNavigateGuide()}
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
            onNavigateServiceGuide={handleNavigateGuide}
            notices={notices}
          />
        )}

        {/* VIEW 2: PUBLIC VERIFICATION PAGE */}
        {activeView === 'verify' && (
          <PublicVerificationView
            initialCertNumber={verifyTargetCert}
            onOpenCertificatePreview={handleOpenCertificatePreview}
            onBackToHome={() => {
              if (currentUser?.role === 'student') setActiveView('student');
              else if (currentUser?.role === 'admin') setActiveView('admin');
              else setActiveView('home');
            }}
          />
        )}

        {/* VIEW 3: SERVICE GUIDE & FAQS */}
        {activeView === 'guide' && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
            <ServiceGuideView
              initialSelectedServiceId={selectedGuideServiceId}
              onApplyService={handleOpenApplyModal}
              onOpenAssistant={() => setIsAssistantOpen(true)}
            />
          </div>
        )}

        {/* VIEW 4: STUDENT PORTAL */}
        {currentUser?.role === 'student' && currentStudent && activeView === 'student' && (
          <div className="flex-1 flex">
            {/* Student Sidebar */}
            <StudentSidebar
              currentTab={studentTab}
              onSelectTab={handleStudentTabSelect}
              student={currentStudent}
              unreadCount={unreadNotificationsCount}
              onLogout={handleLogout}
              isOpenMobile={isMobileSidebarOpen}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
            />

            {/* Student Body Area (Offset by sidebar width on lg) */}
            <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 max-w-7xl">
              {studentTab === 'dashboard' && (
                <StudentDashboard
                  student={currentStudent}
                  requests={studentRequests}
                  onApplyService={handleOpenApplyModal}
                  onRequestClick={handleRequestClick}
                  onNavigateTab={handleStudentTabSelect}
                />
              )}

              {studentTab === 'requests' && (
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
                  certificates={certificates.filter((c) => c.rollNumber === currentStudent.rollNumber)}
                  onOpenCertificatePreview={handleOpenCertificatePreview}
                  onNavigateVerify={handleNavigateVerify}
                  onApplyService={() => handleOpenApplyModal('pc')}
                />
              )}

              {studentTab === 'track' && (
                <MyRequestsView
                  requests={studentRequests}
                  onRequestClick={handleRequestClick}
                  onApplyService={() => handleOpenApplyModal()}
                  onOpenCertificatePreview={handleOpenCertificatePreview}
                  onOpenReceiptPreview={handleOpenReceiptPreview}
                />
              )}

              {studentTab === 'profile' && (
                <StudentProfileView student={currentStudent} />
              )}
            </main>
          </div>
        )}

        {/* VIEW 5: ADMIN PORTAL */}
        {currentUser?.role === 'admin' && currentAdmin && activeView === 'admin' && (
          <div className="flex-1 flex">
            {/* Admin Sidebar */}
            <AdminSidebar
              currentTab={adminTab}
              onSelectTab={(tab) => {
                setAdminTab(tab);
                setActiveView('admin');
              }}
              admin={currentAdmin}
              pendingCount={requests.filter((r) => r.status === 'Submitted' || r.status === 'Under Verification').length}
              onLogout={handleLogout}
              isOpenMobile={isMobileSidebarOpen}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
            />

            {/* Admin Body Area */}
            <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 max-w-7xl">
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
              />
            </main>
          </div>
        )}
      </div>

      {/* MODALS */}
      {/* 1. Login Modal */}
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
        onLoginAdmin={() => {
          const ok = loginAsAdmin();
          if (ok) {
            setActiveView('admin');
            setAdminTab('overview');
          }
          return ok;
        }}
      />

      {/* 2. Apply Service Modal */}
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

      {/* 3. Request Timeline & Scrutiny Detail Modal */}
      <RequestDetailModal
        request={selectedRequestForDetail}
        isOpen={!!selectedRequestForDetail}
        onClose={() => setSelectedRequestForDetail(null)}
        onOpenCertificatePreview={handleOpenCertificatePreview}
        onOpenReceiptPreview={handleOpenReceiptPreview}
      />

      {/* 4. Official Certificate / Receipt Modal */}
      <CertificatePreviewModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        certificate={previewCertificate}
        receiptRequest={previewReceiptRequest}
        mode={certModalMode}
      />

      {/* 5. EMS AI Chatbot Drawer */}
      <ChatbotDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        student={currentStudent}
        studentRequests={studentRequests}
        students={students}
        notices={notices}
      />

      {/* 6. Global Search Modal */}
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
export default App;
