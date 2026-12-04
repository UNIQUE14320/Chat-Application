import assets from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext.js'
import { useChat } from '../../context/chatContext.js'

const RightSidebar = ({ selectedUser }) => {
  const navigate = useNavigate()
  const { logout, onlineUsers } = useAuth()
  const { messages } = useChat()
  const isSelectedUserOnline = onlineUsers.some(
    (userId) => String(userId) === String(selectedUser?._id),
  )
  const messageImages = [...new Set(
    messages.filter((message) => message.image).map((message) => message.image),
  )]

  return selectedUser && (
    <div className='h-full min-h-0 w-full relative overflow-y-auto bg-[#10231b]/75 text-white max-md:hidden'>
      <div className='pt-16 flex flex-col items-center gap-2 text-xs font-light mx-auto'>
        <img
          src={selectedUser.profilePic || assets.avatar_icon}
          alt=''
          className='w-20 aspect-square rounded-full'
        />
        <h1 className='px-10 text-xl font-medium mx-auto flex items-center gap-2'>
          <span
            aria-label={isSelectedUserOnline ? 'Online' : 'Offline'}
            className={`w-2 h-2 rounded-full ${
              isSelectedUserOnline ? 'bg-green-500' : 'bg-neutral-500'
            }`}
          />
          {selectedUser.fullName}
        </h1>
        <p className='px-10 mx-auto'>{selectedUser.bio}</p>
      </div>
      <hr className='border-[#ffffff50] my-4' />
      <div className='px-5 text-xs'>
        <p>Media</p>
        <div className='mt-2 max-h-[200px] overflow-y-auto grid grid-cols-2 gap-4 opacity-80'>
          {messageImages.map((image, index) => (
            <a
              key={image}
              href={image}
              target='_blank'
              rel='noopener noreferrer'
              aria-label={`Open media ${index + 1} in a new tab`}
              className='aspect-square overflow-hidden rounded-md'
            >
              <img src={image} alt='' className='h-full w-full object-cover' />
            </a>
          ))}
          {messageImages.length === 0 && (
            <p className='col-span-2 text-gray-400'>No shared images yet.</p>
          )}
        </div>
      </div>
      <button
        type='button'
        onClick={() => {
          logout()
          navigate('/login')
        }}
        className='absolute bottom-5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-400 to-emerald-700 text-white border-none text-sm font-medium py-2 px-20 rounded-full cursor-pointer shadow-[0_0_24px_rgba(52,120,76,0.25)]'
      >
        Logout
      </button>
    </div>
  )
}

export default RightSidebar
