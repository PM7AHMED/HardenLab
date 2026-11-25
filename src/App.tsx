import { Shell } from './app/Shell';
import { Home } from './pages/Home';
import { Placeholder } from './pages/Placeholder';
import { Sources } from './pages/Sources';
import { useNavStore } from './state/navStore';

export default function App() {
  const page = useNavStore((s) => s.page);
  return (
    <Shell>
      {page === 'home' ? <Home /> : page === 'sources' ? <Sources /> : <Placeholder page={page} />}
    </Shell>
  );
}
