import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Topics from './pages/Topics'
import Compose from './pages/Compose'
import XhsStudio from './pages/XhsStudio'
import Materials from './pages/Materials'
import ReferencePage from './pages/Reference'
import Publish from './pages/Publish'
import DataCenter from './pages/DataCenter'
import Records from './pages/Records'
import Settings from './pages/Settings'
import Share from './pages/Share'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/topics" element={<Topics />} />
        <Route path="/compose" element={<Compose />} />
        <Route path="/compose/:id" element={<Compose />} />
        <Route path="/xhs" element={<XhsStudio />} />
        <Route path="/materials" element={<Materials />} />
        <Route path="/reference" element={<ReferencePage />} />
        <Route path="/publish" element={<Publish />} />
        <Route path="/data" element={<DataCenter />} />
        <Route path="/records" element={<Records />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="/share/:token" element={<Share />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
