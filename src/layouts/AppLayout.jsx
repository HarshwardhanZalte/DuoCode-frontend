import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import CallOverlay from '../components/calls/CallOverlay'

export default function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content bg-mesh">
        <Outlet />
      </main>
      <CallOverlay />
    </div>
  )
}
