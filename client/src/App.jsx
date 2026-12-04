import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Homepage from './Pages/Homepage'
import Loginpage from './Pages/Loginpage'
import Profilepage from './Pages/Profilepage'
import { useAuth } from '../context/authContext.js'

const App = () => {
  const { authUser, authLoading } = useAuth()

  return (
    <div className='relative min-h-screen'>
      <div className='app-background app-background--pluto' aria-hidden='true' />
      <Toaster />
      {authLoading ? (
        <div className='flex min-h-screen items-center justify-center text-white'>
          Loading...
        </div>
      ) : (
        <Routes>
          <Route
            path='/'
            element={authUser ? <Homepage /> : <Navigate to='/login' replace />}
          />
          <Route
            path='/login'
            element={!authUser ? <Loginpage /> : <Navigate to='/' replace />}
          />
          <Route
            path='/profile'
            element={
              authUser ? <Profilepage /> : <Navigate to='/login' replace />
            }
          />
          <Route
            path='*'
            element={<Navigate to={authUser ? '/' : '/login'} replace />}
          />
        </Routes>
      )}
    </div>
  )
}

export default App
