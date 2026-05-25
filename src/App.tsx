import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import Header from './components/layout/Header'
import HomePage from './pages/HomePage'
import QuizPage from './pages/QuizPage'
import DictationPage from './pages/DictationPage'
import SpeakingPage from './pages/SpeakingPage'
import SpeakingTopicPage from './pages/SpeakingTopicPage'
import WrongBookPage from './pages/WrongBookPage'
import WordBanksPage from './pages/WordBanksPage'
import WordBankEditPage from './pages/WordBankEditPage'
import StatsPage from './pages/StatsPage'

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex flex-col">
          <Header />
          <main className="flex-1 pb-20">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/quiz/:bankId" element={<QuizPage />} />
              <Route path="/dictation/:bankId" element={<DictationPage />} />
              <Route path="/speaking" element={<SpeakingPage />} />
              <Route path="/speaking/:topicId" element={<SpeakingTopicPage />} />
              <Route path="/wrong-book" element={<WrongBookPage />} />
              <Route path="/word-banks" element={<WordBanksPage />} />
              <Route path="/word-banks/new" element={<WordBankEditPage />} />
              <Route path="/word-banks/:id" element={<WordBankEditPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      </AppProvider>
    </HashRouter>
  )
}
