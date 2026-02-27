import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function PageShell() {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-auto p-6 bg-gray-50">
        <Outlet />
      </main>
    </div>
  )
}
