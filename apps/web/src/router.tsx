import { createBrowserRouter } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { PublicLayout } from './components/PublicLayout';
import { Account } from './pages/Account';
import { Admin } from './pages/Admin';
import { Conversation } from './pages/Conversation';
import { ForgotPassword } from './pages/ForgotPassword';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { NewConversation } from './pages/NewConversation';
import { NotFound } from './pages/NotFound';
import { Privacy } from './pages/Privacy';
import { Register } from './pages/Register';
import { ResetPassword } from './pages/ResetPassword';
import { Terms } from './pages/Terms';
import { VerifyEmail } from './pages/VerifyEmail';

export const router = createBrowserRouter(
  [
    {
      Component: PublicLayout,
      children: [
        { index: true, Component: Home },
        { path: 'entrar', Component: Login },
        { path: 'cadastro', Component: Register },
        { path: 'confirmar-email', Component: VerifyEmail },
        { path: 'esqueci-a-senha', Component: ForgotPassword },
        { path: 'redefinir-senha', Component: ResetPassword },
        { path: 'termos', Component: Terms },
        { path: 'privacidade', Component: Privacy },
        { path: '*', Component: NotFound },
      ],
    },
    {
      Component: AppLayout,
      children: [
        { path: 'conversas', Component: NewConversation },
        { path: 'conversas/:id', Component: Conversation },
        { path: 'conta', Component: Account },
        { path: 'admin', Component: Admin },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
