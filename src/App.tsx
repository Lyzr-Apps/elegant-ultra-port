import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'
import { ChevronDown, X, Maximize2, RotateCcw, Trash2 } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'

const AGENT_ID = '68fcdc1ebe2defc486f454b8'
const API_KEY = 'sk-default-obhGvAo6gG9YT9tu6ChjyXLqnw7TxSGY'
const API_ENDPOINT = 'https://agent-prod.studio.lyzr.ai/v3/inference/chat/'

// Types
interface ChatMessage {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
  metadata?: {
    confidence?: number
    source?: string
    query_type?: string
  }
}

interface AgentResponse {
  response: string
  confidence?: number
  source?: string
  metadata?: {
    query_type?: string
    knowledge_found?: boolean
    response_time?: string
    conversation_context?: string
  }
}

// Utility functions
function generateRandomId() {
  return Math.random().toString(36).substr(2, 9)
}

function formatTime(date: Date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

// Chat Widget Component
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(true)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId] = useState(() => `session-${generateRandomId()}`)
  const [userId] = useState(() => `user-${generateRandomId()}@widget`)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 0)
    }
  }, [messages])

  // Add welcome message on first load
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: generateRandomId(),
        type: 'agent',
        content: "Hi! How can I help you today?",
        timestamp: new Date()
      }])
    }
  }, [])

  // Call Lyzr Agent API
  async function callAgent(userMessage: string) {
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY
        },
        body: JSON.stringify({
          user_id: userId,
          agent_id: AGENT_ID,
          session_id: sessionId,
          message: userMessage
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()

      // Try to parse the response as JSON first
      let agentResponse: AgentResponse
      try {
        agentResponse = parseLLMJson(data.response || data.data || JSON.stringify(data), {
          response: "I couldn't process that request. Please try again.",
          confidence: 0,
          source: 'error'
        })
      } catch {
        // If JSON parsing fails, treat as plain text response
        agentResponse = {
          response: data.response || data.data || JSON.stringify(data),
          confidence: 0.5,
          source: 'text_response'
        }
      }

      // Check if knowledge was found
      const knowledgeFound = agentResponse.metadata?.knowledge_found !== false
      const finalResponse = !knowledgeFound
        ? "Sorry, I can't help with that question yet!"
        : agentResponse.response

      return {
        response: finalResponse,
        confidence: agentResponse.confidence,
        metadata: agentResponse.metadata || { knowledge_found: knowledgeFound }
      }
    } catch (error) {
      console.error('Agent API error:', error)
      return {
        response: "Sorry, I can't help with that question yet!",
        confidence: 0,
        metadata: { knowledge_found: false }
      }
    }
  }

  // Handle message submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return

    const userMessage = inputValue.trim()
    setInputValue('')

    // Add user message
    const userMsg: ChatMessage = {
      id: generateRandomId(),
      type: 'user',
      content: userMessage,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMsg])

    // Simulate agent thinking
    setIsLoading(true)

    // Call agent
    const agentResponse = await callAgent(userMessage)

    // Add agent message
    const agentMsg: ChatMessage = {
      id: generateRandomId(),
      type: 'agent',
      content: agentResponse.response,
      timestamp: new Date(),
      metadata: {
        confidence: agentResponse.confidence,
        source: agentResponse.metadata?.query_type
      }
    }
    setMessages(prev => [...prev, agentMsg])
    setIsLoading(false)
  }

  // Clear chat
  function clearChat() {
    setMessages([{
      id: generateRandomId(),
      type: 'agent',
      content: "Hi! How can I help you today?",
      timestamp: new Date()
    }])
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all hover:scale-110"
        >
          <ChevronDown size={24} />
        </button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col w-96 max-w-[calc(100vw-24px)]">
      {/* Header */}
      <Card className="rounded-t-2xl rounded-b-none border border-b-0 border-slate-200 bg-gradient-to-r from-blue-50 to-slate-50 shadow-lg">
        <div className="p-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Support Chat</h2>
            <p className="text-xs text-slate-500">Always here to help</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"
              title="Minimize"
            >
              <Maximize2 size={18} className="text-slate-600" />
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
              title="Close"
            >
              <X size={18} className="text-red-600" />
            </button>
          </div>
        </div>
      </Card>

      {/* Messages */}
      <Card className="rounded-none border border-slate-200 bg-white flex-1 overflow-hidden">
        <ScrollArea className="h-96 w-full p-4">
          <div className="space-y-4">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs px-4 py-3 rounded-2xl ${
                    msg.type === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-slate-100 text-slate-900 rounded-bl-none'
                  } shadow-sm`}
                >
                  <p className="text-sm leading-relaxed break-words">{msg.content}</p>
                  <p className={`text-xs mt-1 ${
                    msg.type === 'user' ? 'text-blue-100' : 'text-slate-500'
                  }`}>
                    {formatTime(msg.timestamp)}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 text-slate-900 px-4 py-3 rounded-2xl rounded-bl-none flex items-center gap-2 shadow-sm">
                  <Spinner className="w-4 h-4" />
                  <span className="text-sm">Agent is thinking...</span>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        </ScrollArea>
      </Card>

      {/* Input */}
      <Card className="rounded-b-2xl rounded-t-none border border-t-0 border-slate-200 bg-white shadow-lg">
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <Input
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Type your question..."
            disabled={isLoading}
            className="rounded-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              Send
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className="rounded-lg border-slate-300"
                  title="Clear chat history"
                >
                  <Trash2 size={18} />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Clear Chat History?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will reset the conversation. You can start fresh with a new chat.
                </AlertDialogDescription>
                <div className="flex gap-2 justify-end">
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={clearChat}>Clear</AlertDialogAction>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </form>
      </Card>
    </div>
  )
}

// Admin Panel Component
function AdminPanel() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)

  async function handleRefreshKB() {
    setIsRefreshing(true)
    // Simulate knowledge base refresh
    await new Promise(resolve => setTimeout(resolve, 2000))
    setLastRefresh(new Date())
    setIsRefreshing(false)
  }

  return (
    <div className="fixed bottom-6 left-6 z-40">
      {isExpanded ? (
        <Card className="w-80 shadow-lg border-slate-200">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Admin Panel</h3>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X size={20} className="text-slate-600" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-600">
                Manage the knowledge base and chat settings.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg space-y-2">
              <p className="text-xs font-semibold text-slate-700 uppercase">Knowledge Base</p>
              <p className="text-xs text-slate-600">
                Last refresh: {lastRefresh ? lastRefresh.toLocaleString() : 'Never'}
              </p>
            </div>

            <Button
              onClick={handleRefreshKB}
              disabled={isRefreshing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-2"
            >
              {isRefreshing ? (
                <>
                  <Spinner className="w-4 h-4" />
                  Retraining...
                </>
              ) : (
                <>
                  <RotateCcw size={18} />
                  Refresh Knowledge Base
                </>
              )}
            </Button>

            <Button
              variant="outline"
              className="w-full rounded-lg border-slate-300"
              onClick={() => setIsExpanded(false)}
            >
              Close
            </Button>
          </div>
        </Card>
      ) : (
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-slate-800 hover:bg-slate-900 text-white rounded-lg px-4 py-2 font-medium shadow-lg transition-all hover:shadow-xl"
        >
          Admin Panel
        </button>
      )}
    </div>
  )
}

// Main App
function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Demo content */}
      <div className="max-w-4xl mx-auto p-8">
        <Card className="p-8 bg-white border-slate-200">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Welcome</h1>
          <p className="text-slate-600 mb-4 leading-relaxed">
            This is a demo website with an AI-powered support chat widget. Try asking questions in the chat on the bottom right, and the agent will answer based on the website's knowledge base.
          </p>
          <div className="space-y-3 text-slate-600 text-sm">
            <p>💬 <strong>Chat Widget Features:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Real-time responses from AI agent</li>
              <li>Chat history with timestamps</li>
              <li>Minimize and close controls</li>
              <li>Clear chat history button</li>
              <li>Mobile responsive design</li>
              <li>Fallback message for unknown queries</li>
            </ul>
          </div>
        </Card>
      </div>

      {/* Chat Widget */}
      <ChatWidget />

      {/* Admin Panel */}
      <AdminPanel />
    </div>
  )
}

export default App