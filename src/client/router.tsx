import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AdminLoginPage } from './pages/AdminLoginPage/AdminLoginPage'
import { AdminPage } from './pages/AdminPage/AdminPage'
import { CreateRoomPage } from './pages/CreateRoomPage/CreateRoomPage'
import { HomePage } from './pages/HomePage/HomePage'
import { JoinPage } from './pages/JoinPage/JoinPage'
import { OrganizersPage } from './pages/OrganizersPage/OrganizersPage'
import { PlayerPage } from './pages/PlayerPage/PlayerPage'
import { Splash } from './pages/Splash/Splash'

export function Router() {
  return (
    <BrowserRouter>
      <Splash />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/nuova" element={<CreateRoomPage />} />
        <Route path="/organizzatori" element={<OrganizersPage />} />
        <Route path="/s/:code" element={<JoinPage />} />
        <Route path="/s/:code/gioco" element={<PlayerPage />} />
        <Route path="/s/:code/regia" element={<AdminPage />} />
        <Route path="/s/:code/regia/accesso" element={<AdminLoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
