import { lazy, Suspense } from 'react';
import { Shell } from './app/Shell';
import { BarPending } from './pages/BarPending';
import { Home } from './pages/Home';
import { Placeholder } from './pages/Placeholder';
import { Sources } from './pages/Sources';
import { useNavStore } from './state/navStore';

// the chart library loads only with the pages that draw charts
const Jominy = lazy(() => import('./pages/Jominy').then((m) => ({ default: m.Jominy })));
const Report = lazy(() => import('./pages/Report').then((m) => ({ default: m.Report })));

function Page() {
  const page = useNavStore((s) => s.page);
  switch (page) {
    case 'home':
      return <Home />;
    case 'jominy':
      return <Jominy />;
    case 'bar':
      return <BarPending />;
    case 'report':
      return <Report />;
    case 'sources':
      return <Sources />;
    default:
      return <Placeholder page={page} />;
  }
}

export default function App() {
  return (
    <Shell>
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    </Shell>
  );
}
