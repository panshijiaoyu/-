import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import Toast from './Toast'
import { useAppStore } from '../store/useAppStore'

export default function Layout() {
  const ensureTodayTopics = useAppStore((s) => s.ensureTodayTopics)

  useEffect(() => {
    ensureTodayTopics()
  }, [ensureTodayTopics])

  return (
    <div className="flex h-screen min-h-screen overflow-hidden bg-[#F5F6F8]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="min-w-0 flex-1 overflow-y-auto px-7 py-6">
          <Outlet />
        </main>
      </div>
      <Toast />
    </div>
  )
}
