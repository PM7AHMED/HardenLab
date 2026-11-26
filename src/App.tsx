import { lazy, Suspense } from 'react';
import { Shell } from './app/Shell';
import { Home } from './pages/Home';
import { Placeholder } from './pages/Placeholder';
import { Sources } from './pages/Sources';
import { useNavStore } from './state/navStore';

// the chart library loads only with the pages that draw charts
const Jominy = lazy(() => import('./pages/Jominy').then((m) => ({ default: m.Jominy })));
const Report = lazy(() => import('./pages/Report').then((m) => ({ default: m.Report })));
const Bar = lazy(() => import('./pages/Bar').then((m) => ({ default: m.Bar })));
const Grossmann = lazy(() => import('./pages/Grossmann').then((m) => ({ default: m.Grossmann })));

function Page() {
  const page = useNavStore((s) => s.page);
  switch (page) {
    case 'home':
      return <Home />;
    case 'jominy':
      return <Jominy />;
    case 'bar':
      return <Bar />;
    case 'grossmann':
      return <Grossmann />;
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
