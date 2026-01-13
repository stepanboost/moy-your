
import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Plus, 
  User as UserIcon, 
  Trash2, 
  Send, 
  LogOut, 
  FileText, 
  Lock,
  Menu,
  X
} from 'lucide-react';
import { UserStatus, Message, Conversation, UserProfile, MessageRole } from './types';
import { getAiResponse } from './services/geminiService';

// UI Components
const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, icon: Icon }: any) => {
  const base = "flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 cursor-pointer";
  const variants: any = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200",
    secondary: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100",
    ghost: "bg-transparent text-slate-400 hover:bg-slate-800 hover:text-white",
  };
  return (
    <button disabled={disabled} onClick={onClick} className={`${base} ${variants[variant]} ${className}`}>
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
};

export default function App() {
  const [view, setView] = useState<'chat' | 'profile' | 'feedback' | 'blocked'>('chat');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const userId = localStorage.getItem('userId') || 'user_' + Math.random().toString(36).substring(2, 11);
    localStorage.setItem('userId', userId);

    let userData = JSON.parse(localStorage.getItem('user_data') || 'null');
    if (!userData) {
      userData = { id: userId, status: UserStatus.DEMO, demoTurnsLeft: 10, createdAt: new Date(), messageCount: 0, conversationCount: 0 };
      localStorage.setItem('user_data', JSON.stringify(userData));
    }
    setUser(userData);

    const convs = JSON.parse(localStorage.getItem('conversations') || '[]');
    setConversations(convs);
    if (convs.length > 0) setActiveId(convs[0].id);

    if (userData.status === UserStatus.FEEDBACK_REQUIRED) setView('feedback');
    if (userData.status === UserStatus.BLOCKED) setView('blocked');
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversations, loading, view]);

  const updateUserData = (updates: Partial<UserProfile>) => {
    if (!user) return;
    const newUser = { ...user, ...updates };
    setUser(newUser);
    localStorage.setItem('user_data', JSON.stringify(newUser));
    if (newUser.status === UserStatus.FEEDBACK_REQUIRED) setView('feedback');
    if (newUser.status === UserStatus.BLOCKED) setView('blocked');
    if (newUser.status === UserStatus.FULL) setView('chat');
  };

  const createConversation = () => {
    const newConv: Conversation = { id: Math.random().toString(36).substring(2, 9), title: 'Новый диалог', createdAt: new Date(), messages: [] };
    const updated = [newConv, ...conversations];
    setConversations(updated);
    localStorage.setItem('conversations', JSON.stringify(updated));
    setActiveId(newConv.id);
    setView('chat');
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !user || !activeId || loading) return;
    const currentMessage = input;
    setInput('');
    setLoading(true);

    const activeConv = conversations.find(c => c.id === activeId);
    const userMsg: Message = { id: Date.now().toString(), role: MessageRole.USER, content: currentMessage, createdAt: new Date() };
    
    const updatedConvs = conversations.map(c => {
      if (c.id === activeId) {
        const msgs = [...(c.messages || []), userMsg];
        return { ...c, messages: msgs, title: c.title === 'Новый диалог' ? currentMessage.slice(0, 25) + '...' : c.title };
      }
      return c;
    });

    setConversations(updatedConvs);
    localStorage.setItem('conversations', JSON.stringify(updatedConvs));

    if (user.status === UserStatus.DEMO) {
      const turns = user.demoTurnsLeft - 1;
      updateUserData({ demoTurnsLeft: Math.max(0, turns), status: turns <= 0 ? UserStatus.FEEDBACK_REQUIRED : user.status });
    }

    try {
      const history = (activeConv?.messages || []).map(m => ({ role: m.role, content: m.content }));
      const aiContent = await getAiResponse(currentMessage, history);
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: MessageRole.ASSISTANT, content: aiContent, createdAt: new Date() };

      const finalConvs = updatedConvs.map(c => c.id === activeId ? { ...c, messages: [...(c.messages || []), aiMsg] } : c);
      setConversations(finalConvs);
      localStorage.setItem('conversations', JSON.stringify(finalConvs));
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  if (view === 'blocked' || view === 'feedback') {
    return (
      <div className="fixed inset-0 bg-slate-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-3xl p-8 max-w-xl w-full shadow-2xl border border-slate-100 text-center">
          {view === 'blocked' ? (
            <div className="space-y-6">
              <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto"><Lock size={40} /></div>
              <h1 className="text-3xl font-black text-slate-900">Доступ закрыт</h1>
              <p className="text-slate-600">Вы предпочли не оставлять отзыв. Сервис доступен только активным участникам сообщества.</p>
              <Button onClick={() => window.location.reload()} className="w-full py-4">Попробовать снова</Button>
            </div>
          ) : (
            <div className="space-y-6">
              <h1 className="text-3xl font-black text-slate-900">Оцените сервис</h1>
              <p className="text-slate-600">Ваш демо-период окончен. Напишите развернутый отзыв (400+ символов), чтобы пользоваться чатом без ограничений.</p>
              <textarea value={feedbackText} onChange={e => setFeedbackText(e.target.value)} className="w-full h-40 p-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-50 outline-none text-sm text-slate-800" placeholder="Ваши впечатления..." />
              <div className="flex justify-between items-center text-xs font-bold">
                <span className={feedbackText.length >= 400 ? 'text-green-500' : 'text-slate-400'}>{feedbackText.length}/400</span>
              </div>
              <div className="flex gap-3">
                <Button disabled={feedbackText.length < 400} onClick={() => updateUserData({ status: UserStatus.FULL })} className="flex-1">Получить доступ</Button>
                <Button onClick={() => updateUserData({ status: UserStatus.BLOCKED })} variant="ghost" className="text-slate-400 hover:text-red-500">Позже</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activeConversation = conversations.find(c => c.id === activeId);

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-900 overflow-hidden">
      {/* Боковая панель */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-slate-900 text-white transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 flex flex-col`}>
        <div className="p-6 flex items-center justify-between border-b border-slate-800">
          <h2 className="text-xl font-black flex items-center gap-2 tracking-tight">
            <MessageSquare className="text-indigo-400" /> AI EXPERT
          </h2>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white"><X /></button>
        </div>
        
        <div className="p-4">
          <Button onClick={createConversation} variant="ghost" className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-white" icon={Plus}>
            Новый чат
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 space-y-1 hide-scrollbar">
          <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">История чатов</div>
          {conversations.length === 0 && (
            <div className="px-3 py-4 text-xs text-slate-500 italic text-center">Нет активных диалогов</div>
          )}
          {conversations.map(c => (
            <div 
              key={c.id} 
              onClick={() => { setActiveId(c.id); setView('chat'); if(window.innerWidth < 1024) setSidebarOpen(false); }} 
              className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${activeId === c.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              <span className="truncate text-sm font-medium pr-2">{c.title}</span>
              <button 
                onClick={e => { e.stopPropagation(); setConversations(conversations.filter(x => x.id !== c.id)); if(activeId === c.id) setActiveId(null); }} 
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-800 space-y-4">
          <button onClick={() => { setView('profile'); if(window.innerWidth < 1024) setSidebarOpen(false); }} className={`flex items-center gap-3 transition-colors w-full p-2 rounded-lg ${view === 'profile' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white'}`}>
            <UserIcon size={20}/> <span className="text-sm font-semibold">Профиль</span>
          </button>
          
          <div className="bg-slate-800/50 rounded-2xl p-4 border border-slate-800">
             <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
               <span>Демо-доступ</span> 
               <span className={user?.status === 'FULL' ? 'text-green-400' : 'text-indigo-400'}>
                 {user?.status === 'FULL' ? 'Безлимит' : `${user?.demoTurnsLeft}/10`}
               </span>
             </div>
             <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
               <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${user?.status === 'FULL' ? 100 : (user?.demoTurnsLeft || 0) * 10}%` }} />
             </div>
          </div>
        </div>
      </aside>

      {/* Основной контент */}
      <main className="flex-1 flex flex-col min-w-0 bg-white relative">
        <header className="h-16 border-b border-slate-100 flex items-center justify-between px-6 bg-white/90 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 text-slate-500 hover:bg-slate-50 rounded-lg transition-colors"><Menu /></button>
            <h1 className="font-bold text-slate-800 truncate text-lg">
              {view === 'profile' ? 'Настройки профиля' : (activeConversation?.title || 'Выберите или создайте чат')}
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            {activeId && view === 'chat' && (
              <Button variant="secondary" className="hidden sm:flex h-9 text-xs px-3" icon={FileText} onClick={() => alert('Экспорт в DOCX доступен в PRO версии')}>
                Экспорт
              </Button>
            )}
            <div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shadow-md">
              {user?.id.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-h-0 bg-white">
          {view === 'profile' ? (
            <div className="flex-1 overflow-y-auto p-8 max-w-2xl mx-auto w-full space-y-8 animate-fade-in">
              <div className="flex flex-col items-center gap-4 py-6">
                <div className="h-24 w-24 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 border-4 border-white shadow-xl">
                  <UserIcon size={48} />
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-black text-slate-900">Пользователь #{user?.id.slice(-6)}</h2>
                  <p className="text-slate-500 text-sm">ID: {user?.id}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ваш Тариф</span>
                  <p className={`text-xl font-black mt-1 ${user?.status === 'FULL' ? 'text-green-600' : 'text-indigo-600'}`}>
                    {user?.status === 'FULL' ? 'PRO-доступ' : 'DEMO'}
                  </p>
                </div>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Осталось ходов</span>
                  <p className="text-xl font-black text-slate-900 mt-1">
                    {user?.status === 'FULL' ? '∞' : user?.demoTurnsLeft}
                  </p>
                </div>
              </div>
              
              <div className="pt-6 border-t border-slate-100">
                <Button variant="danger" className="w-full py-4 rounded-2xl" icon={LogOut} onClick={() => { localStorage.clear(); window.location.reload(); }}>
                  Удалить все данные
                </Button>
                <p className="text-center text-slate-400 text-xs mt-4">Внимание: это действие удалит все ваши диалоги и сбросит прогресс.</p>
              </div>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-6 scroll-smooth bg-white">
                {!activeId ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-6 animate-fade-in">
                    <div className="w-24 h-24 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center">
                      <MessageSquare size={48} />
                    </div>
                    <div className="max-w-sm">
                      <h3 className="text-2xl font-black text-slate-900 mb-2">Expert AI Platform</h3>
                      <p className="text-slate-500 text-base mb-6">Ваш персональный ассистент с глубокими знаниями. Начните диалог прямо сейчас.</p>
                      <Button onClick={createConversation} className="mx-auto px-8 py-4" icon={Plus}>Создать первый чат</Button>
                    </div>
                  </div>
                ) : (
                  activeConversation?.messages?.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                      <p className="text-slate-500 font-medium">История сообщений пуста. Задайте любой вопрос!</p>
                    </div>
                  ) : (
                    activeConversation?.messages?.map(m => (
                      <div key={m.id} className={`flex ${m.role === MessageRole.USER ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                        <div className={`max-w-[85%] lg:max-w-[75%] p-4 lg:p-5 rounded-3xl shadow-sm ${
                          m.role === MessageRole.USER 
                            ? 'bg-indigo-600 text-white rounded-tr-none' 
                            : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'
                        }`}>
                          <div className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-60">
                            {m.role === MessageRole.USER ? 'Вы' : 'AI Expert'}
                          </div>
                          <p className="whitespace-pre-wrap text-[15px] leading-relaxed font-medium">
                            {m.content}
                          </p>
                        </div>
                      </div>
                    ))
                  )
                )}
                {loading && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-3xl rounded-tl-none flex gap-2 items-center">
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                      <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay: '0.4s'}} />
                    </div>
                  </div>
                )}
              </div>
              
              {activeId && (
                <div className="p-4 lg:p-6 bg-white border-t border-slate-100">
                  <div className="max-w-4xl mx-auto flex items-end gap-3 bg-slate-50 rounded-2xl p-2 border border-slate-200 focus-within:ring-4 focus-within:ring-indigo-100 focus-within:border-indigo-300 transition-all shadow-sm">
                    <textarea 
                      value={input} 
                      onChange={e => setInput(e.target.value)} 
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())} 
                      placeholder="Спросите что-нибудь у эксперта..." 
                      rows={1} 
                      className="flex-1 bg-transparent border-none p-3 outline-none resize-none max-h-40 text-slate-800 placeholder:text-slate-400 font-medium" 
                    />
                    <Button 
                      disabled={loading || !input.trim()} 
                      onClick={handleSendMessage} 
                      className="h-12 w-12 p-0 shrink-0 rounded-xl"
                    >
                      <Send size={20} />
                    </Button>
                  </div>
                  <p className="text-[10px] text-center text-slate-400 mt-3 font-medium">AI Expert может ошибаться. Проверяйте важную информацию.</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
