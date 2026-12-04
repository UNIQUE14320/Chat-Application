
import Sidebar from '../Compoent/Sidebar'
import ChatContainer from '../Compoent/Chatcontainer'
import RightSidebar from '../Compoent/RightSidebar'
import { useChat } from '../../context/chatContext.js'

const HomePage = () => {
  const { selectedUser } = useChat()

  return (
    <div className='border w-full h-screen px-5 sm:py-[5%]'>
      <div className={`backdrop-blur-xl border-2 border-gray-600 rounded-2xl overflow-hidden h-[100%] min-h-0 grid grid-cols-1 relative ${selectedUser ? 'md:grid-cols-[1fr_1.5fr_1fr] xl:grid-cols-[1fr_2fr_1fr]' : 'md:grid-cols-2'}`}>
        <Sidebar />
        <ChatContainer />
        <RightSidebar selectedUser={selectedUser} />
      </div>
    </div>
  )
}

export default HomePage
