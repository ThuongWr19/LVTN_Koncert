// routes/index.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import AuthLayout from "../components/layout/AuthLayout";
import HomePage from "../pages/Home/Home";
import SignInPage from "../pages/Auth/SignIn";
import SignUpPage from "../pages/Auth/SignUp";
import VerifyOtpPage from "../pages/Auth/VerifyOTP";
import ForgotPasswordPage from "../pages/Auth/ForgotPassword";
import ResetPasswordPage from "../pages/Auth/ResetPassword";
import AccountPage from "../pages/Account/Account";
import BecomeOrganizerPage from "../pages/Organizer/BecomeOrganizerPage";
import AdminLayout from "../components/layout/AdminLayout";
import DashboardPage from "../pages/Admin/Dashboard";
import UserManagementPage from "../pages/Admin/UserManagement";
import AdminOrganizerDetail from "../pages/Admin/AdminOrganizerDetail";
import OrganizerManagementPage from "../pages/Admin/OrganizerManagement";
import EventApprovalPage from "../pages/Admin/EventApproval";
import AdminEventDetailPage from "../pages/Admin/AdminEventDetail";
import VenueCategoryPage from "../pages/Admin/VenueCategory";
import PlatformFeesPage from "../pages/Admin/SystemSettings/PlatformFees";
import SystemSettingsPage from "../pages/Admin/SystemSettings/SystemSettings";
import AuditLogsPage from "../pages/Admin/AuditLogs";
import ArtistManagement from "../pages/Admin/ArtistManagement";
import FinanceManagement from "../pages/Admin/FinanceManagement";
import ReportManagement from "../pages/Admin/ReportManagement";
import DisputeManagement from "../pages/Admin/DisputeManagement";
import AdvertisementPackages from "../pages/Admin/AdvertisementPackages";
import AdminVouchers from "../pages/Admin/AdminVouchers";
import OrderManagement from "../pages/Admin/OrderManagement";
import ResaleManagementPage from "../pages/Admin/ResaleManagement";
import OrganizerLayout from "../components/layout/OrganizerLayout";
import OrgDashboardPage from "../pages/Organizer/DashboardPage";
import EventsPage from "../pages/Organizer/EventsPage";
import StaffPage from "../pages/Organizer/StaffPage";
import FinancePage from "../pages/Organizer/FinancePage";
import OrganizerProfilePage from "../pages/Organizer/OrganizerProfilePage.jsx";
import NotFound from "../pages/NotFound/NotFound";
import EventFormPage from "../pages/Organizer/EventFormPage.jsx";
import EventTicketsPage from "../pages/Organizer/EventTicketsPage.jsx";
import EventSeatmapDesigner from "../pages/Organizer/EventSeatmapDesigner.jsx";
import SeatmapDesigner from "../pages/Admin/SeatmapDesigner";
import EventDetailPage from "../pages/Event/EventDetailPage.jsx";
import SeatingChartPage from "../pages/Event/SeatingChartPage.jsx";
import EventPromoCodesPage from "../pages/Organizer/EventPromoCodesPage.jsx";
import EventGuestListPage from "../pages/Organizer/EventGuestListPage.jsx";
import EventAttendeesPage from "../pages/Organizer/EventAttendeesPage.jsx";
import EventDashboardPage from "../pages/Organizer/EventDashboardPage.jsx";
import EventScannerPage from "../pages/Organizer/EventScannerPage.jsx";
import EventScannerSettingsPage from "../pages/Organizer/EventScannerSettingsPage.jsx";
import EventManagementLayout from "../pages/Organizer/EventManagementLayout.jsx";
import EventAdvertisementPage from "../pages/Organizer/EventAdvertisementPage.jsx";
import SearchPage from "../pages/Search/SearchPage.jsx";
import ArtistDetailPage from "../pages/Artist/ArtistDetailPage.jsx";
import OrganizerDetailPage from "../pages/Organizer/OrganizerDetailPage.jsx";
import CheckoutPage from "../pages/Checkout/CheckoutPage.jsx";
import PaymentSuccess from "../pages/Checkout/PaymentSuccess.jsx";
import ArtistsOrganizersPage from "../pages/Artist/ArtistsOrganizersPage.jsx";
import ResaleMartketPage from "../pages/Resale/ResaleMartketPage.jsx";
import MaintenancePage from "../pages/Maintenance/MaintenancePage.jsx";

// Static Pages
import AboutUs from "../pages/Static/AboutUs.jsx";
import TermsOfService from "../pages/Static/TermsOfService.jsx";
import DataPolicy from "../pages/Static/DataPolicy.jsx";
import HelpCenter from "../pages/Static/HelpCenter.jsx";

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/maintenance" element={<MaintenancePage />} />
            {/* Public routes */}
            <Route element={<PublicRoute />}>
                <Route element={<AuthLayout />}>
                    <Route path="/signin" element={<SignInPage />} />
                    <Route path="/signup" element={<SignUpPage />} />
                    <Route path="/verify-otp" element={<VerifyOtpPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                </Route>
            </Route>

            {/* Static Pages */}
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/privacy-policy" element={<DataPolicy />} />
            <Route path="/help-center" element={<HelpCenter />} />

            {/* Public details */}
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/seating" element={<SeatingChartPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/artists-organizers" element={<ArtistsOrganizersPage />} />
            <Route path="/artists/:id" element={<ArtistDetailPage />} />
            <Route path="/organizers/:id" element={<OrganizerDetailPage />} />

            {/* Protected routes - user */}
            <Route element={<ProtectedRoute />}>
                <Route path="/account" element={<AccountPage />} />
                <Route path="/become" element={<BecomeOrganizerPage />} />

                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/checkout/payment/:id" element={<CheckoutPage />} />
                <Route path="/payment/success" element={<PaymentSuccess />} />
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="users" element={<UserManagementPage />} />
                    <Route path="organizers" element={<OrganizerManagementPage />} />
                    <Route path="organizers/:id" element={<AdminOrganizerDetail />} />
                    <Route path="events" element={<EventApprovalPage />} />
                    <Route path="events/:id" element={<AdminEventDetailPage />} />
                    <Route path="artists" element={<ArtistManagement />} />
                    <Route path="venue-category" element={<VenueCategoryPage />} />
                    <Route path="resale" element={<ResaleManagementPage />} />
                    <Route path="system-settings" element={<SystemSettingsPage />} />
                    <Route path="audit-logs" element={<AuditLogsPage />} />
                    <Route path="platform-fees" element={<PlatformFeesPage />} />
                    <Route path="advertisements" element={<AdvertisementPackages />} />
                    <Route path="vouchers" element={<AdminVouchers />} />
                    <Route path="finance" element={<FinanceManagement />} />
                    <Route path="reports" element={<ReportManagement />} />
                    <Route path="disputes" element={<DisputeManagement />} />
                    <Route path="orders" element={<OrderManagement />} />
                    <Route path="venues/:venueId/seatmap" element={<SeatmapDesigner />} />
                </Route>
            </Route>

            {/* Organizer routes */}
            <Route element={<ProtectedRoute allowedRoles={["organizer"]} />}>
                <Route path="/organizer" element={<OrganizerLayout />}>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<OrgDashboardPage />} />
                    <Route path="events" element={<EventsPage />} />
                    <Route path="/organizer/events/create" element={<EventFormPage />} />
                    <Route path="events/:id/scanner" element={<EventScannerPage />} />
                    <Route path="events/:id" element={<EventManagementLayout />}>
                        <Route path="dashboard" element={<EventDashboardPage />} />
                        <Route path="tickets" element={<EventTicketsPage />} />
                        <Route path="seatmap" element={<EventSeatmapDesigner />} />
                        <Route path="promo-codes" element={<EventPromoCodesPage />} />
                        <Route path="guest-list" element={<EventGuestListPage />} />
                        <Route path="attendees" element={<EventAttendeesPage />} />
                        <Route path="advertisement" element={<EventAdvertisementPage />} />
                        <Route path="scanner-settings" element={<EventScannerSettingsPage />} />
                        <Route path="edit" element={<EventFormPage />} />
                    </Route>
                    <Route path="staff" element={<StaffPage />} />
                    <Route path="finance" element={<FinancePage />} />
                    <Route path="profile" element={<OrganizerProfilePage />} />
                </Route>
            </Route>

            {/* Public home */}
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/seating-chart" element={<SeatingChartPage />} />
            <Route path="/artists/:id" element={<ArtistDetailPage />} />
            <Route path="/resale" element={<ResaleMartketPage />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
