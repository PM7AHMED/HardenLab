import { usePwaStore } from './state/pwaStore.ts';

export default function App() {
  const { needRefresh, offlineReady, update, dismiss } = usePwaStore();
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold">مختبر قابلية التصليد</h1>
        <p className="mt-4 leading-8 text-slate-600 dark:text-slate-300">
          مختبر تفاعلي لطلبة هندسة المواد في مقرر المعاملات الحرارية. هذه الصفحة مؤقتة، أما الواجهات فستأتي في
          مرحلة لاحقة بعد اعتماد بيانات المصدر.
        </p>
        {(needRefresh || offlineReady) && (
          <div role="status" className="mt-8 flex items-center gap-3 rounded-lg border border-amber-400 bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <span>{needRefresh ? 'يتوفر إصدار جديد من التطبيق' : 'التطبيق جاهز للعمل دون اتصال'}</span>
            {needRefresh && update && (
              <button type="button" className="rounded bg-amber-500 px-3 py-1 text-white" onClick={() => void update()}>
                تحديث
              </button>
            )}
            <button type="button" className="rounded px-3 py-1 underline" onClick={dismiss}>
              إغلاق
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
