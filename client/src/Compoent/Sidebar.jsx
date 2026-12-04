import { useState } from 'react'
import assets from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext.js'
import { useChat } from '../../context/chatContext.js'
import PlutoLogo from './PlutoLogo'

const Sidebar = () => {
  const navigate = useNavigate()
  const { logout, onlineUsers } = useAuth()
  const {
    selectedUser,
    setSelectedUser,
    setUnseenMessages,
    unseenMessages,
    users,
  } = useChat()
  const [searchTerm, setSearchTerm] = useState('')
  const onlineUserIds = new Set(onlineUsers.map(String))
  const filteredUsers = users.filter((user) =>
    user.fullName.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  )

  return (
    <div className={`bg-[#10231b]/75 h-full p-5 rounded-r-xl overflow-y-scroll text-white ${selectedUser ? 'max-md:hidden' : ''}`}>
      <div className='pb-5'>
        <div className='flex justify-between items-center'>
          <PlutoLogo compact />
          <div className='relative py-2 group'>
            <img src={assets.menu_icon} alt="Menu" className='max-h-5 cursor-pointer' />
            <div className='absolute top-full right-0 z-20 w-32 p-5 rounded-md bg-[#10231b] border border-emerald-400/20 text-gray-100 hidden group-hover:block'>
              <p onClick={() => navigate('/profile')} className='cursor-pointer text-sm'>Edit Profile</p>
              <hr className='my-2 border-t border-gray-500' />
              <button
                type='button'
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                className='cursor-pointer text-sm'
              >
                Logout
              </button>
            </div>
          </div>
        </div>
        <div className='bg-emerald-300/[0.06] border border-emerald-400/10 rounded-full flex items-center gap-2 py-3 px-4 mt-5'>
          <img src={assets.search_icon} alt="Search" className='w-3' />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className='bg-transparent border-none outline-none text-white text-xs placeholder-[#c8c8c8] flex-1'
            placeholder='Search User...'
          />
        </div>
      </div>

      <div className='flex flex-col'>
        {filteredUsers.map((user) => (
          <button
            key={user._id}
            type='button'
            onClick={() => {
              setSelectedUser(user)
              setUnseenMessages((current) => ({
                ...current,
                [user._id]: 0,
              }))
            }}
            aria-pressed={selectedUser?._id === user._id}
            className={`relative flex w-full items-center gap-2 p-2 pl-4 rounded cursor-pointer max-sm:text-sm ${
              selectedUser?._id === user._id
                ? 'bg-emerald-300/10 ring-1 ring-emerald-400/50'
                : 'hover:bg-emerald-300/[0.06]'
            }`}
          >
            <img
              src={user.profilePic || assets.avatar_icon}
              alt=''
              className='w-[35px] aspect-square rounded-full object-cover'
            />
            <div className='flex flex-col leading-5'>
              <span className='font-medium'>{user.fullName}</span>
              <span className={onlineUserIds.has(String(user._id)) ? 'text-green-400 text-xs' : 'text-neutral-400 text-xs'}>
                {onlineUserIds.has(String(user._id)) ? 'Online' : 'Offline'}
              </span>
            </div>
            {unseenMessages[user._id] > 0 && (
              <span className='ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-xs text-black'>
                {unseenMessages[user._id]}
              </span>
            )}
          </button>
        ))}
        {filteredUsers.length === 0 && (
          <p className='p-4 text-sm text-gray-400'>
            {users.length === 0 ? 'No users found.' : 'No matching users.'}
          </p>
        )}
      </div>
    </div>
  )
}

export default Sidebar
