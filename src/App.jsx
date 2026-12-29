import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import EmployeeDashboard from './pages/employee/Dashboard'
import AdminDashboard from './pages/admin/Dashboard'
import Inventory from './pages/admin/Inventory'
import NewRequest from './pages/employee/NewRequest'
import RequestHistory from './pages/employee/RequestHistory'
import AssetHistory from './pages/employee/AssetHistory'
import Requests from './pages/admin/Requests'
import Review from './pages/admin/Review'
import Categories from './pages/admin/Categories'
import CategoryDetail from './pages/admin/CategoryDetail'
import Vendors from './pages/admin/Vendors'
import Employees from './pages/admin/Employees'
import Overview from './pages/super/Overview'
import * as Super from './pages/super/Reports'
import AssetDetail from './pages/admin/AssetDetail'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/employee" element={
            <ProtectedRoute role="employee"><EmployeeDashboard /></ProtectedRoute>
          } />

          <Route path="/employee/new-request" element={
            <ProtectedRoute role="employee"><NewRequest /></ProtectedRoute>
          } />
          <Route path="/employee/requests" element={
            <ProtectedRoute role="employee"><RequestHistory /></ProtectedRoute>
          } />
          <Route path="/employee/assets" element={
            <ProtectedRoute role="employee"><AssetHistory /></ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/inventory/category/:id" element={
            <ProtectedRoute role="admin"><CategoryDetail /></ProtectedRoute>
          } />
          <Route path="/admin/assets/:id" element={
            <ProtectedRoute role="admin"><AssetDetail /></ProtectedRoute>
          } />
          <Route path="/admin/categories" element={
            <ProtectedRoute role="admin"><Categories /></ProtectedRoute>
          } />
          <Route path="/admin/requests" element={
            <ProtectedRoute role="admin"><Requests /></ProtectedRoute>
          } />
          <Route path="/admin/requests/:id" element={
            <ProtectedRoute role="admin"><Review /></ProtectedRoute>
          } />
          <Route path="/admin/inventory" element={
            <ProtectedRoute role="admin"><Inventory /></ProtectedRoute>
          } />

          <Route path="/admin/employees" element={
            <ProtectedRoute role="admin"><Employees /></ProtectedRoute>
          } />
          <Route path="/admin/vendors" element={
            <ProtectedRoute role="admin"><Vendors /></ProtectedRoute>
          } />
          <Route path="/admin/vendors/:id" element={
            <ProtectedRoute role="admin"><Vendors /></ProtectedRoute>
          } />

          <Route path="/super" element={<ProtectedRoute role="superadmin"><Overview /></ProtectedRoute>} />
          <Route path="/super/assets" element={<ProtectedRoute role="superadmin"><Super.Assets /></ProtectedRoute>} />
          <Route path="/super/assets/:id" element={<ProtectedRoute role="superadmin"><Super.AssetView /></ProtectedRoute>} />
          <Route path="/super/history" element={<ProtectedRoute role="superadmin"><Super.History /></ProtectedRoute>} />
          <Route path="/super/requests" element={<ProtectedRoute role="superadmin"><Super.Requests /></ProtectedRoute>} />
          <Route path="/super/employees" element={<ProtectedRoute role="superadmin"><Super.Employees /></ProtectedRoute>} />
          <Route path="/super/employees/:id" element={<ProtectedRoute role="superadmin"><Super.EmployeeView /></ProtectedRoute>} />
          <Route path="/super/vendors" element={<ProtectedRoute role="superadmin"><Super.Vendors /></ProtectedRoute>} />

          {/* Anything else goes to login (which redirects if already signed in) */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
