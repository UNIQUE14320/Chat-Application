import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { AuthContext } from './authContext.js'

const backendUrl = import.meta.env.VITE_API_URL

if (!backendUrl) {
  throw new Error('VITE_API_URL must be configured')
}

axios.defaults.baseURL = backendUrl

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)
  const [socket, setSocket] = useState(null)
  const socketRef = useRef(null)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem('token')))

  useEffect(() => {
    if (!token) {
      delete axios.defaults.headers.common.Authorization
      return undefined
    }

    axios.defaults.headers.common.Authorization = `Bearer ${token}`

    let active = true

    axios
      .get('/api/auth/check', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(({ data }) => {
        if (active) setUser(data.user)
      })
      .catch((error) => {
        if (!active) return

        if (error.response?.status === 401) {
          localStorage.removeItem('token')
          setToken('')
          setUser(null)
          setOnlineUsers([])
        } else {
          console.error('Unable to restore the saved session:', error)
          toast.error(error.response?.data?.message || error.message)
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    if (!token) return undefined

    const connection = io(backendUrl, {
      auth: { token },
    })

    connection.on('getOnlineUsers', (userIds) => {
      setOnlineUsers(
        Array.isArray(userIds) ? userIds.map((userId) => String(userId)) : [],
      )
    })
    connection.on('connect', () => {
      setSocket(connection)
      connection.emit('requestOnlineUsers')
    })
    connection.on('connect_error', (error) => {
      console.error('Socket connection failed:', error.message)
    })
    connection.on('disconnect', () => {
      setOnlineUsers([])
      setSocket((currentSocket) =>
        currentSocket === connection ? null : currentSocket,
      )
    })
    socketRef.current = connection

    return () => {
      connection.disconnect()
      if (socketRef.current === connection) {
        socketRef.current = null
      }
    }
  }, [token])

  const saveSession = useCallback((data) => {
    if (!data?.success || !data.token || !data.userData) {
      throw new Error(data?.message || 'The server returned an invalid login response')
    }

    localStorage.setItem('token', data.token)
    axios.defaults.headers.common.Authorization = `Bearer ${data.token}`
    setToken(data.token)
    setUser(data.userData)
    setAuthLoading(false)
    toast.success(data.message || 'Signed in successfully')
  }, [])

  const login = useCallback(async (state, credentials) => {
    if (state !== 'login' && state !== 'signup') {
      throw new Error('Unsupported authentication action')
    }

    try {
      const { data } = await axios.post(`/api/auth/${state}`, credentials)
      saveSession(data)
      return data.userData
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Unable to authenticate. Please try again.'
      toast.error(message)
      throw error
    }
  }, [saveSession])

  const signup = useCallback(
    (credentials) => login('signup', credentials),
    [login],
  )

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    delete axios.defaults.headers.common.Authorization
    setToken('')
    setUser(null)
    setOnlineUsers([])
    setAuthLoading(false)
    toast.success('Logged out')
  }, [])

  const updateProfile = useCallback(async (profile) => {
    try {
      const { data } = await axios.put('/api/auth/update-profile', profile, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!data.success || !data.user) {
        throw new Error(data.message || 'Unable to update profile')
      }

      setUser(data.user)
      if (data.warning) {
        toast.success('Profile details updated successfully')
      } else {
        toast.success(data.message || 'Profile updated successfully')
      }
      return { user: data.user, warning: data.warning }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Unable to update profile'
      toast.error(message)
      throw error
    }
  }, [token])

  const value = useMemo(() => ({
    axios,
    authUser: user,
    authLoading,
    login,
    logout,
    onlineUsers,
    signup,
    socket,
    socketRef,
    token,
    updateProfile,
    user,
  }), [
    authLoading,
    login,
    logout,
    onlineUsers,
    signup,
    socket,
    socketRef,
    token,
    updateProfile,
    user,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
