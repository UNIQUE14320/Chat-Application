import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import assets from '../assets/assets'
import { formatMessageTime } from '../lib/util'
import { useAuth } from '../../context/authContext.js'
import { useChat } from '../../context/chatContext.js'
import PlutoLogo from './PlutoLogo'

const imageFileToDataUrl = async (file) => {
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) {
    image.close()
    throw new Error('Unable to prepare the selected image')
  }

  try {
    for (const maxDimension of [1280, 1024, 768, 512]) {
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.8, 0.65, 0.5]) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        if (dataUrl.length <= 450 * 1024) return dataUrl
      }
    }
  } finally {
    image.close()
  }

  throw new Error('Image is too large to send. Choose a smaller image.')
}

const ChatContainer = () => {
  const scrollEnd = useRef(null)
  const { authUser, onlineUsers } = useAuth()
  const { messages, selectedUser, sendMessage, setSelectedUser } = useChat()
  const [text, setText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const isSelectedUserOnline = onlineUsers.some(
    (userId) => String(userId) === String(selectedUser?._id),
  )

  useEffect(() => {
    if (scrollEnd.current) {
      scrollEnd.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, selectedUser])

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('Select a PNG or JPEG image')
      event.target.value = ''
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Image is too large. Choose an image under 15 MB.')
      event.target.value = ''
      return
    }

    if (isSending) {
      event.target.value = ''
      return
    }

    setIsSending(true)
    try {
      const image = await imageFileToDataUrl(file)
      await sendMessage({ image })
    } catch (error) {
      console.error('Unable to send image:', error)
      if (!error.response) {
        toast.error(error.message || 'Unable to send image')
      }
    } finally {
      event.target.value = ''
      setIsSending(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!text.trim() || isSending) return

    setIsSending(true)
    try {
      await sendMessage({ text: text.trim() })
      setText('')
    } catch (error) {
      console.error('Unable to send message:', error)
    } finally {
      setIsSending(false)
    }
  }

  return selectedUser ? (
    <div className='h-full min-h-0 min-w-0 overflow-hidden flex flex-col relative backdrop-blur-lg bg-[#10231b]/75'>
      <div className='flex shrink-0 items-center gap-3 py-3 mx-4 border-b border-stone-500'>
        <img
          src={selectedUser.profilePic || assets.avatar_icon}
          alt=''
          className='w-8 rounded-full'
        />
        <p className='flex-1 text-lg text-white flex items-center gap-2'>
          {selectedUser.fullName}
          <span
            aria-label={isSelectedUserOnline ? 'Online' : 'Offline'}
            className={`w-2 h-2 rounded-full ${
              isSelectedUserOnline ? 'bg-green-500' : 'bg-neutral-500'
            }`}
          />
        </p>
        <button
          type='button'
          onClick={() => setSelectedUser(null)}
          className='md:hidden'
          aria-label='Back to conversations'
        >
          <img src={assets.arrow_icon} alt='' className='max-w-7' />
        </button>
        <img src={assets.help_icon} alt='Help' className='max-md:hidden max-w-5' />
      </div>
      <div className='chat-messages flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-20'>
        {messages.map((message) => {
          const isOwnMessage =
            String(message.senderId) === String(authUser?.id || authUser?._id)

          return (
            <div
              key={message._id}
              className={`flex items-end gap-2 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
            >
              {message.image ? (
                <img
                  src={message.image}
                  alt='Shared image'
                  className='max-w-[230px] border border-gray-700 rounded-lg overflow-hidden mb-8'
                />
              ) : (
                <p
                  className={`p-2 max-w-[200px] md:text-sm text-xs font-light rounded-lg mb-8 break-all bg-emerald-500/25 text-white ${
                    isOwnMessage ? 'rounded-br-none' : 'rounded-bl-none'
                  }`}
                >
                  {message.text}
                </p>
              )}
              <div className='text-center text-xs'>
                <img
                  src={isOwnMessage
                    ? authUser?.profilePic || assets.avatar_icon
                    : selectedUser.profilePic || assets.avatar_icon}
                  alt=''
                  className='w-7 rounded-full'
                />
                <p className='text-gray-500'>{formatMessageTime(message.createdAt)}</p>
              </div>
            </div>
          )
        })}
        <div ref={scrollEnd} />
      </div>
      <form onSubmit={handleSubmit} className='absolute bottom-0 left-0 right-0 flex items-center gap-3 p-3'>
        <div className='flex flex-1 items-center bg-gray-100/10 px-3 rounded-full'>
          <input
            type='text'
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder='Send a message'
            className='flex-1 text-sm p-3 border-none rounded-lg outline-none text-white placeholder-gray-400 bg-transparent'
          />
          <input
            type='file'
            id='image'
            accept='image/png,image/jpeg'
            onChange={handleImageChange}
            hidden
          />
          <label htmlFor='image'>
            <img
              src={assets.gallery_icon}
              alt='Attach image'
              className='w-5 mr-2 cursor-pointer'
            />
          </label>
        </div>
        <button
          type='submit'
          disabled={isSending || !text.trim()}
          aria-label='Send message'
        >
          <img src={assets.send_button} alt='' className='w-7 cursor-pointer' />
        </button>
      </form>
    </div>
  ) : (
    <div className='flex flex-col items-center justify-center gap-2 text-gray-300 bg-[#10231b]/75 max-md:hidden'>
      <PlutoLogo compact />
      <p className='text-lg font-medium text-white'>Chat anytime, anywhere</p>
    </div>
  )
}

export default ChatContainer
