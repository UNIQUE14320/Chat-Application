import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import toast from 'react-hot-toast'
import { useAuth } from './authContext.js'
import { ChatContext } from './chatContext.js'

const EMPTY_MESSAGES = []

export const ChatProvider = ({ children }) => {
  const { authUser } = useAuth()
  const userKey = authUser?.id || authUser?._id || 'anonymous'

  return (
    <ChatStateProvider key={userKey} authUser={authUser}>
      {children}
    </ChatStateProvider>
  )
}

const ChatStateProvider = ({ children, authUser }) => {
  const { axios, socket } = useAuth()
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [messagesByUser, setMessagesByUser] = useState({})
  const [unseenMessages, setUnseenMessages] = useState({})
  const selectedUserId = selectedUser?._id
  const messages = selectedUserId
    ? messagesByUser[selectedUserId] || EMPTY_MESSAGES
    : EMPTY_MESSAGES

  const fetchUsers = useCallback(async () => {
    const { data } = await axios.get('/api/messages/users')
    if (!data.success || !Array.isArray(data.users)) {
      throw new Error(data.message || 'Unable to load users')
    }
    return data
  }, [axios])

  const getUsers = useCallback(async () => {
    try {
      const data = await fetchUsers()
      setUsers(data.users)
      setUnseenMessages(data.unseenMessages || {})
      return data.users
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
      throw error
    }
  }, [fetchUsers])

  useEffect(() => {
    let active = true

    if (!authUser) return undefined

    const loadUsers = async () => {
      try {
        const data = await fetchUsers()
        if (!active) return

        setUsers(data.users)
        setUnseenMessages(data.unseenMessages || {})
      } catch (error) {
        if (!active) return
        console.error('Unable to load chat users:', error)
        toast.error(error.response?.data?.message || error.message)
      }
    }

    loadUsers()

    return () => {
      active = false
    }
  }, [authUser, fetchUsers])

  useEffect(() => {
    let active = true
    const userId = selectedUserId

    if (!authUser || !userId) return undefined

    axios
      .get(`/api/messages/${userId}`)
      .then(({ data }) => {
        if (!data.success || !Array.isArray(data.messages)) {
          throw new Error(data.message || 'Unable to load messages')
        }

        if (active) {
          setMessagesByUser((current) => ({
            ...current,
            [userId]: data.messages,
          }))
          setUnseenMessages((current) => ({ ...current, [userId]: 0 }))
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Unable to load chat messages:', error)
          toast.error(error.response?.data?.message || error.message)
        }
      })

    return () => {
      active = false
    }
  }, [authUser, axios, selectedUserId])

  useEffect(() => {
    if (!socket || !authUser) return undefined

    const currentUserId = String(authUser.id || authUser._id)

    const handleNewMessage = (message) => {
      const senderId = String(message.senderId)
      const receiverId = String(message.receiverId)

      if (receiverId !== currentUserId) return

      if (selectedUserId && senderId === String(selectedUserId)) {
        setMessagesByUser((current) => {
          const conversation = current[senderId] || []
          if (conversation.some((item) => String(item._id) === String(message._id))) {
            return current
          }
          return { ...current, [senderId]: [...conversation, message] }
        })
        setUnseenMessages((current) => ({ ...current, [senderId]: 0 }))
        axios.put(`/api/messages/mark/${message._id}`).catch((error) => {
          console.error('Unable to mark the incoming message as seen:', error)
          toast.error(error.response?.data?.message || error.message)
        })
      } else {
        setUnseenMessages((current) => ({
          ...current,
          [senderId]: (current[senderId] || 0) + 1,
        }))
      }
    }

    socket.on('newMessage', handleNewMessage)
    return () => socket.off('newMessage', handleNewMessage)
  }, [authUser, axios, selectedUserId, socket])

  const sendMessage = useCallback(async (content) => {
    if (!selectedUserId) {
      throw new Error('Select a user before sending a message')
    }

    try {
      const { data } = await axios.post(
        `/api/messages/send/${selectedUserId}`,
        content,
      )
      if (!data.success || !data.message) {
        throw new Error(data.message || 'Unable to send message')
      }

      setMessagesByUser((current) => ({
        ...current,
        [selectedUserId]: [
          ...(current[selectedUserId] || []),
          data.message,
        ],
      }))
      return data.message
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
      throw error
    }
  }, [axios, selectedUserId])

  const setMessages = useCallback((update) => {
    if (!selectedUserId) return

    setMessagesByUser((current) => {
      const currentMessages = current[selectedUserId] || EMPTY_MESSAGES
      const nextMessages =
        typeof update === 'function' ? update(currentMessages) : update
      return { ...current, [selectedUserId]: nextMessages }
    })
  }, [selectedUserId])

  const value = useMemo(() => ({
    getUsers,
    messages,
    selectedUser,
    sendMessage,
    setMessages,
    setSelectedUser,
    setUnseenMessages,
    unseenMessages,
    users,
  }), [
    getUsers,
    messages,
    selectedUser,
    sendMessage,
    setMessages,
    unseenMessages,
    users,
  ])

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}