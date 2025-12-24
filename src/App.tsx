import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/providers/AuthProvider";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import { SuperAdminLayout } from "./layouts/SuperAdminLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import DashboardHome from "./pages/dashboard/DashboardHome";
import SuperAdminDashboard from "./pages/super-admin/SuperAdminDashboard";
import TenantsPage from "./pages/super-admin/TenantsPage";
import UsersPage from "./pages/super-admin/UsersPage";
import SubscriptionsPage from "./pages/super-admin/SubscriptionsPage";
import AnalyticsPage from "./pages/super-admin/AnalyticsPage";
import LogsPage from "./pages/super-admin/LogsPage";
import SettingsPage from "./pages/super-admin/SettingsPage";
import IntegrationsPage from "./pages/super-admin/IntegrationsPage";
import SuperAdminFinancialPage from "./pages/super-admin/FinancialPage";
import TenantFinancialPage from "./pages/dashboard/FinancialPage";
import ModulesPage from "./pages/super-admin/ModulesPage";
import ModuleDetailPage from "./pages/super-admin/ModuleDetailPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            
            {/* Dashboard Tenant Routes */}
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="financeiro" element={<TenantFinancialPage />} />
            </Route>
            
            {/* Super Admin Routes */}
            <Route path="/super-admin" element={<SuperAdminLayout />}>
              <Route index element={<SuperAdminDashboard />} />
              <Route path="tenants" element={<TenantsPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="modules" element={<ModulesPage />} />
              <Route path="modules/:moduleId" element={<ModuleDetailPage />} />
              <Route path="subscriptions" element={<SubscriptionsPage />} />
              <Route path="financeiro" element={<SuperAdminFinancialPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="logs" element={<LogsPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
